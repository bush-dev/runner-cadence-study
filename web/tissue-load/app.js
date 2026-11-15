import {
  MODEL_SITES,
  SOFT_SITES,
  BONE_SITES,
  SITE_META,
  INJURIES,
  REGIONS,
  injuryById,
  injuriesInRegion,
  estimateLiteratureSites,
  loadExtendedModel,
  loadMuscleProxyModel,
} from "./injuries.js";
import { fuseRisk, mapPainNow } from "./fused.js";

const ALL_SITES = [...MODEL_SITES, ...SOFT_SITES, ...BONE_SITES];
const STORAGE_KEY = "tissueload.you.v2";
const SURFACE_MULT = { soft: 0.92, road: 1.0, track: 1.05 };
const $ = (id) => document.getElementById(id);

let showAllSites = false;
let activeRegion = "knee";

function prefSpm() {
  return Number($("prefCad")?.value || 170);
}

function clamp(x, lo, hi) {
  return Math.max(lo, Math.min(hi, x));
}

function paceToMps(paceMinPerKm) {
  return 1000 / (paceMinPerKm * 60);
}

/** 5.95 min/km → "5:57" (how runners read pace). */
function formatPace(paceMinPerKm) {
  const totalSec = Math.round(Number(paceMinPerKm) * 60);
  const mm = Math.floor(totalSec / 60);
  const ss = totalSec % 60;
  return `${mm}:${String(ss).padStart(2, "0")}`;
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
  const modelPreferred = model.preferred_spm_for_pct || 170;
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
    // Surrogate was trained with cad_spm = delta_pct * preferred_spm (~170).
    const cadSpm = dCad * modelPreferred;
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
  if (
    injury?.evidence === "do_proxy" ||
    SITE_META[site]?.tier === "do_proxy" ||
    ["patellar", "rectus", "iliopsoas", "glute_med", "itb", "hamstring"].includes(site)
  ) {
    return `<span class="badge do_proxy">DO proxy</span>`;
  }
  if (BONE_SITES.includes(site) || injury?.category === "bone") {
    return `<span class="badge bone">BSI · literatura</span>`;
  }
  return `<span class="badge literature">literatura</span>`;
}

function recommend(current, estimateFn, focusSite) {
  const tips = [];
  const base = prefSpm();
  for (const dSpm of [7.5, 10]) {
    if (dSpm <= current.cadSpm + 1e-9) continue;
    const loads = estimateFn({
      speedMps: current.speedMps,
      gradeDeg: current.gradeDeg,
      cadenceDeltaPct: dSpm / base,
    });
    tips.push({
      text: `Podnieś kadencję o +${dSpm % 1 ? dSpm.toFixed(1) : dSpm} (do ~${Math.round(base + dSpm)}/min)`,
      why: "krótsze kroki",
      delta: pct(loads[focusSite], current.loads[focusSite]),
    });
  }
  if (
    ["pfj", "itb", "glute_med", "plantar", "metatarsal"].includes(focusSite) &&
    current.gradeDeg < -1
  ) {
    const loads = estimateFn({
      speedMps: current.speedMps,
      gradeDeg: 0,
      cadenceDeltaPct: current.cadSpm / base,
    });
    tips.push({
      text: "Spłaszcz zbieg (→ 0°)",
      why: "zbieg dokłada tej okolicy",
      delta: pct(loads[focusSite], current.loads[focusSite]),
    });
  }
  if (
    [
      "achilles",
      "tibia",
      "patellar",
      "rectus",
      "iliopsoas",
      "hamstring",
      "femoral_neck",
    ].includes(focusSite) && current.gradeDeg > 1
  ) {
    const loads = estimateFn({
      speedMps: current.speedMps,
      gradeDeg: 0,
      cadenceDeltaPct: current.cadSpm / base,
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
      cadenceDeltaPct: current.cadSpm / base,
    });
    tips.push({
      text: `Zwolnij do ~${formatPace(1000 / (slower * 60))} /km`,
      why: "mniej obciążenia na krok",
      delta: pct(loads[focusSite], current.loads[focusSite]),
    });
  }
  tips.sort((a, b) => a.delta - b.delta);
  return tips.slice(0, 3);
}

