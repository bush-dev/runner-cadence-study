import {
  MODEL_SITES,
  SOFT_SITES,
  BONE_SITES,
  SITE_META,
  INJURIES,
  injuryById,
  estimateLiteratureSites,
  loadExtendedModel,
} from "./injuries.js";

const PREFERRED_SPM = 170;
const ALL_SITES = [...MODEL_SITES, ...SOFT_SITES, ...BONE_SITES];
const $ = (id) => document.getElementById(id);

let showAllSites = false;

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
  return [1, x0, x1, x2, x0 * x0, x1 * x1, x2 * x2, x0 * x1, x0 * x2, x1 * x2];
}

function estimateHeuristic({ speedMps, gradeDeg, cadenceDeltaPct }) {
  const speed = clamp(speedMps, 2.5, 5.0);
  const grade = clamp(gradeDeg, -8, 8);
  const dCad = clamp(cadenceDeltaPct, -0.12, 0.15);
  const sFactor = speed / 3.33;
  const g = grade / 6;
  const cad = clamp(1 - 1.2 * dCad, 0.75, 1.2);
  return {
    pfj: Math.max(0.4, (1 + 0.55 * (sFactor - 1)) * (1 - 0.18 * g) * cad),
    tibia: Math.max(0.4, (1 + 0.25 * (sFactor - 1)) * (1 + 0.22 * g) * cad),
    achilles: Math.max(0.4, (1 + 0.2 * (sFactor - 1)) * (1 + 0.28 * g) * cad),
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

function hottest(loads, sites = MODEL_SITES) {
  return sites.reduce((best, s) => (loads[s] > loads[best] ? s : best), sites[0]);
}

function pct(a, b) {
  if (!b) return NaN;
  return (100 * (a - b)) / b;
}

function fmtPct(v) {
  const n = Number.isFinite(v) ? v : 0;
  return `${n >= 0 ? "+" : ""}${n.toFixed(0)}%`;
}

function mergeLoads(modelLoads, litLoads) {
  return { ...modelLoads, ...litLoads };
}

function resolveFocusSite(focusValue, loads) {
  if (focusValue === "any") return hottest(loads, MODEL_SITES);
  const injury = injuryById(focusValue);
  if (injury) return injury.site;
  return focusValue;
}

function evidenceBadge(site, injury) {
  if (injury?.evidence === "opensim" || SITE_META[site]?.tier === "opensim") {
    return `<span class="badge opensim">OpenSim</span>`;
  }
  if (BONE_SITES.includes(site) || injury?.category === "bone") {
    return `<span class="badge bone">BSI · literatura</span>`;
  }
  return `<span class="badge literature">literatura</span>`;
}

function recommend(current, estimateFn, focusSite) {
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
      why: "krótsze kroki",
      delta: pct(loads[focusSite], current.loads[focusSite]),
    });
  }
  if (["pfj", "itb", "plantar", "metatarsal"].includes(focusSite) && current.gradeDeg < -1) {
    const loads = estimateFn({
      speedMps: current.speedMps,
      gradeDeg: 0,
      cadenceDeltaPct: current.cadSpm / PREFERRED_SPM,
    });
    tips.push({
      text: "Spłaszcz zbieg (→ 0°)",
      why: "zbieg dokłada tej okolicy",
      delta: pct(loads[focusSite], current.loads[focusSite]),
    });
  }
  if (
    ["achilles", "tibia", "patellar", "hamstring", "femoral_neck"].includes(focusSite) &&
    current.gradeDeg > 1
  ) {
    const loads = estimateFn({
      speedMps: current.speedMps,
      gradeDeg: 0,
      cadenceDeltaPct: current.cadSpm / PREFERRED_SPM,
    });
    tips.push({
      text: "Ogranicz podbiegi (→ 0°)",
      why: "góra dokłada tej okolicy",
      delta: pct(loads[focusSite], current.loads[focusSite]),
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
      text: `Zwolnij do ~${(1000 / (slower * 60)).toFixed(2)} min/km`,
      why: "mniej obciążenia na krok",
      delta: pct(loads[focusSite], current.loads[focusSite]),
    });
  }
  tips.sort((a, b) => a.delta - b.delta);
  return tips.slice(0, 3);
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
  const fmtCad = (v) => `${v >= 0 ? "+" : ""}${v}`;
  $("cadAVal").textContent = fmtCad(Number($("cadA").value));
  $("cadBVal").textContent = fmtCad(Number($("cadB").value));
}

