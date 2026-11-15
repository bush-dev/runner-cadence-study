from cadence_study.vanhooren_io import parse_trial_filename


def test_parse_speed_condition():
    meta = parse_trial_filename("Sub_03_333ms_FS.xlsx")
    assert meta.subject == 3
    assert meta.speed_mps == 3.33
    assert meta.grade_deg == 0.0
    assert meta.cadence_delta_spm == 0.0


def test_parse_grade_and_cadence():
    up = parse_trial_filename("Sub_01_6deg_up_FS.xlsx")
    assert up.grade_deg == 6.0
    hi = parse_trial_filename("Sub_02_highfreq_FS.xlsx")
    assert hi.cadence_delta_spm == 10.0
