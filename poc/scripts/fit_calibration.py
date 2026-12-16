"""Fit the local calibration layer from raw predictions vs tape.

    python scripts/evaluate.py data/subjects.csv --raw
    python scripts/fit_calibration.py data/subjects.csv data/predictions_raw.csv
Per sex and measurement: with >= 30 people, fit tape = slope * pred + intercept;
with 5-29 people, a fixed offset only (slope 1). Writes dressmeasure/calibration.json.
Use separate people for calibration and for the held-out evaluation.
"""
import csv
import json
import sys
from pathlib import Path

import numpy as np

MIN_OFFSET, MIN_SLOPE = 5, 30


def main(tape_csv, pred_csv):
    tape = {r["id"]: r for r in csv.DictReader(open(tape_csv))}
    preds = list(csv.DictReader(open(pred_csv)))
    cal = {}
    for sex in ("male", "female"):
        rows = [p for p in preds if p["sex"].lower() == sex]
        for k in rows[0].keys() if rows else []:
            if k in ("id", "sex"):
                continue
            xy = [(float(p[k]), float(tape[p["id"]][k])) for p in rows if p.get(k) and tape.get(p["id"], {}).get(k)]
            if len(xy) < MIN_OFFSET:
                continue
            x, y = np.array(xy).T
            if len(xy) >= MIN_SLOPE:
                slope, icpt = np.polyfit(x, y, 1)
            else:
                slope, icpt = 1.0, float(np.mean(y - x))
            cal.setdefault(sex, {})[k] = [round(float(slope), 4), round(float(icpt), 3)]
            print(f"{sex:7}{k:16}n={len(xy):3d} slope={slope:.3f} offset={icpt:+.2f}")
    dst = Path(__file__).resolve().parents[1] / "dressmeasure" / "calibration.json"
    dst.write_text(json.dumps(cal, indent=1))
    print("wrote", dst)


if __name__ == "__main__":
    main(*sys.argv[1:3])
