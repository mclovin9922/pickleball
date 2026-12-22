// Copies the game into www/, the folder Capacitor packages into the native app.
import { cpSync, rmSync, mkdirSync } from 'node:fs';

const out = new URL('../www/', import.meta.url).pathname;
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const p of ['index.html', 'field.html', 'fencing.html', 'hub.html', 'manifest.webmanifest', 'src', 'vendor', 'assets/fonts', 'assets/chars', 'assets/icon-192.png', 'assets/icon-512.png']) {
  cpSync(new URL(`../${p}`, import.meta.url).pathname, out + p, { recursive: true });
}
// the privacy policy and support page, served next to the game (the App Store links to them)
for (const p of ['privacy.html', 'support.html']) cpSync(new URL(`../store/${p}`, import.meta.url).pathname, out + p);
console.log('Built www/');
