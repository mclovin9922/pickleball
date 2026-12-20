// Renders the app icon and splash to PNG: node design/render.cjs
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  const root = path.resolve(__dirname, '..');
  await p.setViewportSize({ width: 1024, height: 1024 });
  await p.goto('file://' + path.join(__dirname, 'icon.html'));
  await (await p.$('#art')).screenshot({ path: path.join(root, 'assets/icon-only.png') });
  for (const s of [192, 512]) {
    const q = await b.newPage({ viewport: { width: s, height: s } });
    await q.goto('file://' + path.join(__dirname, 'icon.html'));
    await q.addStyleTag({ content: `#art{width:${s}px;height:${s}px}` });
    await (await q.$('#art')).screenshot({ path: path.join(root, `assets/icon-${s}.png`) });
  }
  await p.setViewportSize({ width: 2732, height: 2732 });
  await p.goto('file://' + path.join(__dirname, 'splash.html'));
  await p.waitForTimeout(300);
  await (await p.$('#art')).screenshot({ path: path.join(root, 'assets/splash.png') });
  await (await p.$('#art')).screenshot({ path: path.join(root, 'assets/splash-dark.png') });
  await b.close();
})();
