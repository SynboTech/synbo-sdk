#!/usr/bin/env python3
"""Regenerate src/walletLogoData.ts from assets/synbo-mark-128.png."""

from __future__ import annotations

import base64
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PNG = ROOT / "assets" / "synbo-mark-128.png"
OUT = ROOT / "src" / "walletLogoData.ts"


def main() -> None:
    raw = PNG.read_bytes()
    b64 = base64.b64encode(raw).decode("ascii")
    OUT.write_text(
        "/** Auto-generated from assets/synbo-mark-128.png — do not edit by hand. */\n"
        "export const SYNBO_WALLET_LOGO_DATA_URI =\n"
        f"  'data:image/png;base64,{b64}';\n",
        encoding="utf-8",
    )
    print(f"wrote {OUT} ({len(b64)} b64 chars)")


if __name__ == "__main__":
    main()
