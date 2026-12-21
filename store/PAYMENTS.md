# In-app purchases

Purchases are **cosmetic only** (characters and settings). Nothing you can buy changes how a player moves, hits or scores, so ranked play stays fair and the game stays "skill only".

The game uses [RevenueCat](https://www.revenuecat.com) on top of Apple's in-app purchase system. RevenueCat is free until you make $2,500 a month, checks receipts for you, and works the same on Google Play later. The code is in `src/store.js`; the plugin is `@revenuecat/purchases-capacitor`.

## What's for sale now

| In the game | App Store product ID | Type | Suggested price |
|---|---|---|---|
| All-Access Pass: every character and setting, unlocked now | `ps_all_access` | Non-consumable | $4.99 |

Career still unlocks everything for free; the pass is a shortcut. To add more items, add a row to `PRODUCTS` in `src/store.js` and the same product and entitlement below.

## Set up (once, about 30 minutes)

1. **App Store Connect › Agreements, Tax, and Banking:** accept the Paid Apps agreement and add your bank and tax details. Purchases don't work, even in testing, until this is done.
2. **App Store Connect › your app › Monetization › In-App Purchases › +:** create a **Non-Consumable** with product ID `ps_all_access`. Add a display name, description, price and a review screenshot (a picture of Settings › Shop is fine).
3. **App Store Connect › Users and Access › Integrations › In-App Purchase:** generate an In-App Purchase key and download the `.p8` file. RevenueCat needs it.
4. **RevenueCat:** create a project, then add an **App Store** app with your bundle ID and upload the `.p8` key from step 3.
5. In RevenueCat, **Product catalog › Products:** add `ps_all_access`.
6. **Entitlements:** create one with the identifier `all_access` and attach the product.
7. **Offerings:** make sure the `default` offering is marked **current**, and add a package containing `ps_all_access`.
8. **API keys:** copy the app's **public** Apple SDK key (it starts with `appl_`). Paste it into `REVENUECAT_IOS_KEY` in `src/store.js`. This key is meant to ship in the app; it is not a secret. Don't use the secret key (`sk_…`).
9. Run `npm run ios` so the native project picks up the plugin and the key.

## Testing

- In App Store Connect, **Users and Access › Sandbox › Test Accounts:** create a sandbox tester. On the iPhone, sign in to it under **Settings › App Store › Sandbox Account**.
- Run the game from Xcode, open **Settings › Shop**, buy the pass (sandbox purchases are free), and check that every character and setting unlocks.
- Delete and reinstall the app, then tap **Restore purchases**. Everything should unlock again.

## What App Review checks

- A **Restore purchases** button: it's in Settings › Shop.
- Digital items must use Apple's in-app purchase, never a web payment link. The game only uses Apple's.
- Your review notes should say where the shop is ("Settings › Shop") and that a sandbox account can buy the pass.
- Under **App Privacy**, purchases count as "Purchases" data (see `APP_STORE.md`).

On the website (pickleball-showdown.vercel.app) the shop says "In the iPhone app" and nothing can be bought there.
