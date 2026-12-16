"""Allocate a standard size from body measurements, using the factory's own size chart.

A size chart is JSON (see size_charts/): for each size, BODY measurement ranges [min, max] in cm
for the keys that matter (chest, waist, hip, ...) plus a `primary` key. Allocation picks the size
with the smallest weighted distance outside the ranges; anyone too far outside every size is
marked for made-to-measure ("special"). This is the usual way uniform programs size people.
"""
import json
from pathlib import Path

CHARTS = Path(__file__).resolve().parent / "size_charts"


def list_charts():
    return sorted(p.stem for p in CHARTS.glob("*.json"))


def load_chart(name):
    path = CHARTS / f"{name}.json"
    if not path.exists() or path.parent != CHARTS:
        raise ValueError(f"unknown size chart: {name}")
    return json.loads(path.read_text())


def _outside(v, lo, hi):
    return lo - v if v < lo else v - hi if v > hi else 0.0


def allocate(body: dict, chart: dict):
    """body: measurement name -> cm. Returns {size, special, fit, per_key}."""
    weights = chart.get("weights", {})
    primary = chart["primary"]
    best = None
    for size in chart["sizes"]:
        per_key, score = {}, 0.0
        for key, (lo, hi) in size["body"].items():
            if key not in body:
                continue
            d = _outside(body[key], lo, hi)
            per_key[key] = 0.0 if d == 0 else round(d if body[key] > hi else -d, 1)  # + above the range, - below
            score += weights.get(key, 1.0) * d
        if best is None or score < best[0]:
            best = (score, size["name"], per_key)
    score, name, per_key = best
    tol = chart.get("special_if_outside_cm", 4.0)
    special = any(abs(v) > tol for v in per_key.values())
    fit = []
    for key, d in per_key.items():
        if d > 0:
            fit.append(f"{key} {d} cm above size {name}")
        elif d < 0:
            fit.append(f"{key} {-d} cm below size {name}")
    return {"size": "special" if special else name, "nearest": name, "special": special,
            "primary": primary, "fit_notes": fit, "diff_cm": per_key, "chart": chart["name"]}
