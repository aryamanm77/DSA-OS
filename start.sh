#!/bin/sh
set -eu
cd "$(dirname "$0")"
if ! command -v cc >/dev/null; then
  echo "Install a C compiler first. See README.md for platform instructions."
  exit 1
fi
cc -std=c11 -O2 backend/*.c backend/vendor/cJSON.c -lm -o dsa-os
url=http://127.0.0.1:8080/
( sleep 1; if command -v open >/dev/null; then open "$url"; elif command -v xdg-open >/dev/null; then xdg-open "$url"; fi ) &
exec ./dsa-os
