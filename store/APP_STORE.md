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
5. **Privacy Policy URL:** `https://pickleball-showdown.vercel.app/privacy.html`. **Support URL:** `https://pickleball-showdown.vercel.app/support.html`. Before submitting, replace `SUPPORT_EMAIL` in `store/support.html` with a real address you check.
6. **App Privacy:** answer as below. Choose "No" for tracking.

   | Data type | Collected | Linked to the user | Used for tracking | Purpose |
   |---|---|---|---|---|
   | Contact Info | No | | | |
   | User Content › Other (player name) | Yes | Yes | No | App Functionality |
   | Identifiers › User ID (random account ID) | Yes | Yes | No | App Functionality |
   | Purchases › Purchase History | Yes | Yes | No | App Functionality |
   | Usage Data › Product Interaction (stats, ratings) | Yes | Yes | No | App Functionality |
   | Everything else | No | | | |

7. **Age rating:** answer "None" to everything except **Unrestricted Web Access: No** and the user-generated content question: say players can pick public names, which are filtered, and can report and block. This usually gives 4+ or 9+.
8. **In-app purchases:** create them first (see `store/PAYMENTS.md`), then attach them to this version.
9. **App Review notes:** paste something like:
   > Online play: tap Online, pick a player name, then Find ranked match. With no other player waiting, after 30 seconds it offers a CPU match. To test with two devices, both tap Find ranked match.
   > Shop: Settings › Shop. The All-Access Pass is cosmetic only. Restore purchases is next to it.
   > Account deletion: Settings › Account › Delete my account.
   > Reporting and blocking: tap ⋯ next to any name on the Leaderboard, or use the buttons after an online match.

## Apple requirements this build already meets

- **Account deletion (5.1.1(v)):** Settings › Account › Delete my account deletes the player's name, stats, ratings, cloud save and reports from the database, immediately.
- **User-generated content (1.2):** player names are the only user content. Offensive names are blocked both in the app and by the database. Players can report names or cheating and block players from the leaderboard and after online matches; blocked players are never matched again. Three reports hide a player from leaderboards until you review them (see "Moderation" below). The support page has contact details.
- **Purchases (3.1.1):** cosmetic items use Apple's in-app purchase, with a Restore purchases button.
- **Works for the reviewer:** keep the match server on Render's **Starter** plan so it's always on. On the free plan it sleeps and the reviewer may see it fail.

## Moderation

Reports land in the `pb_reports` table in Supabase (project Plumb CA). Players with three or more reports get `flagged = true` in `pb_players` and drop off leaderboards. To review: in the Supabase dashboard, open **Table Editor › pb_reports**. To clear a player, set `flagged` back to false; to ban a bad name, edit their `name` or delete the row.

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
Before you submit, deploy the match server (see `docs/MULTIPLAYER.md`, Render takes about 10 minutes) and put its `wss://` address in `MATCH_SERVER` in `src/net.js`. iOS blocks plain `ws://`. Also turn on **Allow anonymous sign-ins** in Supabase (Authentication › Sign In / Providers): player names and ranked play need it. Without a server, the Online screen says the server isn't hosted yet, which is acceptable to review but looks unfinished.
