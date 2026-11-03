const SITES = ["pfj", "tibia", "achilles"];
const SITE_COLOR = { pfj: "var(--pfj)", tibia: "var(--tibia)", achilles: "var(--achilles)" };
const PREFERRED_SPM = 170;

const $ = (id) => document.getElementById(id);

function clamp(x, lo, hi) {
  return Math.max(lo, Math.min(hi, x));
}

function paceToMps(paceMinPerKm) {
  return 1000 / (paceMinPerKm * 60);
}

function poly2(speed, grade, cadSpm) {
  const x0 = speed;
  const x1 = grade;
  const x2 = cadSpm;
  return [
    1,
    x0,
    x1,
    x2,
    x0 * x0,
    x1 * x1,
    x2 * x2,
    x0 * x1,
    x0 * x2,
    x1 * x2,
  ];
}

function estimateHeuristic({ speedMps, gradeDeg, cadenceDeltaPct }) {
  const speed = clamp(speedMps, 2.5, 5.0);
  const grade = clamp(gradeDeg, -8, 8);
  const dCad = clamp(cadenceDeltaPct, -0.12, 0.15);
  const sFactor = speed / 3.33;
  const pfjSpeed = 1 + 0.55 * (sFactor - 1);
  const tibSpeed = 1 + 0.25 * (sFactor - 1);
  const achSpeed = 1 + 0.2 * (sFactor - 1);
  const g = grade / 6;
  const pfjGrade = 1 - 0.18 * g;
  const tibGrade = 1 + 0.22 * g;
  const achGrade = 1 + 0.28 * g;
  let cad = 1 - 1.2 * dCad;
  cad = clamp(cad, 0.75, 1.2);
  return {
    pfj: Math.max(0.4, pfjSpeed * pfjGrade * cad),
    tibia: Math.max(0.4, tibSpeed * tibGrade * cad),
    achilles: Math.max(0.4, achSpeed * achGrade * cad),
  };
}

function makeFittedPredictor(model) {
  const coefs = model.coefs;
  const preferred = model.preferred_spm_for_pct || PREFERRED_SPM;
  const refSpeed = model.ref_speed_mps ?? 3.33;
  const refGrade = model.ref_grade_deg ?? 0;
  const refCad = model.ref_cadence_delta_spm ?? 0;

  const rawLog = (speed, grade, cadSpm) => {
    const phi = poly2(speed, grade, cadSpm);
    const out = {};
    for (const site of ["pfj_rel_cum", "tibia_rel_cum", "achilles_rel_cum"]) {
      const w = coefs[site];
      let s = 0;
      for (let i = 0; i < w.length; i += 1) s += w[i] * phi[i];
      out[site] = s;
    }
    return out;
  };

  return ({ speedMps, gradeDeg, cadenceDeltaPct }) => {
    const speed = clamp(speedMps, 2.5, 5.0);
    const grade = clamp(gradeDeg, -8, 8);
    const dCad = clamp(cadenceDeltaPct, -0.12, 0.15);
    const cadSpm = dCad * preferred;
    const raw = rawLog(speed, grade, cadSpm);
    const ref = rawLog(refSpeed, refGrade, refCad);
    return {
      pfj: Math.max(0.2, Math.exp(raw.pfj_rel_cum - ref.pfj_rel_cum)),
      tibia: Math.max(0.2, Math.exp(raw.tibia_rel_cum - ref.tibia_rel_cum)),
      achilles: Math.max(0.2, Math.exp(raw.achilles_rel_cum - ref.achilles_rel_cum)),
    };
  };
}

function hottest(loads) {
  return SITES.reduce((best, s) => (loads[s] > loads[best] ? s : best), "pfj");
}

function pct(a, b) {
  if (!b) return NaN;
  return (100 * (a - b)) / b;
}

