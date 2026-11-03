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
  return [1, x0, x1, x2, x0 * x0, x1 * x1, x2 * x2, x0 * x1, x0 * x2, x1 * x2];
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
  const cad = clamp(1 - 1.2 * dCad, 0.75, 1.2);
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
      why: "krótsze kroki, zwykle lżej na kolanie / uderzeniu",
      delta: pct(loads[focusSite], current.loads[focusSite]),
    });
  }
  if (
    (focusSite === "pfj" ||
      focusSite === "itb" ||
      focusSite === "plantar" ||
      focusSite === "metatarsal") &&
    current.gradeDeg < -1
  ) {
    const loads = estimateFn({
      speedMps: current.speedMps,
      gradeDeg: 0,
      cadenceDeltaPct: current.cadSpm / PREFERRED_SPM,
    });
    tips.push({
      text: "Spłaszcz zbieg (nachylenie → 0°)",
      why: "zbieg często dokłada kolanu / ITB / uderzeniu / śródstopiu",
      delta: pct(loads[focusSite], current.loads[focusSite]),
    });
  }
  if (
    (focusSite === "achilles" ||
      focusSite === "tibia" ||
      focusSite === "patellar" ||
      focusSite === "hamstring" ||
      focusSite === "femoral_neck") &&
    current.gradeDeg > 1
  ) {
    const loads = estimateFn({
      speedMps: current.speedMps,
      gradeDeg: 0,
      cadenceDeltaPct: current.cadSpm / PREFERRED_SPM,
    });
    tips.push({
      text: "Ogranicz podbiegi (nachylenie → 0°)",
      why: "góra mocniej ciągnie Achillesa, ścięgno rzepki i goleń",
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
    const slowerPace = 1000 / (slower * 60);
    tips.push({
      text: `Zwolnij tempo do ~${slowerPace.toFixed(2)} min/km`,
      why: "niższa prędkość = mniej obciążenia na krok",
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
  const fmtCad = (v) => `${v >= 0 ? "+" : ""}${v} kroków/min`;
  $("cadAVal").textContent = fmtCad(Number($("cadA").value));
  $("cadBVal").textContent = fmtCad(Number($("cadB").value));
}

function renderBarGroup(root, sites, aLoads, bLoads, title, badge) {
  const wrap = document.createElement("div");
  wrap.className = "bar-group";
  const head = document.createElement("div");
  head.className = "bar-group-head";
  const badgeText =
    badge === "opensim"
      ? "OpenSim / Van Hooren"
      : badge === "bone"
        ? "BSI · literatura · nie diagnoza"
        : "literatura · edukacyjnie";
  head.innerHTML = `<h3>${title}</h3><span class="badge ${badge}">${badgeText}</span>`;
  wrap.append(head);

  const maxVal = Math.max(...sites.flatMap((s) => [aLoads[s], bLoads[s]]), 1.2);
  for (const site of sites) {
    const meta = SITE_META[site];
    const row = document.createElement("div");
    row.className = "bar-row";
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
    const sense =
      Math.abs(d) < 3 ? "prawie bez zmian" : d < 0 ? "lżej w B" : "ciężej w B";
    info.innerHTML = `<span>A ${aLoads[site].toFixed(2)} → B ${bLoads[site].toFixed(2)}</span><span>${fmtPct(d)} · ${sense}</span>`;
    body.append(track, info);
    row.append(label, body);
    wrap.append(row);
    requestAnimationFrame(() => {
      fillA.style.width = `${(100 * aLoads[site]) / maxVal}%`;
      fillB.style.width = `${(100 * bLoads[site]) / maxVal}%`;
    });
  }
  root.append(wrap);
}

function renderBars(aLoads, bLoads) {
  const root = $("bars");
  root.innerHTML = "";
  renderBarGroup(root, MODEL_SITES, aLoads, bLoads, "Tkanki z modelu OpenSim", "opensim");
  renderBarGroup(
    root,
    SOFT_SITES,
    aLoads,
    bLoads,
    "Tkanki miękkie (wzorzec z literatury)",
    "literature"
  );
  renderBarGroup(
    root,
    BONE_SITES,
    aLoads,
    bLoads,
    "Złamania zmęczeniowe — wskaźniki edukacyjne (BSI)",
    "bone"
  );
}

function renderTips(tips, focusSite, injury) {
  const ul = $("tipList");
  ul.innerHTML = "";
  const intro = $("tipsIntro");
  if (injury) {
    intro.textContent = `Pod „${injury.name}” — najpierw dźwignie z symulacji, potem typowe wskazówki kliniczne. To nie zalecenie medyczne.`;
  } else {
    intro.textContent =
      "Propozycje pod wybrany obszar — od największej ulgi. To wskazówki treningowe, nie zalecenie medyczne.";
  }

  if (injury) {
    for (const t of injury.tips) {
      const li = document.createElement("li");
      li.innerHTML = `<strong>Kontekst bólu:</strong> ${t}`;
      ul.append(li);
    }
  }

  if (!tips.length) {
    const li = document.createElement("li");
    li.textContent =
      "W tym zakresie suwaków nie ma już prostego dźwigni odciążenia — spróbuj innego terenu albo tempa.";
    ul.append(li);
    return;
  }
  for (const tip of tips) {
    const li = document.createElement("li");
    const label = SITE_META[focusSite]?.label?.toLowerCase() || focusSite;
    const relief =
      tip.delta < -1
        ? `ok. ${fmtPct(tip.delta)} obciążenia (${label})`
        : tip.delta > 1
          ? `raczej nie pomoże (${fmtPct(tip.delta)})`
          : "efekt niewielki";
    li.innerHTML = `<strong>${tip.text}</strong> — ${tip.why}. <em>${relief}</em>`;
    ul.append(li);
  }
}

function buildVerdict(focusSite, dFocus, hotSite, bLoads, injury) {
  const name = SITE_META[focusSite]?.label || focusSite;
  const hotName = SITE_META[hotSite]?.label || hotSite;
  const tier = SITE_META[focusSite]?.tier || "opensim";
  let tone = "neutral";
  let lead;
  if (Math.abs(dFocus) < 3) {
    lead = `Wariant B prawie nie zmienia obciążenia (${name}) względem A (${fmtPct(dFocus)}).`;
  } else if (dFocus < 0) {
    tone = "better";
    lead = `Wariant B odciąża ${name.toLowerCase()} o ok. ${Math.abs(dFocus).toFixed(0)}% względem A.`;
  } else {
    tone = "worse";
    lead = `Wariant B dokłada ${name.toLowerCase()} o ok. ${Math.abs(dFocus).toFixed(0)}% względem A.`;
  }
  const tierNote =
    tier === "literature"
      ? " To wskaźnik edukacyjny z literatury (nie OpenSim)."
      : ` Względem spokojnego biegu (1,0) masz ${bLoads[focusSite].toFixed(2)}.`;
  const injuryNote = injury ? ` Wybrałeś: ${injury.name}.` : "";
  const hotNote =
    hotSite !== focusSite && MODEL_SITES.includes(hotSite)
      ? ` Najmocniej w modelu OpenSim w B: ${hotName.toLowerCase()}.`
      : "";
  return { text: lead + tierNote + injuryNote + hotNote, tone };
}

function renderInjuryPanel(injury, focusSite) {
  const panel = $("injuryPanel");
  if (!injury) {
    const related = INJURIES.filter((x) => x.site === focusSite).slice(0, 2);
    panel.innerHTML = `
      <h3>Powiązane dolegliwości</h3>
      <p class="injury-panel-lede">Wybierz ból z listy albo karty poniżej — wtedy dopasujemy werdykt i tipy.</p>
      <ul class="injury-mini">
        ${related
          .map(
            (x) =>
              `<li><button type="button" data-pick-injury="${x.id}">${x.name}</button> <span>${x.aka}</span></li>`
          )
          .join("")}
      </ul>`;
    return;
  }
  const badge =
    injury.evidence === "opensim"
      ? `<span class="badge opensim">podparte OpenSim</span>`
      : `<span class="badge literature">wzorzec z literatury</span>`;
  panel.innerHTML = `
    <h3>${injury.name} ${badge}</h3>
    <p class="injury-aka">${injury.aka}</p>
    <dl class="injury-facts">
      <div><dt>Gdzie boli</dt><dd>${injury.where}</dd></div>
      <div><dt>Kiedy zwykle dokucza</dt><dd>${injury.flares}</dd></div>
      <div><dt>Źródła wzorca</dt><dd>${injury.sources}</dd></div>
    </dl>`;
}

function renderAtlas() {
  const root = $("injuryAtlas");
  root.innerHTML = "";
  for (const inj of INJURIES) {
    const card = document.createElement("article");
    card.className = "injury-card";
    card.dataset.injury = inj.id;
    const badge =
      inj.evidence === "opensim"
        ? `<span class="badge opensim">OpenSim</span>`
        : `<span class="badge literature">literatura</span>`;
    card.innerHTML = `
      <header>
        <h3>${inj.name}</h3>
        ${badge}
      </header>
      <p class="injury-aka">${inj.aka}</p>
      <p><strong>Gdzie:</strong> ${inj.where}</p>
      <p><strong>Kiedy:</strong> ${inj.flares}</p>
      <button type="button" data-pick-injury="${inj.id}">Użyj w symulacji</button>`;
    root.append(card);
  }
}

function populateFocusSelect() {
  const sel = $("focus");
  sel.innerHTML = "";
  const optAny = document.createElement("option");
  optAny.value = "any";
  optAny.textContent = "Gdzie najciężej w modelu OpenSim (B)";
  sel.append(optAny);

  const gModel = document.createElement("optgroup");
  gModel.label = "Tkanki OpenSim";
  for (const s of MODEL_SITES) {
    const o = document.createElement("option");
    o.value = s;
    o.textContent = SITE_META[s].label;
    gModel.append(o);
  }
  sel.append(gModel);

  const gPain = document.createElement("optgroup");
  gPain.label = "Typowy ból / kontuzja";
  for (const inj of INJURIES) {
    const o = document.createElement("option");
    o.value = inj.id;
    o.textContent = inj.name;
    gPain.append(o);
  }
  sel.append(gPain);
  sel.value = "pfps";
}

async function main() {
  const status = $("status");
  let fittedEstimate = null;
  let extendedParams = null;
  const statusBits = [];
  try {
    const res = await fetch("./tissue_surrogate_ridge.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    fittedEstimate = makeFittedPredictor(await res.json());
    statusBits.push("Model A OpenSim OK");
  } catch (err) {
    statusBits.push(`Model A fallback (${err.message})`);
    $("backend").value = "heuristic";
  }
  try {
    extendedParams = await loadExtendedModel();
    statusBits.push("Model B (literatura) OK");
  } catch (err) {
    statusBits.push(`Model B fallback (${err.message})`);
  }
  status.textContent = statusBits.join(" · ");

  populateFocusSelect();
  renderAtlas();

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
    const hotSite = hottest(bLoads, MODEL_SITES);
    const dFocus = pct(bLoads[focusSite], aLoads[focusSite]);
    $("deltaLine").textContent = `${SITE_META[focusSite].label}: ${fmtPct(dFocus)} (B względem A)`;
    const verdict = buildVerdict(focusSite, dFocus, hotSite, bLoads, injury);
    const verdictEl = $("verdict");
    verdictEl.textContent = verdict.text;
    verdictEl.className = `verdict ${verdict.tone === "neutral" ? "" : verdict.tone}`.trim();
    renderBars(aLoads, bLoads);
    renderInjuryPanel(injury, focusSite);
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

    document.querySelectorAll(".injury-card").forEach((card) => {
      card.classList.toggle("active", card.dataset.injury === focusValue);
    });
  };

  for (const id of ["backend", "focus", "paceA", "paceB", "gradeA", "gradeB", "cadA", "cadB"]) {
    $(id).addEventListener("input", redraw);
    $(id).addEventListener("change", redraw);
  }

  document.body.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-pick-injury]");
    if (!btn) return;
    $("focus").value = btn.dataset.pickInjury;
    redraw();
    $("results").scrollIntoView({ behavior: "smooth", block: "start" });
  });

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
        $("focus").value = "pfps";
      } else if (p === "downhill") {
        $("paceA").value = 5;
        $("paceB").value = 5;
        $("gradeA").value = 0;
        $("gradeB").value = -6;
        $("cadA").value = 0;
        $("cadB").value = 0;
        $("focus").value = "pfps";
      } else if (p === "uphill") {
        $("paceA").value = 5;
        $("paceB").value = 5;
        $("gradeA").value = 0;
        $("gradeB").value = 6;
        $("cadA").value = 0;
        $("cadB").value = 0;
        $("focus").value = "achilles_t";
      } else if (p === "itb") {
        $("paceA").value = 5;
        $("paceB").value = 5;
        $("gradeA").value = 0;
        $("gradeB").value = -5;
        $("cadA").value = 0;
        $("cadB").value = 10;
        $("focus").value = "itbs";
      } else if (p === "plantar") {
        $("paceA").value = 5;
        $("paceB").value = 4.4;
        $("gradeA").value = 0;
        $("gradeB").value = 0;
        $("cadA").value = 0;
        $("cadB").value = 8;
        $("focus").value = "plantar_f";
      } else if (p === "bsi") {
        $("paceA").value = 5;
        $("paceB").value = 4.5;
        $("gradeA").value = 0;
        $("gradeB").value = 0;
        $("cadA").value = -5;
        $("cadB").value = 10;
        $("focus").value = "tibial_bsi";
      } else if (p === "metatarsal") {
        $("paceA").value = 5;
        $("paceB").value = 4.6;
        $("gradeA").value = 0;
        $("gradeB").value = -3;
        $("cadA").value = 0;
        $("cadB").value = 10;
        $("focus").value = "metatarsal_bsi";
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
