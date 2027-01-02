#!/bin/sh
# Builds the game and packs it into the signed Android app: PASS=<password> sh tools/apk.sh <keystore.jks> <out.apk>
set -e
K=$(realpath "$1"); O=$(realpath -m "$2"); cd "$(dirname "$0")/.."; : "${PASS:?set PASS to the password of the keystore}"
npx tsc --noEmit -p .; npx vite build --logLevel error
if [ -n "${UT442_ZIP:-}" ]; then python3 tools/sound/ut442.py "$UT442_ZIP" dist; fi
python3 tools/sound/civia.py dist ${TRAIN_SOUNDS:+"$TRAIN_SOUNDS"}
python3 tools/flac.py dist; python3 tools/bundle.py dist
sh android/build.sh dist "$K" "$O"
if [ -n "${TRAIN_SOUNDS:-}" ] || [ -d public/private/civia465-sound ]; then
    python3 tools/sound/check_apk.py "$O" civia465
fi
if [ -d dist/private/s446-sound ]; then
    python3 tools/sound/check_apk.py "$O" s446
fi
