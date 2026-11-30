/**
 * Pure helpers for client-side .fit import (no DOM, no network).
 * Used by fit-worker.js, fit-import.js and node tests.
 */

export const MAX_FIT_FILES = 10;
export const JUMP_THRESHOLD = 0.1;
export const JUMP_WINDOW_DAYS = 30;
/** Frandsen 2025: sessions closer than 15 min count as one session. */
export const SESSION_MERGE_PAUSE_MIN = 15;
/** Jump tip only when the spike run is this recent (days before "now"). */
export const JUMP_TIP_MAX_AGE_DAYS = 14;
export const MODEL_RUN_LIMIT = 3;

const DAY_MS = 86400000;

function num(v) {
  const n = Number(v);
  return v == null || v === "" || !Number.isFinite(n) ? null : n;
}

function toMs(v) {
  if (v instanceof Date) {
    const t = v.getTime();
    return Number.isFinite(t) ? t : null;
  }
  if (typeof v === "number" && Number.isFinite(v)) return v;
  return null;
}

function median(values) {
  const a = values.filter((v) => Number.isFinite(v)).sort((x, y) => x - y);
  if (!a.length) return null;
  const mid = Math.floor(a.length / 2);
  return a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
}

/** true / false when sport is known, null when the session has no sport. */
function isRunningSession(s) {
  if (typeof s?.sport !== "string") return null;
  return s.sport === "running";
}

/** FIT running cadence is strides/min per leg; x2 gives steps per minute. */
function sessionCadenceSpm(s) {
  const base = num(s.avgRunningCadence) ?? num(s.avgCadence);
  if (base == null || base <= 0) return null;
  const frac = num(s.avgFractionalCadence) ?? 0;
  const spm = (base + frac) * 2;
  return spm >= 100 && spm <= 230 ? spm : null;
}

function recordsCadenceSpm(records) {
  const vals = [];
  for (const r of records) {
    const c = num(r.cadence);
    if (c != null && c > 0) vals.push((c + (num(r.fractionalCadence) ?? 0)) * 2);
  }
  const m = median(vals);
  return m != null && m >= 100 && m <= 230 ? m : null;
}

function ascentFromRecords(records) {
  const alts = records.map((r) => num(r.enhancedAltitude ?? r.altitude)).filter((v) => v != null);
  if (alts.length < 2) return null;
  let up = 0;
  let down = 0;
  let ref = alts[0];
  const hysteresis = 1.5;
  for (const a of alts) {
    if (a - ref >= hysteresis) {
      up += a - ref;
      ref = a;
    } else if (ref - a >= hysteresis) {
      down += ref - a;
      ref = a;
    }
  }
  return { ascentM: up, descentM: down };
}

/**
 * Turn decoded FIT messages into one run summary (or a skip reason).
 * @returns {{ ok: true, run: object } | { ok: false, reason: string }}
 */
export function summarizeFitMessages(messages, fileName = "") {
  const sessions = messages?.sessionMesgs || [];
  const records = messages?.recordMesgs || [];

  let distM = 0;
  let timerSec = 0;
  let elapsedSec = 0;
  let startMs = null;
  let ascentM = null;
  let descentM = null;
  let cadWeight = 0;
  let cadSum = 0;
  let sawNonRunning = false;
  let used = 0;

  for (const s of sessions) {
    if (isRunningSession(s) === false) {
      sawNonRunning = true;
      continue;
    }
    const d = num(s.totalDistance);
    const t = num(s.totalTimerTime) ?? num(s.totalElapsedTime);
    if (d == null || t == null || t <= 0) continue;
    used += 1;
    distM += d;
    timerSec += t;
    elapsedSec += num(s.totalElapsedTime) ?? t;
    const st = toMs(s.startTime);
    if (st != null && (startMs == null || st < startMs)) startMs = st;
    const a = num(s.totalAscent);
    const dn = num(s.totalDescent);
    if (a != null) ascentM = (ascentM ?? 0) + a;
    if (dn != null) descentM = (descentM ?? 0) + dn;
    const c = sessionCadenceSpm(s);
    if (c != null) {
      cadSum += c * t;
      cadWeight += t;
    }
  }

  let cadSpm = cadWeight > 0 ? cadSum / cadWeight : null;

  if (!used) {
    if (sawNonRunning) return { ok: false, reason: "To nie jest bieg (inna aktywność)." };
    const timed = records
      .map((r) => ({ t: toMs(r.timestamp), d: num(r.distance) }))
      .filter((r) => r.t != null && r.d != null);
    if (timed.length < 2) return { ok: false, reason: "Brak danych o biegu w pliku." };
    const first = timed[0];
    const last = timed[timed.length - 1];
    distM = last.d - first.d;
    timerSec = (last.t - first.t) / 1000;
    elapsedSec = timerSec;
    startMs = first.t;
  }

  if (ascentM == null || descentM == null) {
    const fromRecords = ascentFromRecords(records);
    if (fromRecords) {
      ascentM = fromRecords.ascentM;
      descentM = fromRecords.descentM;
    }
  }
  if (cadSpm == null) cadSpm = recordsCadenceSpm(records);

  if (!(distM >= 1000)) return { ok: false, reason: "Za krótki (poniżej 1 km)." };
  if (!(timerSec >= 300)) return { ok: false, reason: "Za krótki (poniżej 5 min)." };
  const paceMinKm = timerSec / 60 / (distM / 1000);
  if (paceMinKm < 2.5 || paceMinKm > 12) {
    return { ok: false, reason: "Tempo nie wygląda na bieg." };
  }

  return {
    ok: true,
    run: { name: fileName, startMs, distM, timerSec, elapsedSec, paceMinKm, ascentM, descentM, cadSpm },
  };
}

