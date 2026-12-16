"""Score the pipeline against tailor tape measurements.

data/subjects.csv columns: id, sex, height_cm, weight_kg, front, side, then one column per
measurement name (chest, waist, ... as in dressmeasure/config.py SPEC), in cm, blank if not taken.
Photo paths are relative to the CSV.

    python scripts/evaluate.py data/subjects.csv            # calibrated
    python scripts/evaluate.py data/subjects.csv --raw      # before calibration (input to fit_calibration.py)
Writes <csv dir>/predictions[_raw].csv and prints per-measurement MAE, P90 and pass rates.
"""
import argparse
import csv
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from dressmeasure import config as C  # noqa: E402
from dressmeasure import pipeline  # noqa: E402

# per-subject tolerance by tier (PROBLEM_STATEMENT.md v0.3, section 11)
TOL = {"tight": 2.0, "length": 3.0, "girth": 4.0}
GIRTHS = {"chest", "waist", "hip", "neck", "armhole", "bicep", "wrist", "thigh", "ankle"}


def tol(name):
    tier = C.SPEC[name][0]
    return TOL["tight"] if tier == "tight" else TOL["girth" if name in GIRTHS else "length"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("csv")
    ap.add_argument("--raw", action="store_true", help="ignore calibration.json")
    a = ap.parse_args()
    if a.raw:
        pipeline._calibration = lambda: {}
    src = Path(a.csv)
    rows = list(csv.DictReader(src.open()))
    preds = []
    for r in rows:
        try:
            res = pipeline.measure_photos((src.parent / r["front"]).read_bytes(), (src.parent / r["side"]).read_bytes(),
                                          float(r["height_cm"]), r["sex"], float(r["weight_kg"]) if r.get("weight_kg") else None)
            p = {k: v["cm"] for k, v in res["measurements"].items() if k in C.SPEC}
        except Exception as e:  # keep going; report the failure
            print(f"{r['id']}: FAILED {e}")
            p = {}
        preds.append({"id": r["id"], "sex": r["sex"], **p})
    out = src.parent / ("predictions_raw.csv" if a.raw else "predictions.csv")
    with out.open("w", newline="") as f:
        w = csv.DictWriter(f, ["id", "sex", *C.SPEC])
        w.writeheader()
        w.writerows(preds)

    print(f"\n{'measurement':16}{'n':>4}{'MAE':>7}{'P90':>7}{'target':>8}{'within':>9}")
    passes = {r["id"]: True for r in rows}
    for k in C.SPEC:
        errs, ids = [], []
        for r, p in zip(rows, preds):
            if r.get(k) and k in p:
                errs.append(p[k] - float(r[k]))
                ids.append(r["id"])
        if not errs:
            continue
        e = np.abs(errs)
        ok = e <= tol(k)
        for i, good in zip(ids, ok):
            passes[i] &= bool(good)
        print(f"{k:16}{len(e):4d}{e.mean():7.2f}{np.percentile(e, 90):7.2f}{C.SPEC[k][1]:8.1f}{ok.mean():8.0%} (±{tol(k):g})"
              f"  bias {np.mean(errs):+.2f}")
    print(f"\njoint pass (all measured within tolerance): {np.mean(list(passes.values())):.0%} of {len(passes)} people")
    print("wrote", out)


if __name__ == "__main__":
    main()
