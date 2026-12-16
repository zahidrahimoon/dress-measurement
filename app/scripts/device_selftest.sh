#!/usr/bin/env bash
# On-device check for the APK, no server involved.
# Plug in an Android phone with USB debugging on, then:
#   app/scripts/device_selftest.sh front.jpg side.jpg 175 male 70
# Installs DressMeasure-poc.apk, copies the two photos into the app's own folder, runs the measurement
# on the phone through the self-test link, prints the result line from the phone's log, then deletes the photos.
set -euo pipefail
FRONT=${1:?front photo}; SIDE=${2:?side photo}; H=${3:-170}; SEX=${4:-male}; W=${5:-}
PKG=com.dresscv.measure
APK="$(cd "$(dirname "$0")/../.." && pwd)/DressMeasure-poc.apk"
DIR=/storage/emulated/0/Android/data/$PKG/files

adb get-state >/dev/null
adb install -r "$APK" >/dev/null
adb shell monkey -p $PKG -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
sleep 3 # first launch creates the app's folders
adb shell mkdir -p $DIR
adb push "$FRONT" $DIR/selftest_front.jpg >/dev/null
adb push "$SIDE" $DIR/selftest_side.jpg >/dev/null
adb logcat -c
adb shell am start -W -a android.intent.action.VIEW \
  -d "dressmeasure://selftest?front=$DIR/selftest_front.jpg\&side=$DIR/selftest_side.jpg\&h=$H\&sex=$SEX\&w=$W" $PKG >/dev/null
echo "measuring on the phone..."
for _ in $(seq 120); do
  LINE=$(adb logcat -d -s ReactNativeJS:V | grep -E "DRESSMEASURE_(RESULT|ERROR)" | tail -1 || true)
  [ -n "$LINE" ] && break
  sleep 1
done
adb shell rm -f $DIR/selftest_front.jpg $DIR/selftest_side.jpg
echo "${LINE:-no result within 120 s (check: adb logcat -s ReactNativeJS:V)}"
