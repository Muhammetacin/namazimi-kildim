#!/usr/bin/env bash
set -euo pipefail
app_id=com.namazimikildim.app
ui() { python3 scripts/adb-ui.py "$@"; }
shot() { adb exec-out screencap -p > "/tmp/$1-android.png"; }
# Screenshots are printed also when a check fails, to see what was on screen.
trap 'bash scripts/print-png.sh /tmp/*-android.png' EXIT
open_link() {
  adb shell am start -W -a android.intent.action.VIEW -d "namazimikildim://$1" "$app_id" > /dev/null
  sleep 3
}
adb install -r android/app/build/outputs/apk/release/app-release.apk
adb shell am start -W -n "$app_id/.MainActivity"
sleep 10
adb shell pidof "$app_id"

# --- Onboarding (NK-044–NK-047, NK-050): a fresh install starts here. ---
# The emulator language is English, so the welcome screen is English first;
# choosing Türkçe switches the app at once (NK-045).
ui wait 'Namazımı Kıldım!'
shot welcome-en
ui tap 'Türkçe'
ui wait 'Devam et →'
shot welcome
ui tap 'Devam et →'
ui wait 'Neredesin?'
# No preset cities: search and pick one (owner decision 2026-11-29).
ui tap 'Şehir veya ülke ara'
adb shell input text 'Gent'
sleep 2
shot location-search
# Close the keyboard: it covers the results, and a scroll gesture over it
# would be read as swipe typing.
adb shell input keyevent 4
sleep 2
ui tap 'Gent, Belçika*'
ui wait 'Gent, Belçika, Seçili konum'
shot location
ui tap 'Devam et →'
ui wait 'Vaktini hatırlatalım.'
shot notifications
ui tap 'Hazırım →'
# Android 13+ asks for POST_NOTIFICATIONS right after "Hazırım" (NK-052).
ui tap 'Allow'

# --- Saat screen: today's counter and the active-prayer indicator. ---
sleep 3
adb shell uiautomator dump /sdcard/foundation.xml
adb pull /sdcard/foundation.xml /tmp/foundation.xml
shot home
grep -F 'Bugün' /tmp/foundation.xml
grep -E 'Namazı|vaktine kadar' /tmp/foundation.xml
if grep -F 'Kayıtlar açılamadı' /tmp/foundation.xml; then
  echo "Local storage failed to open on Android" >&2
  exit 1
fi

# --- Reminders are handed to Android's AlarmManager (NK-053). ---
sleep 3
alarms=$(adb shell dumpsys alarm | grep -c "$app_id" || true)
echo "Pending alarms for the app: $alarms"
[[ "$alarms" -ge 1 ]]

# --- Cold start budget (NK-067): ≤ 2.5 s on the CI emulator, median of 3. ---
starts=()
for run in 1 2 3; do
  adb shell am force-stop "$app_id"
  sleep 1
  total=$(adb shell am start -W -n "$app_id/.MainActivity" | tr -d '\r' | awk -F': ' '/TotalTime/ {print $2}')
  starts+=("$total")
  sleep 3
done
median=$(printf '%s\n' "${starts[@]}" | sort -n | sed -n 2p)
echo "Cold start (ms): ${starts[*]}; median $median"
[[ "$median" -le 2500 ]]

# --- Onboarding is not shown again after a restart (NK-050). ---
adb shell am force-stop "$app_id"
adb shell am start -W -n "$app_id/.MainActivity" > /dev/null
sleep 6
ui wait 'Bugün'
if ui has 'Neredesin?' || ui has 'Dil seçimi'; then
  echo "Onboarding shown again after completion" >&2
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

# --- Vakitler screen (NK-034). ---
open_link vakitler
ui wait 'Namaz Vakitleri'
shot times

