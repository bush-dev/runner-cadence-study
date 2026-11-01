"""Explainable multi-factor overload risk index (tissue × load × symptoms × capacity).

This is **not** a validated onset model (no longitudinal labels here).
It fuses:
  - tissue modifiers (Van Hooren-style cadence/speed/grade)
  - training-load spikes (aligned with Forms v2 Q7–Q10)
  - symptoms / prior injury (Q16, Q22-style)
  - capacity buffers (strength, sleep, rest days)

Output = 0–100 score + level + reasons — triage/decision-support framing,
same honesty bar as runner-triage (no “98% injury predictor” claim).
"""

from __future__ import annotations

from dataclasses import asdict, dataclass, field

from cadence_study.tissue_load import estimate_relative_tissue_load


@dataclass
class FusedRiskInput:
    # Tissue / technique scenario
    speed_mps: float = 3.33
    grade_deg: float = 0.0
    cadence_delta_pct: float = 0.0
    # Optional focus site: pfj | tibia | achilles | any
    focus_site: str = "any"

    # Load (Forms-like)
    km_last7_vs_typical: str = "similar"  # down|similar|up_10_20|up_20_40|up_40|chaos
    hard_sessions_14d: int = 1
    longest_vs_typical: str = "similar"  # none|shorter|similar|up_10_20|up_20_40|up_40
    events: list[str] = field(default_factory=list)
    # events subset: new_shoes, km_spike, first_quality, first_hills, race, return_7d

    # Symptoms / history
    pain_days_14d: int = 0  # 0..14
    prior_injury_12m: bool = False
    training_impact: str = "none"  # none|run_through|reduced|missed_2|break|returning

    # Capacity
    strength_sessions_14d: int = 1
    sleep_band: str = "7_8"  # lt6|6_7|7_8|gt8|variable
    rest_days_per_week: int = 2


@dataclass(frozen=True)
class FusedRiskResult:
    score_0_100: int
    level: str  # low|elevated|high|urgent
    tissue: dict
    components: dict
    reasons: list[str]
    actions: list[str]
    disclaimer: str

    def to_dict(self) -> dict:
        return asdict(self)


_DISCLAIMER = (
    "Wyjaśnialny indeks przeciążenia (fuzja technika×load×objawy×pojemność). "
    "To nie walidowany model onset kontuzji i nie diagnoza medyczna. "
    "Bez longitudinalnych etykiet nie da się uczciwie podać AUC."
)


def _tissue_points(inp: FusedRiskInput) -> tuple[float, dict, list[str]]:
    est = estimate_relative_tissue_load(
        speed_mps=inp.speed_mps,
        grade_deg=inp.grade_deg,
        cadence_delta_pct=inp.cadence_delta_pct,
    )
    site = inp.focus_site.lower().strip()
    loads = {"pfj": est.pfj, "tibia": est.tibia, "achilles": est.achilles}
    if site in loads:
        rel = loads[site]
        focus = site
    else:
        focus = max(loads, key=loads.get)
        rel = loads[focus]

    # rel 1.0 ≈ neutral; map excess load to 0–35 points
    excess = max(0.0, rel - 0.95)
    points = min(35.0, excess * 80.0)  # rel 1.25 → ~24 pts; 1.4 → 35 capped soft
    if inp.cadence_delta_pct >= 0.075:
        points *= 0.85  # small credit already in rel; keep reasons clear

    reasons: list[str] = []
    if rel >= 1.15:
        reasons.append(
            f"Scenariusz techniki/obciążenia tkanek podbija {focus.upper()} "
            f"(wskaźnik względny {rel:.2f})."
        )
    if inp.cadence_delta_pct <= -0.05:
        reasons.append("Niższa kadencja vs preferred zwykle ↑ obciążenie stawów/ścięgien.")
    if inp.grade_deg >= 3 and focus in {"achilles", "tibia"}:
        reasons.append("Podbiegi/góra: większy udział Achillesa/piszczeli.")
    if inp.grade_deg <= -3 and focus == "pfj":
        reasons.append("Zbiegi: większy udział obciążenia przodu kolana (PFJ).")

    return points, {**est.to_dict(), "focus": focus, "focus_relative": rel}, reasons


def _load_points(inp: FusedRiskInput) -> tuple[float, list[str]]:
    pts = 0.0
    reasons: list[str] = []
    km = inp.km_last7_vs_typical
    km_map = {
        "down": 0,
        "similar": 2,
        "up_10_20": 8,
        "up_20_40": 16,
        "up_40": 24,
        "chaos": 14,
    }
    pts += km_map.get(km, 4)
    if km in {"up_20_40", "up_40"}:
        reasons.append("Wyraźny skok kilometrażu w ostatnich 7 dniach.")
    if km == "chaos":
        reasons.append("Nieregularny / powrotny kilometraż — trudniejsza adaptacja.")

    hs = max(0, min(6, int(inp.hard_sessions_14d)))
    pts += hs * 3.5
    if hs >= 3:
        reasons.append(f"Dużo jakości w 14 dni ({hs} sesji hard).")

    long_map = {
        "none": 0,
        "shorter": 0,
        "similar": 1,
        "up_10_20": 5,
        "up_20_40": 10,
        "up_40": 14,
    }
    pts += long_map.get(inp.longest_vs_typical, 2)
    if inp.longest_vs_typical in {"up_20_40", "up_40"}:
        reasons.append("Long wyraźnie dłuższy niż typowy.")

    ev = set(inp.events or [])
    event_w = {
        "new_shoes": 4,
        "km_spike": 6,
        "first_quality": 7,
        "first_hills": 6,
        "race": 5,
        "return_7d": 8,
    }
    for e, w in event_w.items():
        if e in ev:
            pts += w
    if "return_7d" in ev:
        reasons.append("Powrót po ≥7 dniach przerwy + obciążenie.")
    if "first_quality" in ev:
        reasons.append("Pierwsza jakość po dłuższej przerwie.")
    if "new_shoes" in ev:
        reasons.append("Nowe buty w większości biegów.")

    return min(40.0, pts), reasons