function appendBarRow(parent, site, aLoads, bLoads, maxVal, focused) {
  const meta = SITE_META[site];
  const row = document.createElement("div");
  row.className = `bar-row${focused ? " focused" : ""}`;
  const label = document.createElement("div");
  label.className = "bar-label";
  label.innerHTML = `<strong style="color:${meta.color}">${meta.label}</strong><small>${meta.hint}</small>`;
  const body = document.createElement("div");
  const track = document.createElement("div");
  track.className = "bar-track";
  const fillA = document.createElement("div");
  fillA.className = "bar-fill a";
  fillA.style.background = meta.color;
  const fillB = document.createElement("div");
  fillB.className = "bar-fill b";
  fillB.style.background = meta.color;
  track.append(fillA, fillB);
  const info = document.createElement("div");
  info.className = "bar-meta";
  const d = pct(bLoads[site], aLoads[site]);
  const sense = Math.abs(d) < 3 ? "≈ bez zmian" : d < 0 ? "lżej w B" : "ciężej w B";
  info.innerHTML = `<span>A ${aLoads[site].toFixed(2)} → B ${bLoads[site].toFixed(2)}</span><span>${fmtPct(d)} · ${sense}</span>`;
  body.append(track, info);
  row.append(label, body);
  parent.append(row);
  requestAnimationFrame(() => {
    fillA.style.width = `${(100 * aLoads[site]) / maxVal}%`;
    fillB.style.width = `${(100 * bLoads[site]) / maxVal}%`;
  });
}

function renderBars(aLoads, bLoads, focusSite) {
  const root = $("bars");
  root.innerHTML = "";
  const primary = document.createElement("div");
  primary.className = "bar-group primary";
  primary.innerHTML = `<div class="bar-group-head"><h3>Okolica powiązana z wybranym bólem</h3>${evidenceBadge(focusSite)}</div>`;
  const maxFocus = Math.max(aLoads[focusSite], bLoads[focusSite], 1.2);
  appendBarRow(primary, focusSite, aLoads, bLoads, maxFocus, true);
  root.append(primary);

  if (!showAllSites) return;

  const rest = ALL_SITES.filter((s) => s !== focusSite);
  const maxVal = Math.max(...rest.flatMap((s) => [aLoads[s], bLoads[s]]), 1.2);
  const other = document.createElement("div");
  other.className = "bar-group";
  other.innerHTML = `<div class="bar-group-head"><h3>Pozostałe okolice</h3><span class="badge literature">kontekst</span></div>`;
  for (const site of rest) appendBarRow(other, site, aLoads, bLoads, maxVal, false);
  root.append(other);
}

function renderFocusCard(injury, focusSite) {
  const card = $("focusCard");
  const meta = SITE_META[focusSite];
  if (!injury) {
    card.innerHTML = `
      <p class="focus-kicker">Wybrana okolica</p>
      <h3>${meta.label} ${evidenceBadge(focusSite)}</h3>
      <p>Brak konkretnego bólu — czytasz sam słupek obciążenia.</p>`;
    return;
  }
  card.innerHTML = `
    <p class="focus-kicker">Wybrany ból → słupek</p>
    <h3>${injury.name} ${evidenceBadge(focusSite, injury)}</h3>
    <p class="map-line"><strong>${injury.name}</strong> mapuje się na <strong style="color:${meta.color}">${meta.label}</strong>.</p>
    <p><strong>Gdzie:</strong> ${injury.where}</p>
    <p><strong>Kiedy dokucza:</strong> ${injury.flares}</p>`;
}

