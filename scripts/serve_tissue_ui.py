#!/usr/bin/env python3
"""Serve the TissueLoad static UI (defaults to http://127.0.0.1:8765)."""

from __future__ import annotations

import argparse
import functools
import http.server
import socketserver
from pathlib import Path


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--host", default="127.0.0.1")
    p.add_argument("--port", type=int, default=8765)
    args = p.parse_args()

    root = Path(__file__).resolve().parents[1] / "web" / "tissue-load"
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(root))
    with socketserver.TCPServer((args.host, args.port), handler) as httpd:
        print(f"TissueLoad UI → http://{args.host}:{args.port}/")
        print(f"Serving {root}")
        httpd.serve_forever()


if __name__ == "__main__":
    main()
