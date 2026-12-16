"""Measure one person from the command line.

    python scripts/measure.py front.jpg side.jpg --height 172 --sex male [--weight 70] [--self-reported]
"""
import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from dressmeasure.pipeline import measure_photos  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("front")
ap.add_argument("side")
ap.add_argument("--height", type=float, required=True)
ap.add_argument("--sex", required=True, choices=["male", "female"])
ap.add_argument("--weight", type=float)
ap.add_argument("--self-reported", action="store_true")
ap.add_argument("--json", action="store_true")
ap.add_argument("--overlay", help="save a JPEG showing what was measured")
a = ap.parse_args()
r = measure_photos(Path(a.front).read_bytes(), Path(a.side).read_bytes(), a.height, a.sex, a.weight, not a.self_reported,
                   overlay=bool(a.overlay))
if a.overlay:
    import base64

    Path(a.overlay).write_bytes(base64.b64decode(r.pop("overlay").split(",", 1)[1]))
if a.json:
    print(json.dumps(r, indent=1))
    sys.exit()
for n in r["notes"]:
    print("!", n)
print(f"\n{'measurement':18}{'cm':>7}{'in':>7}  confidence")
for k, v in r["measurements"].items():
    print(f"{k:18}{v['cm']:7.1f}{v['in']:7.1f}  {v.get('confidence', '')}{'  CHECK' if v.get('check') else ''}")