function readYou() {
  return {
    easyPace: Number($("easyPace").value),
    prefCad: prefSpm(),
    massKg: Number($("massKg").value),
    surface: $("surface").value,
    durA: Number($("durA").value),
    durB: Number($("durB").value),
    kmWeek: $("kmWeek").value,
    painNow: $("painNow").value,
    hard14: Number($("hard14").value),
    strength14: Number($("strength14").value),
    sleepBand: $("sleepBand").value,
    restDays: Number($("restDays").value),
  };
}

function saveYou() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(readYou()));
  } catch {
    /* ignore */
  }
}

function loadYou() {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) || localStorage.getItem("tissueload.you.v1");
    if (!raw) return;
    const y = JSON.parse(raw);
    if (y.easyPace) $("easyPace").value = y.easyPace;
    if (y.prefCad) $("prefCad").value = y.prefCad;
    if (y.massKg) $("massKg").value = y.massKg;
    if (y.surface) $("surface").value = y.surface;
    if (y.durA) $("durA").value = y.durA;
    if (y.durB) $("durB").value = y.durB;
    if (y.kmWeek) $("kmWeek").value = y.kmWeek;
    if (y.painNow) $("painNow").value = y.painNow;
    if (y.hard14 != null) $("hard14").value = y.hard14;
    if (y.strength14 != null) $("strength14").value = y.strength14;
    if (y.sleepBand) $("sleepBand").value = y.sleepBand;
    if (y.restDays != null) $("restDays").value = y.restDays;
  } catch {
    /* ignore */
  }
}

function readScenario(prefix) {
  const pace = Number($(prefix === "A" ? "paceA" : "paceB").value);
  const grade = Number($(prefix === "A" ? "gradeA" : "gradeB").value);
  const cadSpm = Number($(prefix === "A" ? "cadA" : "cadB").value);
  const base = prefSpm();
  return {
    pace,
    gradeDeg: grade,
    cadSpm,
    speedMps: paceToMps(pace),
    cadenceDeltaPct: cadSpm / base,
  };
}

function normalizeToPersonal(loads, refLoads) {
  const out = {};
  for (const site of ALL_SITES) {
    const ref = refLoads[site] || 1;
    out[site] = loads[site] / ref;
  }
  return out;
}

function sessionDose(relLoad, durationMin, massKg, surface) {
  const surf = SURFACE_MULT[surface] || 1;
  return relLoad * (durationMin / 45) * (massKg / 70) * surf;
}

function syncLabels() {
  const you = readYou();
  $("easyPaceVal").textContent = formatPace(you.easyPace);
  $("prefCadVal").textContent = String(you.prefCad);
  $("massVal").textContent = String(you.massKg);
  $("durAVal").textContent = String(you.durA);
  $("durBVal").textContent = String(you.durB);
  $("paceAVal").textContent = formatPace(Number($("paceA").value));
  $("paceBVal").textContent = formatPace(Number($("paceB").value));
  $("gradeAVal").textContent = `${Number($("gradeA").value).toFixed(1)}°`;
  $("gradeBVal").textContent = `${Number($("gradeB").value).toFixed(1)}°`;
  const abs = (delta) => {
    const n = Number(delta);
    return `${you.prefCad + n}/min (${n >= 0 ? "+" : ""}${n})`;
  };
  $("cadAVal").textContent = abs($("cadA").value);
  $("cadBVal").textContent = abs($("cadB").value);
  if ($("hardVal")) $("hardVal").textContent = String(you.hard14);
  if ($("strengthVal")) $("strengthVal").textContent = String(you.strength14);
  if ($("restVal")) $("restVal").textContent = String(you.restDays);
}