function mergeTwo(prev, r) {
  const timer = prev.timerSec + r.timerSec;
  const dist = prev.distM + r.distM;
  const cadW = (prev.cadSpm != null ? prev.timerSec : 0) + (r.cadSpm != null ? r.timerSec : 0);
  const cadSum =
    (prev.cadSpm != null ? prev.cadSpm * prev.timerSec : 0) +
    (r.cadSpm != null ? r.cadSpm * r.timerSec : 0);
  const addOpt = (x, y) => (x != null || y != null ? (x ?? 0) + (y ?? 0) : null);
  return {
    ...prev,
    distM: dist,
    timerSec: timer,
    elapsedSec: (r.startMs + r.elapsedSec * 1000 - prev.startMs) / 1000,
    paceMinKm: timer / 60 / (dist / 1000),
    ascentM: addOpt(prev.ascentM, r.ascentM),
    descentM: addOpt(prev.descentM, r.descentM),
    cadSpm: cadW > 0 ? cadSum / cadW : null,
    name: `${prev.name} + ${r.name}`,
    merged: true,
  };
}

/** Join sessions closer than 15 min (Frandsen 2025 exposure definition). */
export function mergeCloseSessions(runs) {
  const dated = runs.filter((r) => r.startMs != null).sort((a, b) => a.startMs - b.startMs);
  const undated = runs.filter((r) => r.startMs == null);
  const out = [];
  for (const r of dated) {
    const prev = out[out.length - 1];
    const prevEnd = prev ? prev.startMs + prev.elapsedSec * 1000 : null;
    if (prev && r.startMs - prevEnd < SESSION_MERGE_PAUSE_MIN * 60000) {
      out[out.length - 1] = mergeTwo(prev, r);
    } else {
      out.push({ ...r });
    }
  }
  return [...out, ...undated];
}

/**
 * Easy baseline from the dropped set: median pace (and cadence) of the slower half.
 * Needs at least 2 runs; with one run the baseline is unknown.
 */
export function easyBaseline(runs) {
  if (runs.length < 2) return null;
  const slowFirst = [...runs].sort((a, b) => b.paceMinKm - a.paceMinKm);
  const half = slowFirst.slice(0, Math.ceil(runs.length / 2));
  return {
    paceMinKm: median(half.map((r) => r.paceMinKm)),
    cadSpm: median(half.map((r) => r.cadSpm).filter((v) => v != null)),
    basedOn: half.length,
    total: runs.length,
  };
}

function classifyBand(ratio) {
  if (ratio <= 1 + JUMP_THRESHOLD) return null;
  if (ratio <= 1.3) return "small";
  if (ratio <= 2) return "moderate";
  return "large";
}

/**
 * Frandsen 2025 single-session jump rule.
 * - Dated run with an earlier run in the previous 30 days: compare with that window's longest.
 * - Run without a timestamp: compare with the longest of the other runs in the set.
 * - Dated run with no earlier run in the window: not assessable.
 * @param {object[]} runs merged runs
 * @param {number} nowMs
 */
export function evaluateJump(runs, nowMs = Date.now()) {
  const assessed = runs.map((run) => {
    let refM = null;
    let basis = "none";
    if (run.startMs == null) {
      const others = runs.filter((r) => r !== run);
      if (others.length) {
        refM = Math.max(...others.map((r) => r.distM));
        basis = "set";
      }
    } else {
      const from = run.startMs - JUMP_WINDOW_DAYS * DAY_MS;
      const prior = runs.filter(
        (r) => r !== run && r.startMs != null && r.startMs < run.startMs && r.startMs >= from
      );
      if (prior.length) {
        refM = Math.max(...prior.map((r) => r.distM));
        basis = "30d";
      }
    }
    const ratio = refM ? run.distM / refM : null;
    const band = ratio != null ? classifyBand(ratio) : null;
    return {
      run,
      refM,
      basis,
      ratio,
      pct: ratio != null ? Math.round((ratio - 1) * 100) : null,
      band,
      flagged: band != null,
    };
  });

  const flagged = assessed.filter((a) => a.flagged);
  const recent = flagged
    .filter((a) => a.run.startMs == null || nowMs - a.run.startMs <= JUMP_TIP_MAX_AGE_DAYS * DAY_MS)
    .sort((a, b) => (b.run.startMs ?? 0) - (a.run.startMs ?? 0));
  return {
    assessed,
    flagged,
    tipTarget: recent[0] || null,
    assessable: assessed.filter((a) => a.basis !== "none").length,
  };
}

