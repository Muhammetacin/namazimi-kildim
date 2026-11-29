#!/usr/bin/env bash
set -euo pipefail
app_id=com.namazimikildim.app
adb install -r android/app/build/outputs/apk/release/app-release.apk
adb shell am start -W -n "$app_id/.MainActivity"
sleep 10
adb shell pidof "$app_id"
adb shell uiautomator dump /sdcard/foundation.xml
adb pull /sdcard/foundation.xml /tmp/foundation.xml
# The Saat screen: today's counter and the active-prayer indicator.
adb exec-out screencap -p > /tmp/home-android.png
grep -F 'Bugün' /tmp/foundation.xml
grep -E 'Namazı|vaktine kadar' /tmp/foundation.xml
if grep -F 'Kayıtlar açılamadı' /tmp/foundation.xml; then
  echo "Local storage failed to open on Android" >&2
  exit 1
fi
# google_apis emulator images allow adb root, which a release build needs to
# read its private files. Require root so the check cannot be silently skipped.
adb root
adb wait-for-device
[[ "$(adb shell id -u | tr -d '\r')" == "0" ]]
db_dir=/tmp/android-sqlite
mkdir -p "$db_dir"
for file in namazimi-kildim.db namazimi-kildim.db-wal namazimi-kildim.db-shm; do
  if adb shell test -f "/data/data/$app_id/files/SQLite/$file"; then
    adb pull "/data/data/$app_id/files/SQLite/$file" "$db_dir/$file"
  fi
done
python3 scripts/check-sqlite-schema.py "$db_dir"
# Vakitler screen via deep link (screenshot evidence for NK-034).
adb shell am start -W -a android.intent.action.VIEW -d "namazimikildim://vakitler" "$app_id"
sleep 3
adb shell uiautomator dump /sdcard/times.xml
adb pull /sdcard/times.xml /tmp/times.xml
grep -F 'Namaz Vakitleri' /tmp/times.xml
adb exec-out screencap -p > /tmp/times-android.png
# Takip screen and a day detail (NK-038–NK-041): nested route under the tab.
adb shell am start -W -a android.intent.action.VIEW -d "namazimikildim://takip" "$app_id"
sleep 3
adb shell uiautomator dump /sdcard/track.xml
adb pull /sdcard/track.xml /tmp/track.xml
grep -F 'Namaz Takibi' /tmp/track.xml
grep -F 'beş vakit tamamlanan' /tmp/track.xml
adb exec-out screencap -p > /tmp/track-android.png
yesterday=$(TZ=Europe/Brussels date -d yesterday +%F)
adb shell am start -W -a android.intent.action.VIEW -d "namazimikildim://takip/$yesterday" "$app_id"
sleep 3
adb shell uiautomator dump /sdcard/detail.xml
adb pull /sdcard/detail.xml /tmp/detail.xml
grep -F 'Gün Detayı' /tmp/detail.xml
grep -F 'Namaz kılındı' /tmp/detail.xml || grep -F '0/5 namaz kılındı' /tmp/detail.xml
adb exec-out screencap -p > /tmp/detail-android.png
# Hidden diagnostics screen: Intl time zones, Adhan and the city dataset on Hermes.
adb shell am start -W -a android.intent.action.VIEW -d "namazimikildim://diagnose" "$app_id"
for attempt in $(seq 1 12); do
  sleep 5
  adb shell uiautomator dump /sdcard/diagnose.xml
  adb pull /sdcard/diagnose.xml /tmp/diagnose.xml
  if grep -qF 'ŞEHİR: TAMAM' /tmp/diagnose.xml || grep -qF 'HATA' /tmp/diagnose.xml; then break; fi
done
grep -F 'DIAGNOSE: TAMAM' /tmp/diagnose.xml
grep -F 'ŞEHİR: TAMAM' /tmp/diagnose.xml
bash scripts/print-png.sh /tmp/home-android.png /tmp/times-android.png /tmp/track-android.png /tmp/detail-android.png