function renderDeltaBoard({ focusSite, aPers, bPers, doseA, doseB }) {
  const dLoad = pct(bPers[focusSite], aPers[focusSite]);
  const dDose = pct(doseB, doseA);
  const loadClass = Math.abs(dLoad) < 3 ? "flat" : dLoad < 0 ? "down" : "up";
  const doseClass = Math.abs(dDose) < 3 ? "flat" : dDose < 0 ? "down" : "up";
  $("deltaBoard").innerHTML = `
    <div class="delta-col">
      <span class="delta-label">Twój bieg</span>
      <strong>${aPers[focusSite].toFixed(2)}</strong>
      <small>obciążenie · Twój easy = 1,0</small>
    </div>
    <div class="delta-mid ${loadClass}">
      <span>${fmtPct(dLoad)}</span>
      <small>po zmianie</small>
    </div>
    <div class="delta-col">
      <span class="delta-label">Po zmianie</span>
      <strong>${bPers[focusSite].toFixed(2)}</strong>
      <small>ta sama okolica</small>
    </div>
    <div class="delta-dose ${doseClass}">
      <span>Dawka sesji ${fmtPct(dDose)}</span>
      <small>Twój bieg ${doseA.toFixed(2)} · po zmianie ${doseB.toFixed(2)}</small>
    </div>`;
}

function buildFusedArgs(you, scenario, relLoad, focusSite) {
  const pain = mapPainNow(you.painNow);
  return {
    relLoad,
    focusSite,
    cadenceDeltaPct: scenario.cadenceDeltaPct,
    gradeDeg: scenario.gradeDeg,
    kmWeek: you.kmWeek,
    hardSessions14d: you.hard14,
    painDays: pain.painDays,
    trainingImpact: pain.impact,
    strengthSessions14d: you.strength14,
    sleepBand: you.sleepBand,
    restDaysPerWeek: you.restDays,
  };
}

function renderFusedBoard({ fusedA, fusedB, focusSite }) {
  const board = $("fusedBoard");
  if (!board) return;
  const d = fusedB.score0_100 - fusedA.score0_100;
  const dClass = Math.abs(d) < 3 ? "flat" : d < 0 ? "down" : "up";
  const cA = fusedA.components;
  const cB = fusedB.components;
  const reasons = [...new Set([...fusedA.reasons, ...fusedB.reasons])].slice(0, 4);
  const actions = fusedB.actions.slice(0, 3);
  board.innerHTML = `
    <div class="fused-head">
      <h3>Indeks przeciążenia</h3>
      <span class="badge fuse">krok × km/ostre × ból × bufor</span>
    </div>
    <div class="fused-scores">
      <div class="fused-col level-${fusedA.level}">
        <span class="delta-label">Twój bieg</span>
        <strong>${fusedA.score0_100}</strong>
        <small>${fusedA.levelLabel}</small>
      </div>
      <div class="delta-mid ${dClass}">
        <span>${d >= 0 ? "+" : ""}${d}</span>
        <small>punkty</small>
      </div>
      <div class="fused-col level-${fusedB.level}">
        <span class="delta-label">Po zmianie</span>
        <strong>${fusedB.score0_100}</strong>
        <small>${fusedB.levelLabel}</small>
      </div>
    </div>
    <div class="fused-components" aria-label="Składowe">
      <div><span>Tkanka (${SITE_META[focusSite]?.label || focusSite})</span><em>${cA.tissue_0_35} → ${cB.tissue_0_35}</em></div>
      <div><span>Objętość i ostre treningi</span><em>${cA.load_0_40}</em></div>
      <div><span>Ból / dolegliwości</span><em>${cA.symptoms_0_35}</em></div>
      <div><span>Bufor (siła, sen, odpoczynek)</span><em>${cA.capacity_adj >= 0 ? "+" : ""}${cA.capacity_adj}</em></div>
    </div>
    <div class="fused-lists">
      <div>
        <p class="fused-kicker">Dlaczego</p>
        <ul>${reasons.map((r) => `<li>${r}</li>`).join("")}</ul>
      </div>
      <div>
        <p class="fused-kicker">Na tydzień (po zmianie)</p>
        <ul>${actions.map((a) => `<li>${a}</li>`).join("")}</ul>
      </div>
    </div>
    <p class="fused-note">${fusedB.disclaimer}</p>`;
}

