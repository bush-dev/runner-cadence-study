const SITES = ["pfj", "tibia", "achilles"];
const SITE_COLOR = { pfj: "var(--pfj)", tibia: "var(--tibia)", achilles: "var(--achilles)" };
const SITE_LABEL = {
  pfj: "Kolano",
  tibia: "Goleń",
  achilles: "Achilles",
};
const SITE_HINT = {
  pfj: "przód · PFJ",
  tibia: "piszczel · tibia",
  achilles: "ścięgno",
};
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

function fmtPct(v) {
  const n = Number.isFinite(v) ? v : 0;
  return `${n >= 0 ? "+" : ""}${n.toFixed(0)}%`;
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
      text: `Podnieś kadencję o +${dSpm % 1 ? dSpm.toFixed(1) : dSpm} kroków/min`,
      why: "krótsze kroki, zwykle lżej na kolanie",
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
      text: "Spłaszcz zbieg (nachylenie → 0°)",
      why: "zbieg mocno obciąża przód kolana",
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
      text: "Ogranicz podbiegi (nachylenie → 0°)",
      why: site === "achilles" ? "góra mocniej ciągnie Achillesa" : "góra dokłada goleni",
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
    const slowerPace = 1000 / (slower * 60);
    tips.push({
      text: `Zwolnij tempo do ~${slowerPace.toFixed(2)} min/km`,
      why: "niższa prędkość = mniej obciążenia na krok",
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
  const gradeA = Number($("gradeA").value);
  const gradeB = Number($("gradeB").value);
  $("gradeAVal").textContent = `${gradeA.toFixed(1)}°`;
  $("gradeBVal").textContent = `${gradeB.toFixed(1)}°`;
  const fmtCad = (v) => `${v >= 0 ? "+" : ""}${v} kroków/min`;
  $("cadAVal").textContent = fmtCad(Number($("cadA").value));
  $("cadBVal").textContent = fmtCad(Number($("cadB").value));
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
    label.innerHTML = `<strong style="color:${SITE_COLOR[site]}">${SITE_LABEL[site]}</strong><small>${SITE_HINT[site]}</small>`;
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
    const sense =
      Math.abs(d) < 3 ? "prawie bez zmian" : d < 0 ? "lżej w B" : "ciężej w B";
    meta.innerHTML = `<span>A ${aLoads[site].toFixed(2)} → B ${bLoads[site].toFixed(2)}</span><span>${fmtPct(d)} · ${sense}</span>`;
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
    ul.innerHTML =
      "<li>W tym zakresie suwaków nie ma już prostego dźwigni odciążenia — spróbuj innego terenu albo tempa.</li>";
    return;
  }
  for (const tip of rec.tips) {
    const li = document.createElement("li");
    const relief =
      tip.delta < -1
        ? `ok. ${fmtPct(tip.delta)} obciążenia (${SITE_LABEL[rec.site].toLowerCase()})`
        : tip.delta > 1
          ? `raczej nie pomoże (${fmtPct(tip.delta)})`
          : "efekt niewielki";
    li.innerHTML = `<strong>${tip.text}</strong> — ${tip.why}. <em>${relief}</em>`;
    ul.append(li);
  }
}

function buildVerdict(focusSite, dFocus, hotSite, bLoads) {
  const name = SITE_LABEL[focusSite];
  const hotName = SITE_LABEL[hotSite];
  let tone = "neutral";
  let lead;
  if (Math.abs(dFocus) < 3) {
    lead = `Wariant B prawie nie zmienia obciążenia ${name.toLowerCase()} względem A (${fmtPct(dFocus)}).`;
  } else if (dFocus < 0) {
    tone = "better";
    lead = `Wariant B odciąża ${name.toLowerCase()} o ok. ${Math.abs(dFocus).toFixed(0)}% względem A.`;
  } else {
    tone = "worse";
    lead = `Wariant B dokłada ${name.toLowerCase()} o ok. ${Math.abs(dFocus).toFixed(0)}% względem A.`;
  }
  const refNote =
    bLoads[focusSite] > 1.15
      ? ` To też powyżej spokojnego biegu odniesienia (1,0 → ${bLoads[focusSite].toFixed(2)}).`
      : bLoads[focusSite] < 0.9
        ? ` Względem spokojnego biegu (1,0) ta okolica jest lżejsza (${bLoads[focusSite].toFixed(2)}).`
        : ` Względem spokojnego biegu (1,0) jesteś blisko normy (${bLoads[focusSite].toFixed(2)}).`;
  const hotNote =
    hotSite !== focusSite
      ? ` Najmocniej w B pracuje teraz: ${hotName.toLowerCase()}.`
      : "";
  return { text: lead + refNote + hotNote, tone };
}

async function main() {
  const status = $("status");
  let fittedEstimate = null;
  try {
    const res = await fetch("./tissue_surrogate_ridge.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    fittedEstimate = makeFittedPredictor(await res.json());
    status.textContent = "Model z badań załadowany.";
  } catch (err) {
    status.textContent = `Brak modelu dokładniejszego (${err.message}). Działa wersja prostsza.`;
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
    const hotSite = hottest(bLoads);
    const dFocus = pct(bLoads[focusSite], aLoads[focusSite]);
    $("deltaLine").textContent = `${SITE_LABEL[focusSite]}: ${fmtPct(dFocus)} (B względem A)`;
    const verdict = buildVerdict(focusSite, dFocus, hotSite, bLoads);
    const verdictEl = $("verdict");
    verdictEl.textContent = verdict.text;
    verdictEl.className = `verdict ${verdict.tone === "neutral" ? "" : verdict.tone}`.trim();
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
