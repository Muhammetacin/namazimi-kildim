#!/usr/bin/env bash
# Runs the Maestro flows (NK-066) against the installed app on the booted
# emulator/simulator and prints the screenshots into the job log.
# Usage: bash scripts/maestro.sh android|ios
set -euo pipefail
platform=$1
export PATH="$HOME/.maestro/bin:$PATH"
export MAESTRO_CLI_NO_ANALYTICS=1
mkdir -p /tmp/maestro
# The emulator can drop off adb for a moment after the long smoke test
# ("device offline" in Maestro's log): reconnect and wait until it is up.
if [[ "$platform" == android ]]; then
  adb reconnect offline > /dev/null 2>&1 || true
  timeout 120 adb wait-for-device
  timeout 120 bash -c 'until [[ "$(adb shell getprop sys.boot_completed | tr -d "\r")" == 1 ]]; do sleep 2; done'
fi
cd /tmp/maestro
status=0
maestro test --format junit --output "/tmp/maestro/report-$platform.xml" \
  "$OLDPWD/maestro/onboarding.yaml" "$OLDPWD/maestro/record.yaml" || status=$?
# Screenshots land in the working directory or next to the flows,
# depending on the Maestro version.
# Search the usual places (also ~/.maestro/tests), so they reach the log.
while IFS= read -r file; do
  mv "$file" "/tmp/maestro/$(basename "$file" .png)-$platform.png"
done < <(find /tmp/maestro "$OLDPWD/maestro" "$HOME/.maestro" -name 'maestro-*.png' \
  ! -name "*-android.png" ! -name "*-ios.png" 2>/dev/null)
bash "$OLDPWD/scripts/print-png.sh" /tmp/maestro/*-"$platform".png
# On failure show why (driver, device or flow): the end of Maestro's own log.
# A fresh emulator/simulator holds no user data.
if [[ "$status" != 0 ]]; then
  log=$(find "$HOME/.maestro/tests" -name maestro.log 2>/dev/null | sort | tail -1)
  [[ -n "$log" ]] && tail -n 60 "$log"
fi
exit "$status"
