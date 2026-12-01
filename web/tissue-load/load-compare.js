/**
 * Personal-relative load display helpers.
 * Ridge surrogate can explode outside Van Hooren training envelope;
 * we tame ratios for UI and avoid absurd "% mocniej" copy.
 */

/** After normalize-to-easy, keep ratios in a believable band (~0.4×–2.5×). */
export const PERSONAL_REL_MIN = 0.4;
export const PERSONAL_REL_MAX = 2.5;

/** Switch from % to × wording above this |pct| (2.5× − 1 = +150%). */
export const PCT_COPY_CAP = 80;

export function clampPersonalRel(x) {
  const n = Number(x);
  if (!Number.isFinite(n)) return 1;
  return Math.max(PERSONAL_REL_MIN, Math.min(PERSONAL_REL_MAX, n));
}

export function pctDelta(a, b) {
  if (!b) return NaN;
  return (100 * (a - b)) / b;
}

/** Polish decimal comma for one-fraction multiples, e.g. 2.4 → "2,4". */
function fmtTimes(ratio) {
  return ratio.toFixed(1).replace(".", ",");
}

/**
 * Human label for a % delta vs a baseline (easy or prior run).
 * Modest: "+23%" / "-12%". Large: "ok. 2,4×" / "ok. 2,1× lżej".
 */
export function formatLoadDelta(pct) {
  const n = Number.isFinite(pct) ? pct : 0;
  const abs = Math.abs(n);
  if (abs <= PCT_COPY_CAP) {
    return `${n >= 0 ? "+" : ""}${n.toFixed(0)}%`;
  }
  const ratio = Math.max(1.01, 1 + abs / 100);
  if (n >= 0) return `ok. ${fmtTimes(ratio)}×`;
  return `ok. ${fmtTimes(ratio)}× lżej`;
}

/**
 * Verdict / snapshot sentence fragment for "vs easy".
 * Avoids "o około 648% mocniej".
 */
export function describeVsEasy(vsEasyPct) {
  const n = Number.isFinite(vsEasyPct) ? vsEasyPct : 0;
  const abs = Math.abs(n);
  if (abs <= PCT_COPY_CAP) {
    if (n > 8) return `o około ${abs.toFixed(0)}% mocniej niż spokojne tempo`;
    if (n < -5) return `lżejszy niż spokojne tempo (${formatLoadDelta(n)})`;
    return `blisko spokojnego tempa (${formatLoadDelta(n)})`;
  }
  if (n > 0) {
    return `wyraźnie mocniej niż spokojne tempo (${formatLoadDelta(n)})`;
  }
  return `wyraźnie lżej niż spokojne tempo (${formatLoadDelta(n)})`;
}

/**
 * Plain-language readout for the vs-easy meter.
 * Center = user's quiet run; left = lighter, right = heavier.
 */
export function meterReading(vsEasyPct) {
  const n = Number.isFinite(vsEasyPct) ? vsEasyPct : 0;
  const delta = formatLoadDelta(n);
  const abs = Math.abs(n);
  if (abs <= 5) {
    return {
      tone: "near",
      title: "Prawie jak spokojny bieg",
      detail: `${delta} względem Twojego spokojnego tempa`,
    };
  }
  if (n > 12) {
    return {
      tone: "heavy",
      title: "Wyraźnie ciężej niż spokojny bieg",
      detail: `${delta} względem spokojnego tempa`,
    };
  }
  if (n > 5) {
    return {
      tone: "watch",
      title: "Trochę ciężej niż spokojny bieg",
      detail: `${delta} względem spokojnego tempa`,
    };
  }
  return {
    tone: "light",
    title: "Lżej niż spokojny bieg",
    detail: `${delta} względem spokojnego tempa`,
  };
}

/** Map % vs easy onto a centered track (0% = mid). Clip to ~±30%. */
export function meterMarkerPercent(vsEasyPct) {
  const n = Number.isFinite(vsEasyPct) ? vsEasyPct : 0;
  const clipped = Math.max(-30, Math.min(30, n));
  return Math.max(8, Math.min(92, 50 + (clipped / 30) * 42));
}

/**
 * "Po zmianach … lżej" without absurd 90% when baseline was inflated.
 */
export function describeRelief(vsSuggestPct) {
  const n = Number.isFinite(vsSuggestPct) ? vsSuggestPct : 0;
  if (n >= -3) return null;
  const abs = Math.abs(n);
  if (abs <= PCT_COPY_CAP) {
    return `około ${abs.toFixed(0)}% lżej`;
  }
  return formatLoadDelta(n);
}

/**
 * Pull an exploding fitted relative toward the literature heuristic.
 * Used inside the OpenSim ridge path before personal normalization.
 */
export function tameFittedTowardHeuristic(fitted, heuristic, maxFactor = 2.2) {
  const f = Math.max(0.2, Number(fitted) || 0.2);
  const h = Math.max(0.35, Number(heuristic) || 1);
  if (f <= h * maxFactor && f >= h / maxFactor) return f;
  // Geometric mean softens log-space blow-ups without fully discarding the fit.
  return Math.sqrt(f * h);
}
