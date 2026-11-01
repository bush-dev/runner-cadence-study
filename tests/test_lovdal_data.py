from __future__ import annotations

from pathlib import Path

import numpy as np
import pytest

from cadence_study.lovdal_data import (
    N_DAYS,
    N_FEATS,
    day_feature_columns,
    default_day_csv,
    paper_athlete_split,
    to_sequences,
)


def test_day_feature_columns_count() -> None:
    assert len(day_feature_columns()) == N_DAYS * N_FEATS


def test_to_sequences_shape() -> None:
    X = np.arange(2 * 70, dtype=float).reshape(2, 70)
    S = to_sequences(X)
    assert S.shape == (2, 7, 10)
    assert S[0, 1, 0] == X[0, 10]


@pytest.mark.skipif(not default_day_csv().exists(), reason="Lövdal CSV not downloaded")
def test_paper_split_sizes() -> None:
    import pandas as pd

    df = pd.read_csv(default_day_csv())
    train_ids, test_ids = paper_athlete_split(df, n_test_athletes=10)
    assert len(test_ids) == 10
    assert len(set(train_ids) & set(test_ids)) == 0
    assert Path(default_day_csv()).stat().st_size > 1_000_000
