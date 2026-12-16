#!/usr/bin/env bash
# Runs the Maestro flows (NK-066) against the installed app on the booted
# emulator/simulator and prints the screenshots into the job log.
# Usage: bash scripts/maestro.sh android|ios
set -euo pipefail
platform=$1
repo=$PWD
export PATH="$HOME/.maestro/bin:$PATH"
export MAESTRO_CLI_NO_ANALYTICS=1
mkdir -p /tmp/maestro

# The CI emulator sometimes drops off adb for a moment ("device offline" in
# Maestro's log). Reconnect and wait until it is up again.
wait_device() {
  [[ "$platform" == android ]] || return 0
  adb reconnect offline > /dev/null 2>&1 || true
  timeout 120 adb wait-for-device
  timeout 120 bash -c 'until [[ "$(adb shell getprop sys.boot_completed | tr -d "\r")" == 1 ]]; do sleep 2; done'
}

latest_log() {
  find "$HOME/.maestro/tests" -name maestro.log 2>/dev/null | sort | tail -1
}

# One flow at a time (record.yaml, abdest.yaml and excuse.yaml continue
# where onboarding.yaml ends).
# A flow is run again only when the device went offline, never when a check
# in the flow failed.
cd /tmp/maestro
status=0
for flow in onboarding record abdest excuse; do
  for attempt in 1 2; do
    wait_device
    result=0
    maestro test --format junit --output "/tmp/maestro/report-$platform-$flow.xml" \
      "$repo/maestro/$flow.yaml" || result=$?
    [[ "$result" == 0 ]] && break
    log=$(latest_log)
    if [[ "$attempt" == 1 && -n "$log" ]] && grep -q 'device offline' "$log"; then
      echo "::warning::$flow: device went offline; running the flow once more"
      continue
    fi
    status=$result
    [[ -n "$log" ]] && tail -n 60 "$log"
    break
  done
done

# Screenshots land in the working directory, next to the flows or in
# ~/.maestro/tests, depending on the Maestro version.
while IFS= read -r file; do
  mv "$file" "/tmp/maestro/$(basename "$file" .png)-$platform.png"
done < <(find /tmp/maestro "$repo/maestro" "$HOME/.maestro" -name 'maestro-*.png' \
  ! -name "*-android.png" ! -name "*-ios.png" 2>/dev/null)
bash "$repo/scripts/print-png.sh" /tmp/maestro/*-"$platform".png
exit "$status"