/** Up to `limit` runs for the model cards: longest, most recent, fastest; newest first. */
export function selectModelRuns(runs, limit = MODEL_RUN_LIMIT) {
  const chosen = [];
  const add = (r) => {
    if (r && !chosen.includes(r) && chosen.length < limit) chosen.push(r);
  };
  const byDist = [...runs].sort((a, b) => b.distM - a.distM);
  const byRecent = [...runs].sort((a, b) => (b.startMs ?? -Infinity) - (a.startMs ?? -Infinity));
  const byPace = [...runs].sort((a, b) => a.paceMinKm - b.paceMinKm);
  add(byDist[0]);
  add(byRecent[0]);
  add(byPace[0]);
  for (const r of byDist) add(r);
  return chosen.sort((a, b) => (b.startMs ?? -Infinity) - (a.startMs ?? -Infinity));
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Map a run summary to a TissueLoad run card (pace, grade, cad vs usual, minutes). */
export function toModelRun(run, { prefCad = 170 } = {}) {
  const netUp = run.ascentM != null && run.descentM != null ? run.ascentM - run.descentM : null;
  let grade = 0;
  if (netUp != null && run.distM > 0) {
    const deg = (Math.atan(netUp / run.distM) * 180) / Math.PI;
    grade = Math.abs(deg) < 0.3 ? 0 : Math.round(clamp(deg, -6, 6) * 2) / 2;
  }
  const cad = run.cadSpm != null ? Math.round(clamp(run.cadSpm - prefCad, -10, 15)) : 0;
  const durMin = run.timerSec / 60;
  return {
    pace: Math.round(clamp(run.paceMinKm, 3.3, 7) * 20) / 20,
    grade,
    cad,
    dur: Math.round(clamp(durMin, 20, 150) / 5) * 5,
    clamped: {
      pace: run.paceMinKm < 3.3 || run.paceMinKm > 7,
      dur: durMin < 20 || durMin > 150,
    },
  };
}

/** Compact record kept in localStorage (no file names, no GPS). */
export function toStoredRun(run) {
  return {
    s: run.startMs,
    d: Math.round(run.distM),
    t: Math.round(run.timerSec),
    e: Math.round(run.elapsedSec ?? run.timerSec),
    a: run.ascentM != null ? Math.round(run.ascentM) : null,
    n: run.descentM != null ? Math.round(run.descentM) : null,
    c: run.cadSpm != null ? Math.round(run.cadSpm * 10) / 10 : null,
  };
}

export function fromStoredRun(raw, i = 0) {
  const d = num(raw?.d);
  const t = num(raw?.t);
  if (!(d > 0) || !(t > 0)) return null;
  return {
    name: `zapisany ${i + 1}`,
    startMs: num(raw.s),
    distM: d,
    timerSec: t,
    elapsedSec: num(raw.e) ?? t,
    paceMinKm: t / 60 / (d / 1000),
    ascentM: num(raw.a),
    descentM: num(raw.n),
    cadSpm: num(raw.c),
  };
}

/** Plain jump object used by the tip engine and `fj` share param. */
export function jumpFromTarget(target) {
  if (!target) return null;
  return {
    flag: true,
    pct: target.pct,
    distKm: target.run.distM / 1000,
    refKm: target.refM / 1000,
    band: target.band,
    startMs: target.run.startMs,
    basis: target.basis,
  };
}

/** Compact `fj` share param: pct,distKm,refKm. */
export function encodeJumpParam(jump) {
  if (!jump) return null;
  return [jump.pct, jump.distKm.toFixed(1), jump.refKm.toFixed(1)].join(",");
}

export function decodeJumpParam(raw) {
  if (!raw) return null;
  const [pctRaw, distRaw, refRaw] = String(raw).split(",");
  const pct = Math.round(Number(pctRaw));
  const distKm = Number(distRaw);
  const refKm = Number(refRaw);
  if (![pct, distKm, refKm].every(Number.isFinite)) return null;
  if (pct <= JUMP_THRESHOLD * 100 || distKm <= 0 || refKm <= 0 || distKm > 400 || refKm > 400) {
    return null;
  }
  return { pct, distKm, refKm, band: classifyBand(1 + pct / 100), startMs: null, basis: "link" };
}
