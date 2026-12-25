# afisha-mobile

One screen with the list of events. React Native 0.89 without Expo, Android only: the folder `ios/` of the template was removed.

```bash
npm ci
npm run check                                  # everything that needs no Android
cd android
./gradlew :app:assembleDebug -PreactNativeArchitectures=arm64-v8a
```

## What the computer must have

| What | Version | Where it is written |
|---|---|---|
| Node | 26 | `.nvmrc` in the root |
| JDK | 17 | `JAVA_HOME` |
| Android SDK Platform, Build-Tools, NDK | 37, 37.0.0, 28.2.13676358 | `android/build.gradle` |
| CMake | 3.22.1 | the default of React Native |
| Gradle | 9.4.1 | `android/gradle/wrapper/gradle-wrapper.properties`; `./gradlew` downloads it |

`ANDROID_HOME` says where the SDK is. `android/local.properties` can say the same, but it belongs to one computer and is not in git.

A debug build has no JavaScript inside: it asks Metro (`npm start`) for it. A release build has everything inside.

## The version and the address of the API

`src/build.json` goes into the bundle. In git it says `local` and has no address, so the screen shows examples; the pipeline writes the real values before a build. It knows the address of the site (`siteUrl`), not of the API: at every start the application reads `<siteUrl>/config.json`, the same file as the web page. The API may move, an installed build finds it. Everybody who has the APK can read it: no secrets here.

## The contract

`src/api/schema.d.ts` is made from `../api/openapi.json` and is never edited by hand:

```bash
npm run api:types  # after every change of openapi.json; commit the result
npm run api:check  # is it fresh?
```

## A release

A tag `mobile-v1.2.3` on a commit of `main` starts `.github/workflows/release-mobile.yml`. The key is not in the repository; Gradle takes it from four properties, here from the environment:

```bash
export ORG_GRADLE_PROJECT_AFISHA_KEYSTORE_FILE=/path/to/the/file.p12
export ORG_GRADLE_PROJECT_AFISHA_KEYSTORE_PASSWORD=...
export ORG_GRADLE_PROJECT_AFISHA_KEY_ALIAS=...
export ORG_GRADLE_PROJECT_AFISHA_KEY_PASSWORD=...
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

Without them a release build stops at once and says what is missing. A debug build does not need them.

The files are on the page of the release. To check that they were built here:

```bash
sha256sum --check --ignore-missing SHA256SUMS
gh attestation verify afisha-1.2.3.apk --repo <user>/afisha   # gh 2.49 or newer
```
