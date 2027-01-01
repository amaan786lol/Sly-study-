#!/usr/bin/env bash
# Builds the Windows installer and the Android APK from the web game.
#   ELECTRON_ZIP  electron-v*-win32-x64.zip        NPM_DIR  folder with node_modules/resedit
#   BUILD_TOOLS   Android build-tools folder       ANDROID_JAR  platform android.jar
#   BUNDLETOOL    bundletool-all jar, only for the Google Play file
#   KEYSTORE, KEY_PASS  signing key (alias volthold). Updates must use the same key as 1.0.0.
# usage: build.sh android|windows <new work folder> <output folder> [tester]
#   tester builds "Volthold Tester": an app of its own next to the normal one, with the report button and powers on
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); root=$(dirname "$here"); what=$1
[ ! -e "$2" ] || { echo "work folder $2 already exists, name a new one"; exit 1; }
tester=${4:-}; app=Volthold; [ -z "$tester" ] || app='Volthold Tester'; file=${app// /-}
mkdir -p "$2" "$3"; w=$(cd "$2" && pwd); out=$(cd "$3" && pwd)
node "$here/live.mjs" --check
game() { mkdir -p "$1"; cp -r "$root"/{live.txt,index.html,privacy.html,style.css,cover.jpg,icon-phone.png,manifest.json,src,vendor,fonts} "$1"; }
if [ "$what" = android ]; then
  mkdir "$w"/{classes,dex,assets}; cp -r "$here/android/res" "$w/res"; cp "$here/android/AndroidManifest.xml" "$w/"; rename=()
  if [ -n "$tester" ]; then cp -r "$here"/android/tester/* "$w/res/"; sed -i 's/android:label="Volthold"/android:label="Volthold Tester"/; s/#FF6A42/#FFD23C/' "$w/AndroidManifest.xml" "$w/res/values/values.xml"; rename=(--rename-manifest-package volthold.game.tester); BUNDLETOOL=; fi
  game "$w/assets/game"
  "$BUILD_TOOLS/aapt2" compile --dir "$w/res" -o "$w/res.zip"
  "$BUILD_TOOLS/aapt2" link "${rename[@]}" -I "$ANDROID_JAR" --manifest "$w/AndroidManifest.xml" -A "$w/assets" -o "$w/base.apk" "$w/res.zip"
  javac --release 8 -Xlint:-options -cp "$ANDROID_JAR" -d "$w/classes" "$here"/android/java/volthold/game/*.java
  "$BUILD_TOOLS/d8" --release --min-api 24 --lib "$ANDROID_JAR" --output "$w/dex" $(find "$w/classes" -name '*.class')
  (cd "$w/dex" && zip -q ../base.apk classes.dex); "$BUILD_TOOLS/zipalign" -f -p 4 "$w/base.apk" "$w/aligned.apk"
  "$BUILD_TOOLS/apksigner" sign --v4-signing-enabled false --ks "$KEYSTORE" --ks-key-alias volthold --ks-pass env:KEY_PASS --out "$out/$file-Android.apk" "$w/aligned.apk"
  [ -n "${BUNDLETOOL:-}" ] || exit 0
  # the same app as a bundle, which is what Google Play takes
  "$BUILD_TOOLS/aapt2" link --proto-format -I "$ANDROID_JAR" --manifest "$w/AndroidManifest.xml" -A "$w/assets" -o "$w/proto.apk" "$w/res.zip"
  mkdir "$w/module"; unzip -q "$w/proto.apk" -d "$w/module"; mkdir "$w/module"/{manifest,dex}; mv "$w/module/AndroidManifest.xml" "$w/module/manifest/"; cp "$w/dex/classes.dex" "$w/module/dex/"
  (cd "$w/module" && zip -qr ../base.zip .); java -jar "$BUNDLETOOL" build-bundle --modules="$w/base.zip" --output="$w/app.aab"
  jarsigner -keystore "$KEYSTORE" -storepass:env KEY_PASS -sigalg SHA256withRSA -digestalg SHA-256 -signedjar "$out/Volthold-GooglePlay.aab" "$w/app.aab" volthold > /dev/null
else
  a=$w/app; mkdir "$a"; unzip -q "$ELECTRON_ZIP" 'locales/en-US.pak' -d "$a"; unzip -q "$ELECTRON_ZIP" -x 'locales/*' 'resources/default_app.asar' -d "$a"
  mv "$a/electron.exe" "$a/$app.exe"; mkdir -p "$a/resources/app"; cp "$here"/windows/{main.js,live.js,package.json} "$a/resources/app"; ico=$here/windows/icon.ico
  if [ -n "$tester" ]; then ico=$here/windows/tester.ico; sed -i 's/"volthold"/"volthold-tester"/; s/"Volthold"/"Volthold Tester"/' "$a/resources/app/package.json"; fi
  game "$a/resources/app/game"
  node "$here/windows/brand.mjs" "$a/$app.exe" "$ico" "$app"
  makensis -V2 -DSRC="$a" -DICON="$ico" -DAPP="$app" -DOUT="$out/$file-Setup.exe" "$here/windows/installer.nsi"
fi