function renderReality({ you, injury }) {
  const box = $("realityBox");
  const bits = [];
  if (you.kmWeek === "up_40") bits.push("Ten tydzień mocno powyżej normy km — indeks load jest wyżej.");
  else if (you.kmWeek === "up_20_40") bits.push("Km +20–40%: load waży mocniej niż sam słupek techniki.");
  else if (you.kmWeek === "up_10_20") bits.push("Lekki wzrost km — unikaj dokładania tempa i czasu naraz.");
  if (you.painNow === "during") bits.push("Ból w trakcie mocno podbija składową objawów w indeksie.");
  else if (you.painNow === "after") bits.push("Ból po biegu: nie dokładaj dawki tydzień do tygodnia.");
  else if (you.painNow === "warmup") bits.push("Ból na rozgrzewce: i tak pilnuj skoku dawki.");
  if (you.hard14 >= 3) {
    bits.push("Dużo ostrych treningów w 2 tyg. — sama zmiana kroku tego nie „kasuje”.");
  }
  if (you.strength14 === 0) {
    bits.push("Bez ćwiczeń siłowych organizm ma mniejszy bufor na obciążenie.");
  }
  if (injury?.category === "bone" && you.painNow !== "none") {
    bits.push("Przy podejrzeniu BSI indeks i słupki są tylko orientacją.");
  }
  if (!bits.length) {
    box.innerHTML = `<p class="reality-note">Kontekst tygodnia spokojny — różnica indeksu wynika głównie z tego, co zmieniasz w prawym biegu.</p>`;
    return;
  }
  box.innerHTML = `<ul>${bits.map((b) => `<li>${b}</li>`).join("")}</ul>`;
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
  const sense = Math.abs(d) < 3 ? "prawie to samo" : d < 0 ? "lżej po zmianie" : "ciężej po zmianie";
  info.innerHTML = `<span>Twój bieg ${aLoads[site].toFixed(2)} · po zmianie ${bLoads[site].toFixed(2)}</span><span>${fmtPct(d)} · ${sense}</span>`;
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
  primary.innerHTML = `<div class="bar-group-head"><h3>Obciążenie okolicy</h3>${evidenceBadge(focusSite)}</div>
    <p class="bar-key"><i class="key-a"></i> Twój bieg (przygaszony) · <i class="key-b"></i> po zmianie (jasny)</p>`;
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
      <p class="focus-kicker">Okolica</p>
      <h3>${meta.label} ${evidenceBadge(focusSite)}</h3>`;
    return;
  }
  card.innerHTML = `
    <p class="focus-kicker">Ból → okolica</p>
    <h3>${injury.name} ${evidenceBadge(focusSite, injury)}</h3>
    <p class="map-line">Patrzymy na <strong style="color:${meta.color}">${meta.label}</strong></p>
    <p>${injury.where}</p>`;
}

function renderBridge(injury, focusSite) {
  const el = $("bridge");
  const meta = SITE_META[focusSite];
  if (!injury) {
    el.innerHTML =
      "<p>Wybierz strefę i ból — wynik poniżej czyta tylko tę okolicę.</p>";
    return;
  }
  const src = evidenceKind(injury);
  el.innerHTML = `
    <p><strong>${injury.short || injury.name}</strong> → słupek
    <strong style="color:${meta.color}">${meta.label}</strong>
    <span class="bridge-src">· ${src}</span></p>
    <p class="bridge-where">${injury.where}</p>
    <button type="button" class="bridge-action" id="bridgeTypical">Podpowiedz zmianę dla tego bólu</button>`;
}

function evidenceKind(inj) {
  if (inj.category === "bone") return "kość · ostrożnie";
  if (inj.evidence === "opensim") return "OpenSim";
  if (inj.evidence === "do_proxy") return "DO proxy";
  return "literatura";
}

function renderRegionTabs() {
  const tabs = $("regionTabs");
  if (!tabs) return;
  tabs.innerHTML = "";
  for (const region of REGIONS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `region-tab${activeRegion === region.id ? " active" : ""}`;
    btn.dataset.region = region.id;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", activeRegion === region.id ? "true" : "false");
    btn.innerHTML = `<strong>${region.label}</strong><span>${region.hint}</span>`;
    tabs.append(btn);
  }
}

function selectRegion(regionId) {
  activeRegion = regionId;
  const list = injuriesInRegion(regionId);
  const current = $("focus").value;
  if (!list.some((inj) => inj.id === current) && list[0]) {
    $("focus").value = list[0].id;
  }
}

function renderChips(activeId) {
  const root = $("painChips");
  root.innerHTML = "";
  const injury = injuryById(activeId);
  if (injury?.region) activeRegion = injury.region;
  renderRegionTabs();
  const list = injuriesInRegion(activeRegion);
  const head = document.createElement("p");
  head.className = "atlas-count";
  head.textContent = `${list.length} typowe bóle w tej strefie`;
  root.append(head);
  const wrap = document.createElement("div");
  wrap.className = "pain-chips";
  for (const inj of list) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `chip${activeId === inj.id ? " active" : ""}`;
    btn.dataset.pickInjury = inj.id;
    btn.setAttribute("role", "option");
    btn.setAttribute("aria-selected", activeId === inj.id ? "true" : "false");
    btn.innerHTML = `<span class="chip-name">${inj.short || inj.name}</span><span class="chip-meta">${evidenceKind(inj)}</span>`;
    wrap.append(btn);
  }
  root.append(wrap);
}

function renderTips(tips, focusSite, injury) {
  const mount = $("tipsMount");
  const label = SITE_META[focusSite]?.label?.toLowerCase() || focusSite;
  const leverItems = tips.length
    ? tips
        .map((tip) => {
          const relief =
            tip.delta < -1
              ? `${fmtPct(tip.delta)} na ${label}`
              : tip.delta > 1
                ? `raczej nie ulży (${fmtPct(tip.delta)})`
                : "efekt mały";
          return `<li><strong>${tip.text}</strong><span>${tip.why} · ${relief}</span></li>`;
        })
        .join("")
    : "<li><strong>Brak prostej dźwigni</strong><span>W tym zakresie suwaków niewiele się zmienia.</span></li>";

  const practice = injury
    ? injury.tips
        .slice(0, 2)
        .map((t) => `<li>${t}</li>`)
        .join("")
    : "<li>Wybierz ból wyżej, żeby dostać wskazówki praktyczne pod objaw.</li>";

  mount.innerHTML = `
    <div class="tip-block">
      <h3>Co jeszcze zmienić po prawej</h3>
      <p class="tips-intro">Sugestie z suwaków — od największej ulgi dla ${label}.</p>
      <ul class="tip-levers">${leverItems}</ul>
    </div>
    <div class="tip-block">
      <h3>Na treningu</h3>
      <ul class="tip-practice">${practice}</ul>
    </div>`;
}

function buildVerdict(focusSite, dFocus, injury, dDose) {
  const name = SITE_META[focusSite]?.label || focusSite;
  let tone = "neutral";
  let lead;
  if (Math.abs(dFocus) < 3) {
    lead = `Po zmianie obciążenie (${name}) prawie bez różnicy względem Twojego biegu: ${fmtPct(dFocus)}.`;
  } else if (dFocus < 0) {
    tone = "better";
    lead = `Po zmianie ${name.toLowerCase()} ma ok. ${Math.abs(dFocus).toFixed(0)}% lżej niż w Twoim biegu.`;
  } else {
    tone = "worse";
    lead = `Po zmianie ${name.toLowerCase()} ma ok. ${Math.abs(dFocus).toFixed(0)}% ciężej niż w Twoim biegu.`;
  }
  if (Number.isFinite(dDose) && Math.abs(dDose - dFocus) > 8) {
    lead += ` Dawka całej sesji: ${fmtPct(dDose)}.`;
    if (dDose > 5 && tone !== "worse") tone = "worse";
    if (dDose < -5 && dFocus < 0) tone = "better";
  }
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

function applyPreset(p, { keepFocus = false } = {}) {
  const focusNow = $("focus").value;
  const set = (paceA, paceB, gradeA, gradeB, cadA, cadB, focus) => {
    $("paceA").value = paceA;
    $("paceB").value = paceB;
    $("gradeA").value = gradeA;
    $("gradeB").value = gradeB;
    $("cadA").value = cadA;
    $("cadB").value = cadB;
    if (!keepFocus) $("focus").value = focus;
  };
  if (p === "cadence") set(5, 5, 0, 0, 0, 10, keepFocus ? focusNow : "pfps");
  else if (p === "downhill") set(5, 5, 0, -6, 0, 0, keepFocus ? focusNow : "pfps");
  else if (p === "uphill") set(5, 5, 0, 6, 0, 0, keepFocus ? focusNow : "achilles_t");
  else if (p === "bsi") set(5, 4.5, 0, 0, -5, 10, keepFocus ? focusNow : "tibial_bsi");
  else if (p === "rectus") set(5.3, 4.2, 0, 0, 0, 0, keepFocus ? focusNow : "rectus_prox");
  else if (p === "hamstring") set(5.2, 4.3, 0, 4, 0, 0, keepFocus ? focusNow : "hamstring_t");
  else if (p === "iliopsoas") set(5.2, 5.2, 0, 6, 0, 0, keepFocus ? focusNow : "iliopsoas_t");
  else if (p === "gtps") set(5.2, 5.2, 0, -5, 0, 8, keepFocus ? focusNow : "gtps");
  else {
    // reset: match B to A
    $("paceB").value = $("paceA").value;
    $("gradeB").value = $("gradeA").value;
    $("cadB").value = $("cadA").value;
    $("durB").value = $("durA").value;
  }
}

function applyTypicalForCurrentInjury() {
  const inj = injuryById($("focus").value);
  const preset = inj?.preset || "cadence";
  applyPreset(preset, { keepFocus: true });
}

function setNum(id, raw) {
  if (raw == null || raw === "") return;
  const n = Number(raw);
  if (!Number.isFinite(n)) return;
  const el = $(id);
  if (!el) return;
  el.value = String(n);
}

function buildShareParams() {
  const you = readYou();
  const p = new URLSearchParams();
  p.set("f", $("focus").value);
  p.set("pa", $("paceA").value);
  p.set("pb", $("paceB").value);
  p.set("ga", $("gradeA").value);
  p.set("gb", $("gradeB").value);
  p.set("ca", $("cadA").value);
  p.set("cb", $("cadB").value);
  p.set("da", $("durA").value);
  p.set("db", $("durB").value);
  p.set("easy", String(you.easyPace));
  p.set("cad", String(you.prefCad));
  p.set("mass", String(you.massKg));
  p.set("surf", you.surface);
  p.set("km", you.kmWeek);
  p.set("pain", you.painNow);
  p.set("hard", String(you.hard14));
  p.set("str", String(you.strength14));
  p.set("sleep", you.sleepBand);
  p.set("rest", String(you.restDays));
  return p;
}

function writeShareHash() {
  const next = `#tl=${buildShareParams().toString()}`;
  if (location.hash !== next) {
    history.replaceState(null, "", `${location.pathname}${location.search}${next}`);
  }
}

