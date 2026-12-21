# Building for iPhone without a Mac (Codemagic)

`codemagic.yaml` at the repo root builds the iOS app on a Codemagic Mac and uploads it to TestFlight. You can do all of this from a phone browser.

## One-time setup
1. In App Store Connect, go to **Users and Access > Integrations > App Store Connect API** and create a key with **App Manager** access. Download the `.p8` file (you only get it once) and note the Key ID and Issuer ID.
2. At developer.apple.com, create the bundle ID `com.pickleballshowdown.game` (or your own, then change it in `capacitor.config.json`, the Xcode project and `codemagic.yaml`).
3. In App Store Connect, add a new app with that bundle ID. Copy its **Apple ID** (App Information > General) into `APP_STORE_APPLE_ID` in `codemagic.yaml`.
4. Sign up at codemagic.io with GitHub and add this repo.
5. In Codemagic, go to **Team settings > Integrations > App Store Connect**, add the key, and name it `Codemagic` (or change the name in `codemagic.yaml` to match).

## Building
Start a build of the `ios-testflight` workflow from the Codemagic site, or push to `main`. About 15 to 20 minutes later the build shows up in TestFlight.

The build number goes up by one on every build, so you never have to edit it.

## Before submitting for review
Set the match server address in `defaultServer()` in `src/main.js` (see `store/APP_STORE.md`).
