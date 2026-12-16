# DressMeasure app (React Native, fully on the phone)

Install `../DressMeasure-poc.apk` on an Android phone (arm64, Android 7+). No server, no internet permission:
the two TFLite models, measuring, sizing, orders and exports all run on the phone.

## What it does
- **Orders:** create an order with a size chart, import a roster CSV (`code,name,dept,sex,height_cm,weight_kg`) or add people.
- **Measure:** record consent, then take a front and a side photo with the guided camera (level check), or pick two photos from files.
  Measuring happens on the phone. The result is 15 body measurements with flags, a size from the chart (override after try-on),
  cutting numbers, and an overlay of what was measured.
- **Progress:** counts by size and department with a 3% spare; share or save the CSV and the tailor cards (Downloads/DressMeasure).
- **Privacy:** photos are deleted as soon as you leave the result screen. Only numbers are stored, on the phone.

## Code
| Path | What |
|---|---|
| `src/measure/image.ts`, `morph.ts` | Pillow-compatible resize; scipy-compatible morphology |
| `src/measure/perception.ts` | Two-pass detection, MoveNet + DeepLabV3 outputs, skeleton-seeded colour refinement |
| `src/measure/geometry.ts`, `pipeline.ts` | Measurements, ANSUR priors, flags, ease, size allocation (line-by-line port of `poc/dressmeasure`) |
| `src/measure/store.ts` | Orders, roster, summary, CSV, tailor cards (AsyncStorage) |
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
