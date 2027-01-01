#!/bin/sh
# Builds the game and packs it into the signed Android app: PASS=<password> sh tools/apk.sh <keystore.jks> <out.apk>
set -e
K=$(realpath "$1"); O=$(realpath -m "$2"); cd "$(dirname "$0")/.."; : "${PASS:?set PASS to the password of the keystore}"
npx tsc --noEmit -p .; npx vite build --logLevel error
if [ -n "${UT442_ZIP:-}" ]; then python3 tools/sound/ut442.py "$UT442_ZIP" dist; fi
python3 tools/flac.py dist; python3 tools/bundle.py dist
sh android/build.sh dist "$K" "$O"
