// Bridges to the native shell (Capacitor) when running as an iOS/Android app.
// Every call is optional: in a plain browser these quietly do nothing.
import { Capacitor, registerPlugin } from '../vendor/capacitor-core.js';

export const isNative = Capacitor.isNativePlatform();
const Haptics = registerPlugin('Haptics');
const App = registerPlugin('App');
const StatusBar = registerPlugin('StatusBar');
const SplashScreen = registerPlugin('SplashScreen');

let hapticsOn = true;
export function setHaptics(on) { hapticsOn = on; }

/** style: LIGHT | MEDIUM | HEAVY */
export function haptic(style = 'LIGHT') {
  if (!hapticsOn) return;
  if (isNative) { Haptics.impact({ style }).catch(() => {}); return; }
  navigator.vibrate?.(style === 'HEAVY' ? 30 : style === 'MEDIUM' ? 18 : 8);
}

export function hapticWin() {
  if (!hapticsOn) return;
  if (isNative) Haptics.notification({ type: 'SUCCESS' }).catch(() => {});
}

/** Wire app lifecycle: pause the match when the app goes to the background. */
export function initNative({ onPause, onBack }) {
  document.addEventListener('visibilitychange', () => { if (document.hidden) onPause(); });
  if (!isNative) return;
  StatusBar.hide().catch(() => {});
  SplashScreen.hide().catch(() => {});
  App.addListener('pause', onPause).catch?.(() => {});
  App.addListener('backButton', onBack).catch?.(() => {});
}
