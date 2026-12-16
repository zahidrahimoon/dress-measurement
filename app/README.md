# DressMeasure app (React Native, fully on the phone)

Install `../DressMeasure-poc.apk` on an Android phone (arm64, Android 7+). No server, no internet permission:
the two TFLite models, measuring, sizing, orders and exports all run on the phone.

## What it does
- **Orders:** an order is a uniform kit of one or more garment items, each with its own size chart (example charts
  include a jacket chart with chest + length, e.g. 40R). Import a roster CSV (`code,name,dept,sex,height_cm,weight_kg`) or add people.
- **Predict, try on, learn:** scan the badge (or next pending), enter height and weight measured at the station, and the app
  predicts a size per garment item from ANSUR II height/weight regressions, with the next most likely size. The person tries
  the sample; the operator taps Fits, a size down/up, or make to measure. Outcomes are stored and correct later predictions
  (shrunk mean offset per chart, sex and method; `src/measure/predict.ts`). Hit rate (predicted size kept first time) shows per item.
- **Photo check (optional, off by default, for women only with a female operator):** auto-capture camera with live pose
  check and retake rules; the photo measurement replaces height/weight as the prediction input. Not yet shown to beat height/weight.
- **Factory files:** cut plan per item and size with a chosen spare and department split, exceptions list (made to measure,
  sizes not confirmed by try-on, tape checks), a per-person size list, and the learning data (every try-on); share or save to Downloads/DressMeasure. Tailor cards are optional.
- **Privacy:** photos are deleted as soon as you leave the result screen. Only numbers are stored, on the phone.

## Code
| Path | What |
|---|---|
| `src/measure/image.ts`, `morph.ts` | Pillow-compatible resize; scipy-compatible morphology |
| `src/measure/perception.ts` | Two-pass detection, MoveNet + DeepLabV3 outputs, skeleton-seeded colour refinement |
| `src/measure/geometry.ts`, `pipeline.ts` | Measurements, ANSUR priors, flags, ease, size allocation (line-by-line port of `poc/dressmeasure`) |
| `src/measure/store.ts` | Orders with garment items, roster, cut plan, exceptions, size list, tailor cards (AsyncStorage) |
| `src/measure/photo.ts`, `device.ts` | JPEG decode and EXIF; native shrink (image-resizer); TFLite via react-native-fast-tflite |
| `android/app/src/main/assets/models/*.tflite` | MoveNet Thunder, DeepLabV3 (Apache-2.0) |

## Tests
```bash
npx tsc --noEmit && npx jest                    # 20 tests: geometry, morphology, sizing, store, app render
# parity with the Python reference + end to end on real photos (models run through poc/scripts/run_model.py):
python ../poc/scripts/dump_parity.py front.jpg side.jpg /tmp/parity --height 175 --sex male --weight 65
PARITY_DIR=/tmp/parity E2E_FRONT=front.jpg E2E_SIDE=side.jpg npx jest   # 30 tests
```
On a real phone (USB debugging): `scripts/device_selftest.sh front.jpg side.jpg 175 male 70`.

## Build
```bash
cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```
The APK is signed with the template's debug key: fine for sideloading, not for the Play Store.
