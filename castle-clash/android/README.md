# Castle Snatchers for Android

The same game as `../`, inside an Android app. The build copies the game in, so change the game there and rebuild here.

    ./gradlew assembleDebug    # a test app: app/build/outputs/apk/debug/
    ./gradlew bundleRelease    # the Google Play file: app/build/outputs/bundle/release/

- Name: `gameName` in `gradle.properties` (also in `store/`). `applicationId` can never change after the first upload.
- Every upload needs a higher `versionCode` in `app/build.gradle`.
- Signing: put `keystore.properties` (storeFile, storePassword, keyAlias, keyPassword) here. It and the key are ignored by git; never commit them.
- Online play: `onlineServer` in `gradle.properties` is the address of the server in `../server`. Left empty, the app is built without it.
- Icon, banner and screenshots: `../tools/make-store-pictures.cjs`. Listing text: `store/`.