function renderBridge(injury, focusSite) {
  const meta = SITE_META[focusSite];
  const el = $("bridge");
  if (!injury) {
    el.innerHTML = `Czytasz okolicę <strong style="color:${meta.color}">${meta.label}</strong> na wykresie poniżej.`;
    return;
  }
  el.innerHTML = `Ból <strong>${injury.name}</strong> → słupek <strong style="color:${meta.color}">${meta.label}</strong> (${
    SITE_META[focusSite].tier === "opensim" ? "OpenSim" : "literatura"
  }). Reszta okolic jest schowana.`;
}

function renderChips(activeId) {
  const root = $("painChips");
  root.innerHTML = "";
  for (const inj of INJURIES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `chip${activeId === inj.id ? " active" : ""}`;
    btn.dataset.pickInjury = inj.id;
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-selected", activeId === inj.id ? "true" : "false");
    const kind =
      inj.category === "bone" ? "kość" : inj.evidence === "opensim" ? "OpenSim" : "lit.";
    btn.innerHTML = `<span class="chip-name">${inj.name}</span><span class="chip-meta">${kind}</span>`;
    root.append(btn);
  }
}

function renderTips(tips, focusSite, injury) {
  const ul = $("tipList");
  ul.innerHTML = "";
  $("tipsIntro").textContent = injury
    ? `Najpierw dźwignie A/B dla „${injury.name}”, potem kontekst kliniczny.`
    : "Dźwignie pod wybraną okolicę — od największej ulgi.";

  if (injury) {
    for (const t of injury.tips.slice(0, 2)) {
      const li = document.createElement("li");
      li.innerHTML = `<strong>Kontekst:</strong> ${t}`;
      ul.append(li);
    }
  }
  if (!tips.length) {
    ul.insertAdjacentHTML("beforeend", "<li>Brak prostej dźwigni w tym zakresie suwaków.</li>");
    return;
  }
  for (const tip of tips) {
    const li = document.createElement("li");
    const label = SITE_META[focusSite]?.label?.toLowerCase() || focusSite;
    const relief =
      tip.delta < -1
        ? `${fmtPct(tip.delta)} na ${label}`
        : tip.delta > 1
          ? `raczej nie pomoże (${fmtPct(tip.delta)})`
          : "efekt niewielki";
    li.innerHTML = `<strong>${tip.text}</strong> — ${tip.why}. <em>${relief}</em>`;
    ul.append(li);
  }
}

function buildVerdict(focusSite, dFocus, injury) {
  const name = SITE_META[focusSite]?.label || focusSite;
  let tone = "neutral";
  let lead;
  if (Math.abs(dFocus) < 3) {
    lead = `B prawie nie zmienia obciążenia (${name}): ${fmtPct(dFocus)}.`;
  } else if (dFocus < 0) {
    tone = "better";
    lead = `B odciąża ${name.toLowerCase()} o ok. ${Math.abs(dFocus).toFixed(0)}% vs A.`;
  } else {
    tone = "worse";
    lead = `B dokłada ${name.toLowerCase()} o ok. ${Math.abs(dFocus).toFixed(0)}% vs A.`;
  }
  if (injury) lead += ` To odczyt pod „${injury.name}”.`;
  return { text: lead, tone };
}

function populateFocusSelect() {
  const sel = $("focus");
  sel.innerHTML = "";
  for (const inj of INJURIES) {
    const o = document.createElement("option");
    o.value = inj.id;
    o.textContent = inj.name;
    sel.append(o);
  }
  sel.value = "pfps";
}