function parseShareParams() {
  let raw = "";
  if (location.hash.startsWith("#tl=")) raw = location.hash.slice(4);
  else {
    const q = new URLSearchParams(location.search).get("tl");
    if (q) raw = q;
  }
  if (!raw) return null;
  try {
    return new URLSearchParams(raw);
  } catch {
    return null;
  }
}

function applyShareParams(p) {
  if (!p) return false;
  const focus = p.get("f");
  if (focus && injuryById(focus)) $("focus").value = focus;
  setNum("paceA", p.get("pa"));
  setNum("paceB", p.get("pb"));
  setNum("gradeA", p.get("ga"));
  setNum("gradeB", p.get("gb"));
  setNum("cadA", p.get("ca"));
  setNum("cadB", p.get("cb"));
  setNum("durA", p.get("da"));
  setNum("durB", p.get("db"));
  setNum("easyPace", p.get("easy"));
  setNum("prefCad", p.get("cad"));
  setNum("massKg", p.get("mass"));
  const surf = p.get("surf");
  if (surf && ["soft", "road", "track"].includes(surf)) $("surface").value = surf;
  const km = p.get("km");
  if (km && ["down", "similar", "up_10_20", "up_20_40", "up_40"].includes(km)) {
    $("kmWeek").value = km;
  }
  const pain = p.get("pain");
  if (pain && ["none", "warmup", "during", "after"].includes(pain)) $("painNow").value = pain;
  setNum("hard14", p.get("hard"));
  setNum("strength14", p.get("str"));
  const sleep = p.get("sleep");
  if (sleep && ["lt6", "6_7", "7_8", "gt8", "variable"].includes(sleep)) {
    $("sleepBand").value = sleep;
  }
  setNum("restDays", p.get("rest"));
  return true;
}

