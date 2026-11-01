"""Small day-sequence TransformerEncoder vs Lövdal day windows."""

from __future__ import annotations

from dataclasses import asdict, dataclass

import numpy as np
import torch
from sklearn.metrics import average_precision_score, roc_auc_score
from torch import nn
from torch.utils.data import DataLoader, TensorDataset

from cadence_study.lovdal_data import (
    N_DAYS,
    N_FEATS,
    balanced_indices,
    healthy_mean_std,
    load_day_frame,
    normalize_features,
    paper_athlete_split,
    to_sequences,
)


@dataclass
class TransformerRunConfig:
    n_test_athletes: int = 10
    n_exp: int = 3
    samples_per_class: int = 2048
    d_model: int = 32
    n_heads: int = 4
    n_layers: int = 2
    dropout: float = 0.1
    batch_size: int = 256
    epochs: int = 12
    lr: float = 1e-3
    weight_decay: float = 1e-4
    seed: int = 42


class DayTransformer(nn.Module):
    def __init__(
        self,
        *,
        d_model: int = 32,
        n_heads: int = 4,
        n_layers: int = 2,
        dropout: float = 0.1,
    ) -> None:
        super().__init__()
        self.proj = nn.Linear(N_FEATS, d_model)
        self.pos = nn.Parameter(torch.zeros(1, N_DAYS, d_model))
        enc_layer = nn.TransformerEncoderLayer(
            d_model=d_model,
            nhead=n_heads,
            dim_feedforward=d_model * 4,
            dropout=dropout,
            batch_first=True,
            activation="gelu",
            norm_first=True,
        )
        self.encoder = nn.TransformerEncoder(enc_layer, num_layers=n_layers)
        self.head = nn.Sequential(
            nn.LayerNorm(d_model),
            nn.Linear(d_model, 1),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        # x: (B, 7, 10)
        h = self.proj(x) + self.pos
        h = self.encoder(h)
        h = h.mean(dim=1)
        return self.head(h).squeeze(-1)


def _train_one(
    model: DayTransformer,
    X: np.ndarray,
    y: np.ndarray,
    *,
    epochs: int,
    batch_size: int,
    lr: float,
    weight_decay: float,
    device: torch.device,
    seed: int,
) -> DayTransformer:
    torch.manual_seed(seed)
    ds = TensorDataset(
        torch.from_numpy(X.astype(np.float32)),
        torch.from_numpy(y.astype(np.float32)),
    )
    loader = DataLoader(ds, batch_size=batch_size, shuffle=True, drop_last=False)
    model = model.to(device)
    opt = torch.optim.AdamW(model.parameters(), lr=lr, weight_decay=weight_decay)
    loss_fn = nn.BCEWithLogitsLoss()
    model.train()
    for _ in range(epochs):
        for xb, yb in loader:
            xb = xb.to(device)
            yb = yb.to(device)
            opt.zero_grad(set_to_none=True)
            logits = model(xb)
            loss = loss_fn(logits, yb)
            loss.backward()
            opt.step()
    return model


@torch.no_grad()
def _predict_proba(model: DayTransformer, X: np.ndarray, device: torch.device) -> np.ndarray:
    model.eval()
    out = []
    for i in range(0, len(X), 1024):
        xb = torch.from_numpy(X[i : i + 1024].astype(np.float32)).to(device)
        logits = model(xb)
        out.append(torch.sigmoid(logits).cpu().numpy())
    return np.concatenate(out, axis=0)


def run_transformer_day(cfg: TransformerRunConfig | None = None) -> dict:
    cfg = cfg or TransformerRunConfig()
    device = torch.device("cpu")
    df = load_day_frame()
    train_ids, test_ids = paper_athlete_split(df, n_test_athletes=cfg.n_test_athletes)
    train_df = df[df["Athlete ID"].isin(train_ids)].copy()
    test_df = df[df["Athlete ID"].isin(test_ids)].copy()

    train_mean, train_std = healthy_mean_std(train_df)
    test_mean, test_std = healthy_mean_std(test_df)

    X_train_full = to_sequences(normalize_features(train_df, train_mean, train_std))
    y_train_full = train_df["injury"].to_numpy(dtype=int)
    aid_train = train_df["Athlete ID"].to_numpy()

    X_test = to_sequences(normalize_features(test_df, test_mean, test_std))
    y_test = test_df["injury"].to_numpy(dtype=int)

    exp_aucs: list[float] = []
    exp_aps: list[float] = []

    for exp in range(cfg.n_exp):
        rng = np.random.default_rng(cfg.seed + exp)
        tr_idx = balanced_indices(
            y_train_full,
            aid_train,
            samples_per_class=cfg.samples_per_class,
            rng=rng,
        )
        model = DayTransformer(
            d_model=cfg.d_model,
            n_heads=cfg.n_heads,
            n_layers=cfg.n_layers,
            dropout=cfg.dropout,
        )
        model = _train_one(
            model,
            X_train_full[tr_idx],
            y_train_full[tr_idx],
            epochs=cfg.epochs,
            batch_size=cfg.batch_size,
            lr=cfg.lr,
            weight_decay=cfg.weight_decay,
            device=device,
            seed=cfg.seed + exp,
        )
        probs = _predict_proba(model, X_test, device)
        exp_aucs.append(float(roc_auc_score(y_test, probs)))
        exp_aps.append(float(average_precision_score(y_test, probs)))

    return {
        "model": "day_transformer",
        "config": asdict(cfg),
        "device": str(device),
        "n_train_rows": int(len(train_df)),
        "n_test_rows": int(len(test_df)),
        "n_train_athletes": int(len(train_ids)),
        "n_test_athletes": int(len(test_ids)),
        "test_injury_rate": float(y_test.mean()),
        "test_athletes": [int(x) for x in test_ids],
        "exp_roc_auc": exp_aucs,
        "exp_pr_auc": exp_aps,
        "mean_roc_auc": float(np.mean(exp_aucs)),
        "std_roc_auc": float(np.std(exp_aucs)),
        "mean_pr_auc": float(np.mean(exp_aps)),
        "paper_reported_day_auc": 0.724,
    }
