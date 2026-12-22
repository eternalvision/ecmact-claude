#!/usr/bin/env bash
# Puts the fixture "app" into the empty workspace. A missing fixture is an error of the fixture, not of the plugin.
set -euo pipefail
dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
while [ "$dir" != "/" ] && [ ! -d "$dir/.eval-fixtures" ]; do dir="$(dirname "$dir")"; done
if [ ! -d "$dir/.eval-fixtures/app" ]; then
  echo "fixture app is missing: run npm run fixtures" >&2
  exit 1
fi
cp -R "$dir/.eval-fixtures/app/." .
