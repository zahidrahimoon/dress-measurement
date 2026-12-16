# dress-computervision: proof of concept

Front + side phone photo + height (+ sex, optional weight) → the 15 tailoring body measurements from
`../PROBLEM_STATEMENT.md`, with confidence flags, a **size from the factory's size chart**, and shalwar
kameez cutting numbers (ease and style tables).

Built for **garment factories and uniform makers**: a measuring station (`/station`) runs a whole order —
import the client's employee roster, measure person by person, get the size breakdown for production,
override sizes after try-on, and export one CSV per order for production / CAD made-to-measure import.

**Status: uncalibrated.** Every factor marked `UNCALIBRATED` in `dressmeasure/config.py` is a starting guess.
Numbers become trustworthy only after `scripts/fit_calibration.py` is run on tape-measured local people.

## What it does

| Step | File | How |
|---|---|---|
| Person mask + joints | `dressmeasure/perception.py` | MoveNet Thunder (pose) + DeepLabV3 (person) on LiteRT, both Apache-2.0, CPU; mask refined with a GrabCut-style colour model seeded from the skeleton; EXIF rotation applied. ~0.8 s per photo |
| Image measurements | `dressmeasure/geometry.py` | Scale = height ÷ mask height. Chest/waist/hip levels from ANSUR body proportions; front width (arms clipped) × side depth → ellipse × factor. Waist = narrowest row, hip = widest. Sleeve = shoulder→elbow→wrist. Inseam = leg gap → floor. Kameez lengths from shoulder line. |
| Body-size priors | `dressmeasure/priors.json` (from `scripts/fit_priors.py`) | Linear fits on ANSUR II (6,068 US soldiers) from height + weight, per sex |
| Fusion + flags | `dressmeasure/pipeline.py` | Photo and prior blended by assumed error; neck, wrist, bicep and ankle from prior only; armhole = placeholder rule; neck and armhole always flagged; pose and view checks |
| Calibration | `dressmeasure/calibration.json` (from `scripts/fit_calibration.py`) | Per sex, per measurement: offset (5–29 people) or slope + offset (30+) |
| Ease and style | `dressmeasure/ease.py` | Editable ease table (slim / regular / fitted / loose), paincha styles, hem choice |
| Size allocation | `dressmeasure/sizing.py`, `dressmeasure/size_charts/*.json` | Nearest size by weighted distance outside each size's body ranges; too far from every size → "special" (made-to-measure). Charts are EXAMPLES: load the factory's own |
| Orders + roster | `dressmeasure/store.py` (SQLite `data/dressmeasure.db`) | Orders, roster CSV import, saved measurements and sizes (numbers only, never photos), size override, summary, CSV export |
| What was measured | `dressmeasure/overlay.py` | Front photo with outline, joints and the measured rows in cm (returned, never stored) |
| API + pages | `api.py`, `web/index.html`, `web/station.html` | `POST /measure`, `/api/orders…`, `/api/people/{id}/measure`; photos stay in memory |

Not in this proof of concept (from the research plan): estimator B (direct regressor trained on synthetic bodies),
estimator C (SAM 3D Body mesh for neck/armhole), clothing-aware segmentation, EXIF focal length, user accounts.
The React Native capture app is in `../app` (APK: `../app/android/app/build/outputs/apk/release/app-release.apk`).

## Run

```bash
cd poc
uv venv -p 3.12 .venv && uv pip install -p .venv -r requirements.txt
.venv/bin/python scripts/fit_priors.py ../analysis/ansur_data   # writes priors.json (already there)
.venv/bin/pytest -q                                              # 14 tests (2 need DRESS_TEST_FRONT=<photo>)
.venv/bin/uvicorn api:app --host 0.0.0.0 --port 8000
```

- Station (factories): http://localhost:8000/station — create an order, import `data/roster_template.csv`, click a person, measure.
- Single try-out: http://localhost:8000
- From a phone on the same Wi-Fi: `http://<laptop-ip>:8000/station` (photo fields open the camera), or the APK.
The two models (~15 MB) are in `dressmeasure/models/` and download automatically if missing.

Command line, one person:

```bash
.venv/bin/python scripts/measure.py front.jpg side.jpg --height 172 --sex male --weight 70
```

## Photo rules

Fitted clothing, A-pose (arms 30–45° out), feet slightly apart, whole body in frame, phone upright at waist
height 2–3 m away, plain background. Side photo: turn 90°.

## Collect data and calibrate

1. Put photos in `data/photos/` and fill `data/subjects.csv` (template: `data/subjects_template.csv`):
   `id, sex, height_cm, weight_kg, front, side` + tape values in cm (two tailors, averaged).
2. Split people into a calibration set and a held-out test set.
3. `python scripts/evaluate.py data/calib.csv --raw` → `python scripts/fit_calibration.py data/calib.csv data/predictions_raw.csv`
4. `python scripts/evaluate.py data/test.csv` → MAE, P90, pass rate per measurement and joint pass rate.
