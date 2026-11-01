from cadence_study.fused_risk import FusedRiskInput, fuse_risk


def test_calm_profile_is_low():
    r = fuse_risk(
        FusedRiskInput(
            cadence_delta_pct=0.10,
            km_last7_vs_typical="similar",
            hard_sessions_14d=1,
            pain_days_14d=0,
            strength_sessions_14d=2,
            rest_days_per_week=2,
        )
    )
    assert r.score_0_100 < 40
    assert r.level == "low"


def test_spike_plus_pain_is_high_or_urgent():
    r = fuse_risk(
        FusedRiskInput(
            cadence_delta_pct=-0.05,
            grade_deg=-4,
            focus_site="pfj",
            km_last7_vs_typical="up_40",
            hard_sessions_14d=4,
            longest_vs_typical="up_40",
            events=["first_quality", "km_spike"],
            pain_days_14d=8,
            prior_injury_12m=True,
            training_impact="missed_2",
            strength_sessions_14d=0,
            sleep_band="lt6",
            rest_days_per_week=0,
        )
    )
    assert r.score_0_100 >= 55
    assert r.level in {"high", "urgent"}
    assert r.reasons


def test_plus_cadence_lowers_tissue_component_vs_minus():
    low_cad = fuse_risk(FusedRiskInput(cadence_delta_pct=-0.08, focus_site="pfj"))
    high_cad = fuse_risk(FusedRiskInput(cadence_delta_pct=0.10, focus_site="pfj"))
    assert high_cad.components["tissue_0_35"] <= low_cad.components["tissue_0_35"]
