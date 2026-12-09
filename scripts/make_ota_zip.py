#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Package dist/ into dist/update.zip for instant 3-second OTA updates."""

import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
OUT_ZIP = DIST / "update.zip"


def main():
    if not (DIST / "index.html").is_file():
        raise SystemExit("dist/index.html not found; run npm run build first.")
    if OUT_ZIP.exists():
        OUT_ZIP.unlink()
    count = 0
    with zipfile.ZipFile(OUT_ZIP, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for p in sorted(DIST.rglob("*")):
            if p.is_file() and p != OUT_ZIP:
                rel = p.relative_to(DIST).as_posix()
                zf.write(p, arcname=rel)
                count += 1
    print(f"Created {OUT_ZIP} ({count} files, {OUT_ZIP.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
