#!/usr/bin/env bash
# Prints a screenshot as base64 between markers in the job log, because CI
# artifacts are not reachable from every review environment. No user data:
# smoke runs on a fresh simulator/emulator.
set -euo pipefail
for file in "$@"; do
  [[ -f "$file" ]] || continue
  echo "BEGIN_PNG $(basename "$file")"
  base64 < "$file" | tr -d '\n'
  echo
  echo "END_PNG"
done
