from pathlib import Path

import pytest

from cadence_study.vanhooren_do_io import (
    PROXY_SITES,
    parse_timenorm_filename,
    summarize_timenorm_xlsx,
)

SAMPLE = (
    Path(__file__).resolve().parents[1]
    / "data"
    / "raw"
    / "vanhooren"
    / "samples"
    / "Sub_01_333ms_TimeNorm.xlsx"
)


def test_parse_timenorm_filename():
    meta = parse_timenorm_filename("Sub_03_6deg_down_TimeNorm.xlsx")
    assert meta.subject == 3
    assert meta.condition == "6deg_down"
    assert meta.speed_mps == 3.33
    assert meta.grade_deg == -6.0


@pytest.mark.skipif(not SAMPLE.exists(), reason="local TimeNorm sample missing")
def test_summarize_sample_has_proxy_forces():
    row = summarize_timenorm_xlsx(SAMPLE)
    assert row["condition"] == "333ms"
    for site in PROXY_SITES:
        assert row[f"{site}_force"] > 0
