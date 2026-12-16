"""Fit height/weight priors and body-level fractions from ANSUR II.

Writes dressmeasure/priors.json. Run once (or after refitting on local data):
    python scripts/fit_priors.py ../analysis/ansur_data
ANSUR lengths are in mm, weightkg is in 0.1 kg.
"""
import csv
import json
import sys
from pathlib import Path

import numpy as np

# output name -> ANSUR column
TARGETS = {
    "neck": "neckcircumferencebase",
    "wrist": "wristcircumference",
    "bicep": "bicepscircumferenceflexed",  # ANSUR only has flexed; calibrate locally
    "thigh": "thighcircumference",
    "ankle": "anklecircumference",
    "chest": "chestcircumference",
    "waist": "waistcircumference",
    "hip": "buttockcircumference",
    "shoulder": "biacromialbreadth",
    "sleeve": "sleeveoutseam",
    "inseam": "crotchheight",
}
# body levels as a fraction of the shoulder->hip-joint span. ANSUR has no acromion height, so the
# shoulder joint (where pose models put the shoulder point) is taken as the cervicale/axilla midpoint;
# 1 = trochanterion (about the hip joint).
LEVELS = {"chest": "chestheight", "waist": "waistheightomphalion", "hip": "buttockheight"}


def load(path):
    with open(path, encoding="latin-1") as f:
        rows = [{k.strip().lstrip("﻿").lower(): v for k, v in r.items()} for r in csv.DictReader(f)]
    cols = {k for k in rows[0]}
    need = set(TARGETS.values()) | set(LEVELS.values()) | {"stature", "weightkg", "cervicaleheight", "axillaheight", "trochanterionheight"}
    return {c: np.array([float(r[c]) for r in rows]) for c in need & cols}


def fit(X, y):
    coef, *_ = np.linalg.lstsq(X, y, rcond=None)
    rmse = float(np.sqrt(np.mean((X @ coef - y) ** 2)))
    return [round(float(c), 5) for c in coef], round(rmse, 3)


def main(folder):
    out = {"source": "ANSUR II (US Army 2012), refit on local data before production", "sex": {}}
    for sex, fn in (("male", "ANSUR_II_MALE.csv"), ("female", "ANSUR_II_FEMALE.csv")):
        d = load(Path(folder) / fn)
        h = d["stature"] / 10  # cm
        w = d["weightkg"] / 10  # kg
        one = np.ones_like(h)
        s = {"n": int(len(h)), "hw": {}, "h": {}, "levels": {}}
        for name, col in TARGETS.items():
            y = d[col] / 10
            s["hw"][name] = dict(zip(("coef", "rmse"), fit(np.c_[one, h, w], y)))  # y = a + b*h + c*w
            s["h"][name] = dict(zip(("coef", "rmse"), fit(np.c_[one, h], y)))
        shoulder = (d["cervicaleheight"] + d["axillaheight"]) / 2
        span = shoulder - d["trochanterionheight"]
        for name, col in LEVELS.items():
            s["levels"][name] = round(float(np.mean((shoulder - d[col]) / span)), 4)
        out["sex"][sex] = s
    dst = Path(__file__).resolve().parents[1] / "dressmeasure" / "priors.json"
    dst.write_text(json.dumps(out, indent=1))
    for sex, s in out["sex"].items():
        print(sex, s["n"], "levels", s["levels"])
        print("  rmse(h+w):", {k: v["rmse"] for k, v in s["hw"].items()})
    print("wrote", dst)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "../analysis/ansur_data")
