#!/usr/bin/env python3
"""Download OSF 7qbxc folder 09 (Time-normalized data) Excel trials."""

from __future__ import annotations

import argparse
import json
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

FOLDER_API = (
    "https://api.osf.io/v2/nodes/7qbxc/files/osfstorage/"
    "65302e7e2827450886b87038/?page[size]=100"
)


def list_files() -> list[dict]:
    url: str | None = FOLDER_API
    files: list[dict] = []
    while url:
        with urllib.request.urlopen(url, timeout=120) as resp:
            payload = json.load(resp)
        for item in payload["data"]:
            attrs = item["attributes"]
            if attrs.get("kind") != "file":
                continue
            name = str(attrs.get("name", ""))
            if not name.endswith("_TimeNorm.xlsx"):
                continue
            files.append(
                {
                    "name": name,
                    "size": attrs.get("size"),
                    "download": item["links"]["download"],
                }
            )
        url = payload.get("links", {}).get("next")
    return files


def _download_one(item: dict, out_dir: Path, *, min_bytes: int = 1_000_000) -> str:
    dest = out_dir / item["name"]
    if dest.exists() and dest.stat().st_size >= min_bytes:
        return f"skip {item['name']}"
    if dest.exists() and dest.stat().st_size < min_bytes:
        dest.unlink()
    tmp = dest.with_suffix(".partial")
    last_err: Exception | None = None
    for attempt in range(8):
        try:
            urllib.request.urlretrieve(item["download"], tmp)
            size = tmp.stat().st_size
            if size < min_bytes:
                tmp.unlink(missing_ok=True)
                raise RuntimeError(f"file too small ({size})")
            tmp.replace(dest)
            return f"ok {item['name']} ({dest.stat().st_size})"
        except Exception as exc:  # noqa: BLE001
            last_err = exc
            time.sleep(2**attempt)
    raise RuntimeError(f"failed {item['name']}: {last_err}")


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--workers", type=int, default=3)
    p.add_argument("--limit", type=int, default=0, help="0 = all files")
    args = p.parse_args()

    root = Path(__file__).resolve().parents[1]
    out_dir = root / "data" / "raw" / "vanhooren" / "timenorm"
    out_dir.mkdir(parents=True, exist_ok=True)

    files = list_files()
    if args.limit > 0:
        files = files[: args.limit]
    print(f"Downloading {len(files)} TimeNorm xlsx → {out_dir}")

    ok = skip = fail = 0
    with ThreadPoolExecutor(max_workers=max(1, args.workers)) as ex:
        futs = [ex.submit(_download_one, item, out_dir) for item in files]
        for i, fut in enumerate(as_completed(futs), 1):
            try:
                msg = fut.result()
            except Exception as exc:  # noqa: BLE001
                fail += 1
                print(f"FAIL {exc}")
                continue
            if msg.startswith("ok"):
                ok += 1
            else:
                skip += 1
            if i % 20 == 0 or i == len(files):
                print(f"progress {i}/{len(files)} ok={ok} skip={skip} fail={fail}")
    print(f"Done ok={ok} skip={skip} fail={fail}")


if __name__ == "__main__":
    main()
