# Overnight report: 15–16 December 2026

## Direction change applied
The customer is now **garment and uniform factories and suppliers (B2B)**, not individual tailors. All the documents were rewritten for that framing:

| File | What it is |
|---|---|
| `index.html` | Sales and business case page for the senior team (open it in a browser) |
| `PROBLEM_STATEMENT.md` | v0.4, factory and uniform-supplier framing |
| `BUSINESS_CASE.md` | Market research: who buys, competitors and prices, PKR pricing, pilot, objections |
| `RESEARCH_REPORT.md` | Technical accuracy research (unchanged) |

**Main market finding:** the first buyers are the **uniform suppliers who win police and government tenders**. The tender makes them measure staff and pay for every remake. Punjab Police alone plans 253,000 uniforms for about Rs2bn. No local competitor was found; foreign apps charge Rs465–1,400 per scan in USD.

## What was built and tested

**1. Server, in `poc/`.** 14 tests pass when a test photo is supplied; 12 run without one.
- **Measuring:** MoveNet finds the joints and DeepLabV3 the body outline. Both are Apache-2.0 and run on the laptop CPU, about 0.8 s per photo. A colour-based refinement then cleans up the outline.
  - The result is 15 measurements with confidence flags. Neck and armhole are always marked "tape by hand".
- **Factory station** at `http://localhost:8000/station`:
  - orders and roster CSV import;
  - consent per person, required by the server;
  - measuring person by person;
  - size from the factory's chart, a "special" (made-to-measure) flag, and override after try-on;
  - counts by size and by department, with a 3% spare;
  - printable tailor cards;
  - a CSV for production or CAD, with nearest size and the difference in cm.
- **Single measurement page** at `http://localhost:8000`, with an overlay showing which lines were measured.

**2. Android app (React Native), `DressMeasure-poc.apk`, 20 MB.**
- Guided camera with a check that the phone is level.
- Order mode: pick an order, then a person, then measure, with a consent switch.
- Shows results and the allocated size.
- **Not yet tested on a real phone.**

## Problems hit and how they were solved
| Problem | Resolution |
|---|---|
| MediaPipe 1.4 pulls in TensorFlow, which would not download at about 33 KB/s | Switched to MoveNet + DeepLabV3 on LiteRT; packages came from the local cache |
| DeepLabV3's body outline was too blobby to measure | Added a colour refinement step seeded from the skeleton; the outline is now tight |
| Chest and waist lines landed in the wrong rows where the arms touch the torso | Added an arm-thickness correction and skip rows where the arm is joined; checked visually on 2 photos |
| A MoveNet download link returned 403 | Used the TF Hub mirror |
| A Gradle 9 build failure from `react-native-sensors` (jcenter) | Added the same compatibility fix your Attendance app uses |
| An unknown size chart caused a server error (500) | Now returns a clear 422 error |

## Marked but not done
- **No real side-view photo was available**, so girths (chest, waist, hip) are untested on real side photos.
  - The only real test photos were an openly licensed (CC0) anatomical front view, used for internal smoke tests only and not saved in the project.
  - First thing to do: take a front and a side photo of 2–3 colleagues in fitted clothes, and tape-measure them.
- **Everything is uncalibrated.** The shoulder and sleeve correction factors come from only 2 photos.
- Not built yet: offline camp mode, an Urdu interface, the "size chart from your workforce" study, user login, and estimators B and C from the research plan.
- Pricing, throughput (40–80 people per hour) and remake rates are **assumptions** for the ~10 supplier interviews to check.

## How to try it
```bash
cd ~/360-Office/dress-computervision/poc
.venv/bin/uvicorn api:app --host 0.0.0.0 --port 8000     # already running if the laptop is still on
# laptop:  http://localhost:8000/station   (a demo order "Demo Textiles" with 1 person is there)
# phone on the same Wi-Fi:  http://192.168.2.106:8000/station, or install DressMeasure-poc.apk
#   and set the server address to http://192.168.2.106:8000
```

**Housekeeping:**
- The server has no login, so stop it on shared networks.
- Sleep is blocked for 24 h by `systemd-inhibit`. End it early with `pkill -f "dress-computervision POC build"`.

## Update 16 Dec, 00:15: the APK now runs everything on the phone (no server)
- `DressMeasure-poc.apk` (45 MB, arm64) works with no server, laptop or internet.
  - The two models run on the phone through TFLite.
  - The whole Python pipeline was ported to TypeScript: measuring, sizing, orders, roster CSV, cut plan, tailor cards and CSV export.
  - The APK has no internet permission at all.
  - Photos are deleted when you leave the result screen.
- **Tested:** 30 app tests and 14 Python tests pass.
  - On real photos, the TypeScript port matches the Python reference to within 0.5 cm.
  - The full phone path (JPEG decode → models → measurements) matches to within 1.5 cm.
- **Not tested on a phone:** the Android emulator crashes on this laptop (QEMU 37.2 segfaults at boot). With a phone plugged in by USB:
  `app/scripts/device_selftest.sh front.jpg side.jpg 175 male 70`
- **Speed:** about 7 s per person on the laptop in Node; expect roughly 10–20 s on a phone. This is unmeasured on a phone.