function recommend(current, estimateFn, focus) {
  const site = focus === "any" ? hottest(current.loads) : focus;
  const tips = [];
  for (const dSpm of [7.5, 10]) {
    if (dSpm <= current.cadSpm + 1e-9) continue;
    const loads = estimateFn({
      speedMps: current.speedMps,
      gradeDeg: current.gradeDeg,
      cadenceDeltaPct: dSpm / PREFERRED_SPM,
    });
    tips.push({
      text: `Raise cadence by +${dSpm} spm`,
      delta: pct(loads[site], current.loads[site]),
    });
  }
  if (site === "pfj" && current.gradeDeg < -1) {
    const loads = estimateFn({
      speedMps: current.speedMps,
      gradeDeg: 0,
      cadenceDeltaPct: current.cadSpm / PREFERRED_SPM,
    });
    tips.push({
      text: "Flatten downhill segments (grade → 0°)",
      delta: pct(loads[site], current.loads[site]),
    });
  }
  if ((site === "achilles" || site === "tibia") && current.gradeDeg > 1) {
    const loads = estimateFn({
      speedMps: current.speedMps,
      gradeDeg: 0,
      cadenceDeltaPct: current.cadSpm / PREFERRED_SPM,
    });
    tips.push({
      text: "Reduce uphill segments (grade → 0°)",
      delta: pct(loads[site], current.loads[site]),
    });
  }
  const slower = Math.max(2.5, current.speedMps - 0.25);
  if (slower < current.speedMps - 1e-9) {
    const loads = estimateFn({
      speedMps: slower,
      gradeDeg: current.gradeDeg,
      cadenceDeltaPct: current.cadSpm / PREFERRED_SPM,
    });
    tips.push({
      text: "Ease pace slightly (−0.25 m/s)",
      delta: pct(loads[site], current.loads[site]),
    });
  }
  tips.sort((a, b) => a.delta - b.delta);
  return { site, tips: tips.slice(0, 3) };
}

function readScenario(prefix) {
  const pace = Number($(prefix === "A" ? "paceA" : "paceB").value);
  const grade = Number($(prefix === "A" ? "gradeA" : "gradeB").value);
  const cadSpm = Number($(prefix === "A" ? "cadA" : "cadB").value);
  return {
    pace,
    gradeDeg: grade,
    cadSpm,
    speedMps: paceToMps(pace),
    cadenceDeltaPct: cadSpm / PREFERRED_SPM,
  };
}

function syncLabels() {
  $("paceAVal").textContent = Number($("paceA").value).toFixed(2);
  $("paceBVal").textContent = Number($("paceB").value).toFixed(2);
  $("gradeAVal").textContent = `${Number($("gradeA").value).toFixed(1)}°`;
  $("gradeBVal").textContent = `${Number($("gradeB").value).toFixed(1)}°`;
  const fmt = (v) => `${v >= 0 ? "+" : ""}${v} spm`;
  $("cadAVal").textContent = fmt(Number($("cadA").value));
  $("cadBVal").textContent = fmt(Number($("cadB").value));
}

function renderBars(aLoads, bLoads) {
  const maxVal = Math.max(...SITES.flatMap((s) => [aLoads[s], bLoads[s]]), 1.2);
  const root = $("bars");
  root.innerHTML = "";
  for (const site of SITES) {
    const row = document.createElement("div");
    row.className = "bar-row";
    const label = document.createElement("div");
    label.className = "bar-label";
    label.textContent = site.toUpperCase();
    const body = document.createElement("div");
    const track = document.createElement("div");
    track.className = "bar-track";
    const fillA = document.createElement("div");
    fillA.className = "bar-fill a";
    fillA.style.background = SITE_COLOR[site];
    const fillB = document.createElement("div");
    fillB.className = "bar-fill b";
    fillB.style.background = SITE_COLOR[site];
    track.append(fillA, fillB);
    const meta = document.createElement("div");
    meta.className = "bar-meta";
    const d = pct(bLoads[site], aLoads[site]);
    meta.innerHTML = `<span>A ${aLoads[site].toFixed(2)} → B ${bLoads[site].toFixed(2)}</span><span>${d >= 0 ? "+" : ""}${d.toFixed(1)}%</span>`;
    body.append(track, meta);
    row.append(label, body);
    root.append(row);
    requestAnimationFrame(() => {
      fillA.style.width = `${(100 * aLoads[site]) / maxVal}%`;
      fillB.style.width = `${(100 * bLoads[site]) / maxVal}%`;
    });
  }
}