function applyPreset(p) {
  const set = (paceA, paceB, gradeA, gradeB, cadA, cadB, focus) => {
    $("paceA").value = paceA;
    $("paceB").value = paceB;
    $("gradeA").value = gradeA;
    $("gradeB").value = gradeB;
    $("cadA").value = cadA;
    $("cadB").value = cadB;
    $("focus").value = focus;
  };
  if (p === "cadence") set(5, 5, 0, 0, 0, 10, "pfps");
  else if (p === "downhill") set(5, 5, 0, -6, 0, 0, "pfps");
  else if (p === "uphill") set(5, 5, 0, 6, 0, 0, "achilles_t");
  else if (p === "bsi") set(5, 4.5, 0, 0, -5, 10, "tibial_bsi");
  else set(5, 5, 0, 0, 0, 0, "pfps");
}

async function main() {
  const status = $("status");
  let fittedEstimate = null;
  let extendedParams = null;
  const bits = [];
  try {
    const res = await fetch("./tissue_surrogate_ridge.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    fittedEstimate = makeFittedPredictor(await res.json());
    bits.push("OpenSim OK");
  } catch (err) {
    bits.push(`OpenSim fallback (${err.message})`);
    $("backend").value = "heuristic";
  }
  try {
    extendedParams = await loadExtendedModel();
    bits.push("Model B OK");
  } catch (err) {
    bits.push(`Model B fallback (${err.message})`);
  }
  status.textContent = bits.join(" · ");

  populateFocusSelect();

  const estimateAll = (scenario) => {
    const backend = $("backend").value;
    const fn = backend === "fitted" && fittedEstimate ? fittedEstimate : estimateHeuristic;
    const model = fn({
      speedMps: scenario.speedMps,
      gradeDeg: scenario.gradeDeg,
      cadenceDeltaPct: scenario.cadenceDeltaPct,
    });
    const lit = estimateLiteratureSites(
      {
        speedMps: scenario.speedMps,
        gradeDeg: scenario.gradeDeg,
        cadenceDeltaPct: scenario.cadenceDeltaPct,
      },
      extendedParams || undefined
    );
    return mergeLoads(model, lit);
  };

  const redraw = () => {
    syncLabels();
    const a = readScenario("A");
    const b = readScenario("B");
    const aLoads = estimateAll(a);
    const bLoads = estimateAll(b);
    const focusValue = $("focus").value;
    const injury = injuryById(focusValue);
    const focusSite = resolveFocusSite(focusValue, bLoads);
    const dFocus = pct(bLoads[focusSite], aLoads[focusSite]);
    const verdict = buildVerdict(focusSite, dFocus, injury);
    const verdictEl = $("verdict");
    verdictEl.textContent = verdict.text;
    verdictEl.className = `verdict ${verdict.tone === "neutral" ? "" : verdict.tone}`.trim();
    $("compareTitle").textContent = injury
      ? `Obciążenie: ${SITE_META[focusSite].label}`
      : "Porównanie obciążenia";
    renderChips(focusValue);
    renderBridge(injury, focusSite);
    renderFocusCard(injury, focusSite);
    renderBars(aLoads, bLoads, focusSite);
    $("toggleAll").textContent = showAllSites ? "Ukryj inne okolice" : "Pokaż inne okolice";
    const tips = recommend(
      {
        speedMps: b.speedMps,
        gradeDeg: b.gradeDeg,
        cadSpm: b.cadSpm,
        loads: bLoads,
      },
      estimateAll,
      focusSite
    );
    renderTips(tips, focusSite, injury);
  };

  for (const id of ["backend", "focus", "paceA", "paceB", "gradeA", "gradeB", "cadA", "cadB"]) {
    $(id).addEventListener("input", redraw);
    $(id).addEventListener("change", redraw);
  }

  document.body.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-pick-injury]");
    if (!btn) return;
    $("focus").value = btn.dataset.pickInjury;
    showAllSites = false;
    redraw();
  });

  $("toggleAll").addEventListener("click", () => {
    showAllSites = !showAllSites;
    redraw();
  });

  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyPreset(btn.dataset.preset);
      showAllSites = false;
      redraw();
    });
  });

  redraw();
}

main();
