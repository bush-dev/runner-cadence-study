#!/usr/bin/env python3
"""Download Lövdal day/week CSVs from DataverseNL (CC0-1.0)."""

from __future__ import annotations

import zipfile
from pathlib import Path
from urllib.request import Request, urlopen

DOI = "doi:10.34894/UWU9PV"
API = f"https://dataverse.nl/api/access/dataset/:persistentId/?persistentId={DOI}"


def main() -> None:
    root = Path(__file__).resolve().parents[1]
    out = root / "data" / "raw" / "lovdal"
    out.mkdir(parents=True, exist_ok=True)
    zip_path = out / "dataset.zip"
    day = out / "day_approach_maskedID_timeseries.csv"
    if day.exists():
        print(f"Already present: {day}")
        return
    print(f"Downloading {DOI} …")
    req = Request(API, headers={"User-Agent": "cadence-study/0.1"})
    with urlopen(req, timeout=120) as resp, zip_path.open("wb") as f:
        f.write(resp.read())
    with zipfile.ZipFile(zip_path) as zf:
        zf.extractall(out)
    print(f"Extracted to {out}")


if __name__ == "__main__":
    main()
