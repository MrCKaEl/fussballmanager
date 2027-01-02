#!/usr/bin/env bash
# Baut die APK ohne Gradle und ohne fremde Bibliotheken. Anleitung in android/README.md.
# Nötig: ANDROID_JAR (android.jar ab API 34), R8_JAR (r8.jar oder d8.jar), SCHLUESSEL und KENNWORT (Keystore, nie ins Repo), dazu aapt, zipalign, apksigner, javac.
# Nur für Tests: SEITE (andere Adresse), TEST=true (Fernsteuerung erlaubt), VERSION
set -euo pipefail
hier=$(cd "$(dirname "$0")" && pwd); ziel=$(realpath -m "${1:?Zieldatei fehlt}"); tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
VERSION=${VERSION:-$(cat "$hier/VERSION")}; SEITE=${SEITE:-https://mrckael.github.io/fussballmanager/}; TEST=${TEST:-false}
cp -r "$hier/res" "$hier/AndroidManifest.xml" "$tmp/"; mkdir -p "$tmp"/{klassen,gen,dex,res/mipmap-xxxhdpi,res/drawable-nodpi} "$(dirname "$ziel")"
cp "$hier/../icons/symbol-rund-512.png" "$tmp/res/drawable-nodpi/symbol_rund.png"; cp "$hier/../icons/symbol-192.png" "$tmp/res/mipmap-xxxhdpi/symbol.png"
if [ "$TEST" = true ]; then sed -i 's/usesCleartextTraffic="false"/usesCleartextTraffic="true"/' "$tmp/AndroidManifest.xml"; fi
echo "package io.github.mrckael.fussballmanager; final class Bau { static final String SEITE = \"$SEITE\"; static final int VERSION = $VERSION; static final boolean TEST = $TEST; }" > "$tmp/gen/Bau.java"
aapt package -f -M "$tmp/AndroidManifest.xml" -S "$tmp/res" -I "$ANDROID_JAR" -F "$tmp/roh.apk" --min-sdk-version 24 --target-sdk-version 34 --version-code "$VERSION" --version-name "1.$VERSION"
javac -encoding UTF-8 --release 8 -Xlint:-options -cp "$ANDROID_JAR" -d "$tmp/klassen" "$hier"/src/*.java "$tmp/gen/Bau.java"
java -cp "$R8_JAR" com.android.tools.r8.D8 --release --min-api 24 --lib "$ANDROID_JAR" --output "$tmp/dex" $(find "$tmp/klassen" -name '*.class')
(cd "$tmp/dex" && aapt add "$tmp/roh.apk" classes.dex >/dev/null)
zipalign -f 4 "$tmp/roh.apk" "$tmp/fertig.apk"
KENNWORT="$KENNWORT" apksigner sign --v4-signing-enabled false --ks "$SCHLUESSEL" --ks-pass env:KENNWORT --out "$ziel" "$tmp/fertig.apk"
apksigner verify --print-certs "$ziel" | grep -E "SHA-256" ; ls -l "$ziel"