async function copyShareLink() {
  writeShareHash();
  const url = location.href;
  const status = $("shareStatus");
  try {
    await navigator.clipboard.writeText(url);
    if (status) {
      status.hidden = false;
      status.textContent = "Link skopiowany — działa po odblokowaniu hasłem.";
      window.setTimeout(() => {
        status.hidden = true;
      }, 3200);
    }
  } catch {
    if (status) {
      status.hidden = false;
      status.textContent = `Skopiuj ręcznie: ${url}`;
    }
  }
}

async function main() {
  const status = $("status");
  let fittedEstimate = null;
  let extendedParams = null;
  let muscleProxyEstimate = null;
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
    muscleProxyEstimate = await loadMuscleProxyModel();
    bits.push("Model B2 DO OK");
  } catch (err) {
    bits.push(`Model B2 fallback (${err.message})`);
  }
  try {
    extendedParams = await loadExtendedModel();
    bits.push("Model B lit OK");
  } catch (err) {
    bits.push(`Model B lit fallback (${err.message})`);
  }
  status.textContent = bits.join(" · ");

  loadYou();
  populateFocusSelect();
  applyShareParams(parseShareParams());

  const estimateRaw = (scenario) => {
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
    // Soft sites: B2 DO proxies where LOSO is usable; plantar stays literature
    // (plantar DO R² ≈ 0.05 — too weak to prefer over lit pattern).
    const proxy = muscleProxyEstimate
      ? muscleProxyEstimate({
          speedMps: scenario.speedMps,
          gradeDeg: scenario.gradeDeg,
          cadenceDeltaPct: scenario.cadenceDeltaPct,
        })
      : {};
    const soft = {
      patellar: proxy.patellar ?? lit.patellar,
      rectus: proxy.rectus ?? lit.rectus,
      iliopsoas: proxy.iliopsoas ?? lit.iliopsoas,
      glute_med: proxy.glute_med ?? lit.glute_med,
      itb: proxy.itb ?? lit.itb,
      hamstring: proxy.hamstring ?? lit.hamstring,
      plantar: lit.plantar,
    };
    const bone = Object.fromEntries(BONE_SITES.map((s) => [s, lit[s]]));
    return mergeLoads(model, { ...soft, ...bone });
  };

  const redraw = () => {
    syncLabels();
    saveYou();
    const you = readYou();
    const a = readScenario("A");
    const b = readScenario("B");
    const personalRef = estimateRaw({
      speedMps: paceToMps(you.easyPace),
      gradeDeg: 0,
      cadenceDeltaPct: 0,
    });
    const aRaw = estimateRaw(a);
    const bRaw = estimateRaw(b);
    const aLoads = normalizeToPersonal(aRaw, personalRef);
    const bLoads = normalizeToPersonal(bRaw, personalRef);
    const focusValue = $("focus").value;
    const injury = injuryById(focusValue);
    const focusSite = resolveFocusSite(focusValue, bLoads);
    const dFocus = pct(bLoads[focusSite], aLoads[focusSite]);
    const doseA = sessionDose(aLoads[focusSite], you.durA, you.massKg, you.surface);
    const doseB = sessionDose(bLoads[focusSite], you.durB, you.massKg, you.surface);
    const dDose = pct(doseB, doseA);
    const verdict = buildVerdict(focusSite, dFocus, injury, dDose);
    const verdictEl = $("verdict");
    verdictEl.textContent = verdict.text;
    verdictEl.className = `verdict ${verdict.tone === "neutral" ? "" : verdict.tone}`.trim();
    $("compareTitle").textContent = injury
      ? `Obciążenie: ${SITE_META[focusSite].label}`
      : "Porównanie obciążenia";
    renderChips(focusValue);
    renderBridge(injury, focusSite);
    renderFocusCard(injury, focusSite);
    renderDeltaBoard({
      focusSite,
      aPers: aLoads,
      bPers: bLoads,
      doseA,
      doseB,
    });
    const fusedA = fuseRisk(buildFusedArgs(you, a, aLoads[focusSite], focusSite));
    const fusedB = fuseRisk(buildFusedArgs(you, b, bLoads[focusSite], focusSite));
    renderFusedBoard({ fusedA, fusedB, focusSite });
    renderReality({ you, injury });
    renderBars(aLoads, bLoads, focusSite);
    $("toggleAll").textContent = showAllSites ? "Ukryj inne okolice" : "Pokaż inne okolice";
    const tips = recommend(
      {
        speedMps: b.speedMps,
        gradeDeg: b.gradeDeg,
        cadSpm: b.cadSpm,
        loads: bLoads,
      },
      (args) => normalizeToPersonal(estimateRaw(args), personalRef),
      focusSite
    );
    renderTips(tips, focusSite, injury);
    writeShareHash();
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
    "easyPace",
    "prefCad",
    "massKg",
    "surface",
    "durA",
    "durB",
    "kmWeek",
    "painNow",
    "hard14",
    "strength14",
    "sleepBand",
    "restDays",
  ]) {
    $(id).addEventListener("input", redraw);
    $(id).addEventListener("change", redraw);
  }

  document.body.addEventListener("click", (ev) => {
    const regionBtn = ev.target.closest("[data-region]");
    if (regionBtn) {
      selectRegion(regionBtn.dataset.region);
      showAllSites = false;
      redraw();
      return;
    }
    const injuryBtn = ev.target.closest("[data-pick-injury]");
    if (injuryBtn) {
      $("focus").value = injuryBtn.dataset.pickInjury;
      showAllSites = false;
      redraw();
      return;
    }
    if (ev.target.closest("#bridgeTypical") || ev.target.closest("#applyTypical")) {
      applyTypicalForCurrentInjury();
      showAllSites = false;
      redraw();
    }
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

  $("copyShare")?.addEventListener("click", () => {
    copyShareLink();
  });

  window.addEventListener("hashchange", () => {
    if (applyShareParams(parseShareParams())) redraw();
  });

  redraw();
}

main();