function renderTips(rec) {
  const ul = $("tipList");
  ul.innerHTML = "";
  if (!rec.tips.length) {
    ul.innerHTML = "<li>No unload levers left in the demo range.</li>";
    return;
  }
  for (const tip of rec.tips) {
    const li = document.createElement("li");
    li.innerHTML = `<strong>${tip.text}</strong> → focus ${tip.delta >= 0 ? "+" : ""}${tip.delta.toFixed(1)}%`;
    ul.append(li);
  }
}

async function main() {
  const status = $("status");
  let fittedEstimate = null;
  try {
    const res = await fetch("./tissue_surrogate_ridge.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    fittedEstimate = makeFittedPredictor(await res.json());
    status.textContent = "Fitted model loaded.";
  } catch (err) {
    status.textContent = `Fitted model missing (${err.message}). Heuristic still works.`;
    $("backend").value = "heuristic";
  }

  const estimate = (scenario) => {
    const backend = $("backend").value;
    const fn = backend === "fitted" && fittedEstimate ? fittedEstimate : estimateHeuristic;
    return fn({
      speedMps: scenario.speedMps,
      gradeDeg: scenario.gradeDeg,
      cadenceDeltaPct: scenario.cadenceDeltaPct,
    });
  };

  const redraw = () => {
    syncLabels();
    const a = readScenario("A");
    const b = readScenario("B");
    const aLoads = estimate(a);
    const bLoads = estimate(b);
    const focus = $("focus").value;
    const focusSite = focus === "any" ? hottest(bLoads) : focus;
    const dFocus = pct(bLoads[focusSite], aLoads[focusSite]);
    $("deltaLine").textContent = `Focus ${focusSite.toUpperCase()}: ${dFocus >= 0 ? "+" : ""}${dFocus.toFixed(1)}% (B vs A). Hottest B: ${hottest(bLoads).toUpperCase()}.`;
    renderBars(aLoads, bLoads);
    const rec = recommend(
      {
        speedMps: b.speedMps,
        gradeDeg: b.gradeDeg,
        cadSpm: b.cadSpm,
        loads: bLoads,
      },
      (args) => {
        const backend = $("backend").value;
        const fn = backend === "fitted" && fittedEstimate ? fittedEstimate : estimateHeuristic;
        return fn(args);
      },
      focus
    );
    renderTips(rec);
  };

  for (const id of [
    "backend",
    "focus",
    "paceA",
    "paceB",
    "gradeA",
    "gradeB",
    "cadA",
    "cadB",
  ]) {
    $(id).addEventListener("input", redraw);
    $(id).addEventListener("change", redraw);
  }

  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = btn.dataset.preset;
      if (p === "cadence") {
        $("paceA").value = 5;
        $("paceB").value = 5;
        $("gradeA").value = 0;
        $("gradeB").value = 0;
        $("cadA").value = 0;
        $("cadB").value = 10;
        $("focus").value = "pfj";
      } else if (p === "downhill") {
        $("paceA").value = 5;
        $("paceB").value = 5;
        $("gradeA").value = 0;
        $("gradeB").value = -6;
        $("cadA").value = 0;
        $("cadB").value = 0;
        $("focus").value = "pfj";
      } else if (p === "uphill") {
        $("paceA").value = 5;
        $("paceB").value = 5;
        $("gradeA").value = 0;
        $("gradeB").value = 6;
        $("cadA").value = 0;
        $("cadB").value = 0;
        $("focus").value = "achilles";
      } else {
        $("paceA").value = 5;
        $("paceB").value = 5;
        $("gradeA").value = 0;
        $("gradeB").value = 0;
        $("cadA").value = 0;
        $("cadB").value = 0;
        $("focus").value = "any";
      }
      redraw();
    });
  });

  redraw();
}

main();
