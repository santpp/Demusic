#!/bin/sh
# Packs a finished web build into an Android app: build.sh <web build> <keystore> <out.apk>
# Needs the Ubuntu packages aapt, apksigner, zipalign, zip, dalvik-exchange and libandroid-23-java. PASS holds the keystore's password.
set -e
W=$(realpath "$1"); K=$(realpath "$2"); O=$(realpath -m "$3"); cd "$(dirname "$0")"; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
J=/usr/lib/android-sdk/platforms/android-23/android.jar; export PASS
mkdir -p "$T/assets" "$T/c"; cp -rl "$W" "$T/assets/www" 2>/dev/null || cp -r "$W" "$T/assets/www"
javac -nowarn -source 8 -target 8 -bootclasspath "$J" -d "$T/c" src/app/cabina/madrid/*.java
dalvik-exchange --dex --min-sdk-version=24 --output="$T/classes.dex" "$T/c"
aapt package -f -M AndroidManifest.xml -S res -A "$T/assets" -I "$J" --ignore-assets '!.git' --min-sdk-version 26 --target-sdk-version 34 --version-code "$(date +%y%m%d%H)" --version-name "$(date +%Y.%m.%d)" -F "$T/a.apk"
(cd "$T" && unzip -q a.apk AndroidManifest.xml && python3 "$OLDPWD/category.py" AndroidManifest.xml && zip -q a.apk AndroidManifest.xml classes.dex)
zipalign -f 4 "$T/a.apk" "$T/b.apk"
apksigner sign --ks "$K" --ks-pass env:PASS --out "$O" "$T/b.apk"
apksigner verify --print-certs "$O" | head -1; ls -la "$O"
