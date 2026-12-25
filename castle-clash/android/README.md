# Castle Snatchers for Android

The same game as `../`, inside an Android app. The build copies the game in, so change the game there and rebuild here.

    ./gradlew assembleDebug    # a test app: app/build/outputs/apk/debug/
    ./gradlew bundleRelease    # the Google Play file: app/build/outputs/bundle/release/

- Name: `gameName` in `gradle.properties` (also in `store/`). `applicationId` can never change after the first upload.
- Every upload needs a higher `versionCode` in `app/build.gradle`.
- Signing: put `keystore.properties` (storeFile, storePassword, keyAlias, keyPassword) here. It and the key are ignored by git; never commit them.
- No online play yet: the web version's runs through Claude, so the button is hidden in the app (`web/app.css`).
- Icon, banner and screenshots: `../tools/make-store-pictures.cjs`. Listing text: `store/`.