def _symptom_points(inp: FusedRiskInput) -> tuple[float, list[str]]:
    pts = 0.0
    reasons: list[str] = []
    pd = max(0, min(14, int(inp.pain_days_14d)))
    if pd >= 1:
        pts += min(25.0, 4.0 + pd * 1.8)
        reasons.append(f"Ból związany z bieganiem przez {pd} dni w ostatnich 14.")
    if inp.prior_injury_12m:
        pts += 6
        reasons.append("Kontuzja ograniczająca trening w ostatnich 12 mies.")
    impact = {
        "none": 0,
        "run_through": 4,
        "reduced": 8,
        "missed_2": 12,
        "break": 14,
        "returning": 7,
    }
    pts += impact.get(inp.training_impact, 0)
    if inp.training_impact in {"missed_2", "break"}:
        reasons.append("Dolegliwość już zmienia / zatrzymuje trening.")
    return min(35.0, pts), reasons


def _capacity_adjustment(inp: FusedRiskInput) -> tuple[float, list[str]]:
    """Negative points = protective buffer."""
    adj = 0.0
    reasons: list[str] = []
    st = max(0, min(4, int(inp.strength_sessions_14d)))
    if st == 0:
        adj += 5
        reasons.append("Brak siły nóg/bioder w 14 dni (słabszy bufor).")
    elif st >= 2:
        adj -= 6
        reasons.append("Siła dolnych partii ≥2×/14 dni — plus dla pojemności.")

    sleep = inp.sleep_band
    if sleep == "lt6":
        adj += 5
        reasons.append("Sen zwykle <6 h.")
    elif sleep in {"7_8", "gt8"}:
        adj -= 2

    rest = max(0, min(5, int(inp.rest_days_per_week)))
    if rest == 0:
        adj += 5
        reasons.append("Brak dni bez biegania w typowym tygodniu.")
    elif rest >= 2:
        adj -= 3

    return adj, reasons


def _level(score: int, symptom_heavy: bool) -> str:
    if score >= 75 or (symptom_heavy and score >= 60):
        return "urgent"
    if score >= 55:
        return "high"
    if score >= 35:
        return "elevated"
    return "low"


def _actions(level: str, focus: str) -> list[str]:
    base = {
        "low": [
            "Kontynuuj plan; trzymaj ≥1–2 easy + rozsądny long.",
            "Rozważ +5–10% kadencji na easy jako profilaktykę obciążenia.",
        ],
        "elevated": [
            "W tym tygodniu bez skoku km i bez dokładania jakości.",
            f"Jeśli cue techniki: +7.5–10% kadencji, szczególnie przy fokusie {focus}.",
            "Dopilnuj 1–2 sesji siły biodra/core.",
        ],
        "high": [
            "Obniż objętość ~20–30% i wyzeruj jakość na 7–14 dni.",
            "Zostaw tylko easy + siłę; obserwuj ból 24–48 h po.",
            "Przy bólu narastającym / w spoczynku — konsultacja fizjo.",
        ],
        "urgent": [
            "Priorytet: odciążenie i konsultacja fizjo/lekarza, nie kolejny hard.",
            "Nie awansuj return-to-run przy bólu >48 h lub kuleniu.",
            "Wróć do treningu dopiero po jasnym planie obciążenia.",
        ],
    }
    return base.get(level, base["elevated"])


def fuse_risk(inp: FusedRiskInput) -> FusedRiskResult:
    t_pts, tissue, t_reasons = _tissue_points(inp)
    l_pts, l_reasons = _load_points(inp)
    s_pts, s_reasons = _symptom_points(inp)
    c_adj, c_reasons = _capacity_adjustment(inp)

    raw = t_pts + l_pts + s_pts + c_adj
    score = int(round(max(0.0, min(100.0, raw))))
    symptom_heavy = inp.pain_days_14d >= 6 or inp.training_impact in {
        "missed_2",
        "break",
    }
    level = _level(score, symptom_heavy)
    reasons = t_reasons + l_reasons + s_reasons + c_reasons
    if not reasons:
        reasons.append("Brak silnych red-flagów w podanych sygnałach.")

    return FusedRiskResult(
        score_0_100=score,
        level=level,
        tissue=tissue,
        components={
            "tissue_0_35": round(t_pts, 1),
            "load_0_40": round(l_pts, 1),
            "symptoms_0_35": round(s_pts, 1),
            "capacity_adj": round(c_adj, 1),
            "weights_note": "Heurystyka wyjaśnialna; nie wyuczona na onset labels.",
        },
        reasons=reasons,
        actions=_actions(level, tissue.get("focus", "any")),
        disclaimer=_DISCLAIMER,
    )
