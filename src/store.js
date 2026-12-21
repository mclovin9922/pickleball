// In-app purchases (App Store / Google Play) through RevenueCat's Capacitor plugin.
// Purchases are cosmetic only: characters and settings, never anything that changes
// how a player hits, moves or scores, so ranked play stays fair.
//
// Set up (see store/PAYMENTS.md): create the products in App Store Connect, add them
// to a RevenueCat project with an entitlement per unlock, and paste the project's
// PUBLIC Apple SDK key (starts "appl_") below. It is meant to ship in the app.
import { Capacitor, registerPlugin } from '../vendor/capacitor-core.js';

export const REVENUECAT_IOS_KEY = '';
export const REVENUECAT_ANDROID_KEY = '';

/** What can be bought. id = RevenueCat entitlement; product = App Store product id. */
export const PRODUCTS = [
  { id: 'all_access', product: 'ps_all_access', name: 'All-Access Pass', blurb: 'Every character and every setting, unlocked now. Career still has its rivals to beat.' },
];

const Purchases = registerPlugin('Purchases');
const OWNED = 'pb-owned';
const native = Capacitor.isNativePlatform();
const key = () => (Capacitor.getPlatform() === 'ios' ? REVENUECAT_IOS_KEY : REVENUECAT_ANDROID_KEY);
let ready = null;
let owned = new Set((() => { try { return JSON.parse(localStorage.getItem(OWNED) || '[]'); } catch { return []; } })());

function keep(info) {
  const active = Object.keys(info?.customerInfo?.entitlements?.active || info?.entitlements?.active || {});
  owned = new Set(active);
  try { localStorage.setItem(OWNED, JSON.stringify(active)); } catch {}
  store.onChange?.();
}

export const store = {
  /** Can this copy of the game take payments? (The iOS/Android app with a key set.) */
  get available() { return native && !!key(); },
  owns(id) { return owned.has(id); },

  /** Start up once; appUserID ties purchases to the player's account when they have one. */
  init(appUserID) {
    if (!this.available) return Promise.resolve();
    ready ||= Purchases.configure({ apiKey: key(), appUserID: appUserID || undefined })
      .then(() => Purchases.getCustomerInfo()).then(keep).catch((e) => { console.warn('purchases', e); });
    return ready;
  },

  /** Products with their local prices, from the current RevenueCat offering. */
  async catalogue() {
    if (!this.available) return PRODUCTS.map((p) => ({ ...p, price: null }));
    await this.init();
    const off = await Purchases.getOfferings().catch(() => null);
    const pkgs = off?.current?.availablePackages || [];
    return PRODUCTS.map((p) => {
      const pkg = pkgs.find((k) => k.product?.identifier === p.product);
      return { ...p, pkg, price: pkg?.product?.priceString || null };
    });
  },

  async buy(item) {
    if (!this.available || !item.pkg) return { ok: false, error: 'Purchases are available in the iPhone app.' };
    try { keep(await Purchases.purchasePackage({ aPackage: item.pkg })); return { ok: true }; }
    catch (e) { return { ok: false, cancelled: !!e?.userCancelled || e?.code === '1', error: e?.message || 'Purchase failed.' }; }
  },

  async restore() {
    if (!this.available) return { ok: false, error: 'Restore works in the iPhone app.' };
    try { keep(await Purchases.restorePurchases()); return { ok: true, count: owned.size }; }
    catch (e) { return { ok: false, error: e?.message || 'Restore failed.' }; }
  },
};