# --- Records through the real UI, for heatmap and detail screenshots. ---
# Each day in the past gets a different number of prayers (0–5).
label() { # label DAYS_AGO PRAYER → "Sabah, 28 Kasım 2026"
  python3 - "$1" "$2" <<'PY'
import datetime, sys, zoneinfo
months = ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"]
d = datetime.datetime.now(zoneinfo.ZoneInfo("Europe/Brussels")).date() - datetime.timedelta(days=int(sys.argv[1]))
print(f"{sys.argv[2]}, {d.day} {months[d.month-1]} {d.year}")
PY
}
day() { TZ=Europe/Brussels date -d "$1 days ago" +%F; }
seed() { # seed DAYS_AGO PRAYER...
  local ago=$1
  shift
  open_link "takip/$(day "$ago")"
  ui wait 'Gün Detayı'
  for prayer in "$@"; do ui tap "$(label "$ago" "$prayer")"; done
}
seed 1 Sabah Öğle İkindi Akşam Yatsı
seed 2 Sabah Öğle İkindi
seed 3 Akşam
seed 5 Sabah Öğle İkindi Akşam Yatsı
seed 6 Sabah Öğle İkindi Akşam
open_link "takip/$(day 1)"
ui wait '5/5 namaz kılındı'
shot detail

# --- Takip: month, week and year with data (NK-038–NK-040). ---
open_link takip
ui wait 'Namaz Takibi'
grep_track() { adb shell uiautomator dump /sdcard/track.xml > /dev/null; adb pull /sdcard/track.xml /tmp/track.xml > /dev/null; }
grep_track
grep -F 'beş vakit tamamlanan' /tmp/track.xml
grep -F 'Bu ay kılınan' /tmp/track.xml
shot track-month
ui tap 'Hafta'
shot track-week
ui tap 'Yıl'
sleep 2
shot track-year

# --- Ayarlar (NK-048, NK-052, NK-053): permission, exact alarms, version. ---
open_link ayarlar
ui wait 'Ayarlar'
shot settings
open_link ayarlar/bildirimler
ui wait 'Verildi'
shot settings-reminders
# Exact alarms: read by modules/exact-alarm. Set the access explicitly both
# ways, so the check does not depend on the emulator's default.
relaunch() {
  adb shell input keyevent KEYCODE_HOME
  sleep 1
  adb shell am start -W -n "$app_id/.MainActivity" > /dev/null
  sleep 3
  # Revoking the access stops the app; it restarts on Saat.
  open_link ayarlar/bildirimler
}
adb shell appops set "$app_id" SCHEDULE_EXACT_ALARM deny
relaunch
ui wait 'Tam zamanında hatırlatma, Kapalı: hatırlatmalar birkaç dakika gecikebilir. Açmak için dokun.'
shot settings-exact-off
adb shell appops set "$app_id" SCHEDULE_EXACT_ALARM allow
relaunch
ui wait 'Açık'
open_link ayarlar
ui wait "Sürüm $(python3 -c 'import json; print(json.load(open("app.json"))["expo"]["version"])')"

# --- Hidden diagnostics screen: Intl time zones, Adhan and cities on Hermes. ---
open_link diagnose
for attempt in $(seq 1 12); do
  sleep 5
  adb shell uiautomator dump /sdcard/diagnose.xml
  adb pull /sdcard/diagnose.xml /tmp/diagnose.xml
  if grep -qF 'ŞEHİR: TAMAM' /tmp/diagnose.xml || grep -qF 'HATA' /tmp/diagnose.xml; then break; fi
done
grep -F 'DIAGNOSE: TAMAM' /tmp/diagnose.xml
grep -F 'ŞEHİR: TAMAM' /tmp/diagnose.xml

# --- Arabic (NK-049): language from Ayarlar → Genel, RTL after the restart. ---
open_link ayarlar/genel
ui tap 'Uygulama dili: Türkçe'
ui tap 'العربية'
adb shell am force-stop "$app_id"
adb shell am start -W -n "$app_id/.MainActivity" > /dev/null
sleep 6
ui wait 'اليوم'
shot home-ar
open_link takip
ui wait 'متابعة الصلاة'
shot track-ar
ui tap 'سنة'
sleep 2
shot track-year-ar

