"""Dump intermediate results of the Python pipeline so the on-device TypeScript port can be checked
against them (app/__tests__/parity.test.ts).

    python scripts/dump_parity.py front.jpg side.jpg OUT_DIR --height 175 --sex male --weight 65

Writes raw little-endian arrays (*.bin) and a manifest (parity.json) with shapes and expected values.
Keep OUT_DIR outside the repository if the photos are not yours to share.
"""
import argparse
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from dressmeasure import geometry as G  # noqa: E402
from dressmeasure import perception as P  # noqa: E402
from dressmeasure import pipeline  # noqa: E402
from PIL import Image  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("front")
ap.add_argument("side")
ap.add_argument("out")
ap.add_argument("--height", type=float, required=True)
ap.add_argument("--sex", required=True)
ap.add_argument("--weight", type=float)
a = ap.parse_args()
out = Path(a.out)
out.mkdir(parents=True, exist_ok=True)
man = {"height": a.height, "sex": a.sex, "weight": a.weight, "arrays": {}}


def save(name, arr):
    arr = np.ascontiguousarray(arr)
    (out / f"{name}.bin").write_bytes(arr.tobytes())
    man["arrays"][name] = {"shape": list(arr.shape), "dtype": str(arr.dtype)}


views = {}
for tag, path in (("front", a.front), ("side", a.side)):
    rgb = P.load_image(Path(path).read_bytes())
    save(f"{tag}_rgb", rgb)
    # replay detect() step by step, keeping the intermediates
    h, w = rgb.shape[:2]
    crop1, x1, y1 = P._square(rgb, w / 2, h / 2, max(h, w))
    kp1, sc1 = P._movenet(crop1)
    good = sc1 > 0.2
    kp1 = kp1 + (x1, y1)
    lo, hi = kp1[good].min(0), kp1[good].max(0)
    body_h = hi[1] - lo[1]
    top, bottom = lo[1] - 0.18 * body_h, hi[1] + 0.06 * body_h
    side = max(bottom - top, hi[0] - lo[0]) * 1.12
    crop, x0, y0 = P._square(rgb, (lo[0] + hi[0]) / 2, (top + bottom) / 2, side)
    save(f"{tag}_crop", crop)
    save(f"{tag}_crop256", np.asarray(Image.fromarray(crop).resize((256, 256), Image.BILINEAR)))
    save(f"{tag}_crop257", np.asarray(Image.fromarray(crop).resize((257, 257), Image.BILINEAR)))
    kp2, sc2 = P._movenet(crop)
    save(f"{tag}_kp_crop", kp2.astype(np.float32))
    save(f"{tag}_sc_crop", sc2.astype(np.float32))
    save(f"{tag}_prob257", P._deeplab_prob(crop))
    coarse = P._deeplab(crop)
    save(f"{tag}_coarse", coarse.astype(np.uint8))
    refined = P._refine(crop, coarse, kp2, sc2)
    save(f"{tag}_refined", refined.astype(np.uint8))
    mask, kp33, vis, n = P.detect(rgb)
    save(f"{tag}_mask", mask.astype(np.uint8))
    save(f"{tag}_kp33", kp33.astype(np.float32))
    save(f"{tag}_vis", vis.astype(np.float32))
    man[f"{tag}_crop_origin"] = [int(x0), int(y0)]
    man[f"{tag}_people"] = n
    views[tag] = (mask, kp33, vis, n)

fm, fk, fv, fn = views["front"]
sm, sk, sv, sn = views["side"]
pipeline._calibration = lambda: {}
res = pipeline.measure_views(G.View(fm, fk), G.View(sm, sk), a.height, a.sex, a.weight, True)
man["expected"] = {"image_raw": res["image_raw"], "body_cm": res["body_cm"], "notes": res["notes"],
                   "check_views": pipeline.check_views(fk, sk, fv, sv, fn, sn)}
(out / "parity.json").write_text(json.dumps(man, indent=1))
print("wrote", out, "arrays:", len(man["arrays"]))
