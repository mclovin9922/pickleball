# Shipping Pickleball Showdown to the App Store

The game is a web app wrapped as a native iOS app with [Capacitor](https://capacitorjs.com). The Xcode project is already generated in `ios/`. You need a Mac for the steps below.

## 1. One-time setup
1. Join the [Apple Developer Program](https://developer.apple.com/programs/) ($99/year).
2. Install Xcode (from the Mac App Store) and Node.js 24 or newer.
3. In this repo, run `npm install`.
4. Choose your bundle ID. The placeholder is `com.pickleballshowdown.game` in `capacitor.config.json`. Change it to a reverse domain you own, then run `npx cap sync`.

## 2. Build and test on a device
1. Run `npm run ios`. This copies the game into `www/`, syncs it into `ios/` and opens Xcode.
2. In Xcode, select the **App** target. Under **Signing & Capabilities**, pick your Team and let Xcode manage signing.
3. Plug in an iPhone and press Run. Play a full match. Check that:
   - the joystick and the shot buttons respond and haptics fire
   - the safe areas around the notch and Dynamic Island look right
   - sound works after the first tap
   - the game pauses when you leave the app

## 3. Create the App Store record
1. In [App Store Connect](https://appstoreconnect.apple.com), go to **My Apps › + › New App**.
2. Choose platform iOS, use the same bundle ID, and fill in the name and SKU.
3. Fill in the listing from `store/listing.md`.
4. Upload `store/screenshots/`.
5. Paste the URL where you host `store/privacy.html`.
6. Under **App Privacy**, choose **Data Not Collected**.
7. Answer the age rating questions: all "None", which gives 4+.

## 4. Upload a build
1. In Xcode, set the version (1.0) and build number (1) on the App target.
2. Choose **Product › Archive**.
3. In the Organizer, choose **Distribute App › App Store Connect › Upload**.
4. The build appears in TestFlight after processing. Test it there, then attach it to the version and click **Submit for Review**.

## Updating the game later
Edit the files in `src/` and test in a browser with `npm start`. Then run `npm run ios`, bump the build number, archive and upload.

## Regenerating icons and splash
Edit `design/icon.html` or `design/splash.html`, then run `npm run icons`.

## Android (Google Play)
The `android/` project is ready too. Run `npm run android` to open it in Android Studio. Build a signed App Bundle with **Build › Generate Signed Bundle** and upload it in the Play Console.

## Online play in the app
Before you submit a build with **Play online**, deploy the match server behind TLS. Then set the app's default server address in `defaultServer()` in `src/main.js` to its `wss://` address. iOS blocks plain `ws://`. If the server isn't ready yet, Apple's reviewer must still be able to use the app, so either hide the online button or make sure it shows a clear "server unavailable" message. Setup is in `docs/MULTIPLAYER.md`.
