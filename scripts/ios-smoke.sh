#!/usr/bin/env bash
set -euo pipefail
app_id=com.namazimikildim.app
udid="$(xcrun simctl list devices booted -j | python3 -c 'import json,sys; print(next((d["udid"] for v in json.load(sys.stdin)["devices"].values() for d in v if d["name"].startswith("iPhone")), ""))')"
if [[ -z "$udid" ]]; then
  udid="$(xcrun simctl list devices available -j | python3 -c 'import json,sys; print(next(d["udid"] for v in json.load(sys.stdin)["devices"].values() for d in v if d["name"].startswith("iPhone")))')"
  xcrun simctl boot "$udid"
fi
xcrun simctl bootstatus "$udid" -b
workspace="$(find ios -maxdepth 1 -name '*.xcworkspace' -print -quit)"
scheme="$(basename "$workspace" .xcworkspace)"
echo "Building application scheme: $scheme"
xcodebuild -workspace "$workspace" -scheme "$scheme" -configuration Release -sdk iphonesimulator -destination "id=$udid" -derivedDataPath /tmp/foundation-ios CODE_SIGNING_ALLOWED=NO build
app="$(find /tmp/foundation-ios/Build/Products/Release-iphonesimulator -maxdepth 1 -name '*.app' -print -quit)"
if [[ -z "$app" ]]; then
  echo "Application bundle not found" >&2
  exit 1
fi
echo "Installing $app"
xcrun simctl install "$udid" "$app"
# Turkish device language, so the first screen is the Turkish welcome.
launch="$(xcrun simctl launch "$udid" "$app_id" -AppleLanguages '(tr)' -AppleLocale tr_TR)"
echo "$launch"
pid="${launch##*: }"
[[ "$pid" =~ ^[0-9]+$ ]]
sleep 10
xcrun simctl spawn "$udid" launchctl list | awk -v pid="$pid" '$1 == pid { found=1 } END { exit !found }'
xcrun simctl io "$udid" screenshot /tmp/welcome-ios.png
swift scripts/ocr.swift /tmp/welcome-ios.png | tee /tmp/foundation-ios.txt
# A fresh install opens the welcome step of onboarding (NK-044, NK-050).
# OCR may drop Turkish dots, so match loosely. The onboarding flow itself
# is tapped through on Android; this checks the iOS render and storage.
grep -Ei 'Namaz.m. K.ld.m' /tmp/foundation-ios.txt
grep -Ei 'Dil se.imi' /tmp/foundation-ios.txt
grep -Ei 'T.rk.e' /tmp/foundation-ios.txt
if grep -Ei 'Kay.tlar a..lamad' /tmp/foundation-ios.txt; then
  echo "Local storage failed to open on iOS" >&2
  exit 1
fi
data="$(xcrun simctl get_app_container "$udid" "$app_id" data)"
python3 scripts/check-sqlite-schema.py "$data/Documents/SQLite"
# Hidden diagnostics screen: Intl time zones, Adhan and the city dataset on Hermes.
# Relaunch with a launch argument: openurl would show a confirmation dialog.
xcrun simctl terminate "$udid" "$app_id"
xcrun simctl launch "$udid" "$app_id" -nkDiagnose YES -AppleLanguages '(tr)'
for attempt in $(seq 1 12); do
  sleep 5
  xcrun simctl io "$udid" screenshot /tmp/diagnose-ios.png
  swift scripts/ocr.swift /tmp/diagnose-ios.png > /tmp/diagnose-ios.txt
  if grep -Eq 'H.R: TAMAM|HATA' /tmp/diagnose-ios.txt; then break; fi
done
cat /tmp/diagnose-ios.txt
grep -E 'DIAGNOSE: TAMAM' /tmp/diagnose-ios.txt
grep -E 'H.R: TAMAM' /tmp/diagnose-ios.txt
bash scripts/print-png.sh /tmp/welcome-ios.png /tmp/diagnose-ios.png
