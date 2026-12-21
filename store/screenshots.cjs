// Captures App Store screenshots (2796x1290, iPhone 6.7"/6.9" landscape).
// Run `npm start` in another terminal first, then: node store/screenshots.cjs
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 932, height: 430 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  // everything unlocked, top graphics
  await ctx.addInitScript(() => { localStorage.setItem('pb-career', '{"beaten":8}'); if (!localStorage.getItem('pb-settings')) localStorage.setItem('pb-settings', JSON.stringify({ gfx: 'high' })); });
  const p = await ctx.newPage();
  const shot = (n) => p.screenshot({ path: path.join(__dirname, 'screenshots', `${n}.png`) });
  await p.goto('http://localhost:8080/');
  await p.waitForTimeout(3000);
  await shot('1-menu');
  const play = async (court, format, avatar) => {
    await p.evaluate(([c, a, format]) => { localStorage.setItem('pb-settings', JSON.stringify({ gfx: 'high', court: c, avatar: a, format })); }, [court, avatar, format]);
    await p.goto('http://localhost:8080/'); await p.waitForTimeout(2500);
    await p.addStyleTag({ content: '#toast,.call .hint{display:none!important}' });
    await p.tap('#tQuick'); await p.waitForTimeout(300);
    await p.tap(`#format-${format}`).catch(() => {});
    await p.tap('#go'); await p.waitForTimeout(800);
    // let the CPU serve and rally for a while for a mid-point frame
    await p.evaluate(() => { const g = window.__game; for (let i = 0; i < 240 * 4; i++) g.step(1 / 240); });
    await p.waitForTimeout(4000); // character models finish loading
  };
  await play('stadium', 'singles', 'knight'); await shot('2-stadium');
  await play('coliseum', 'doubles', 'viking'); await shot('3-coliseum-doubles');
  await play('pyramid', 'singles', 'boss'); await shot('4-pyramid');
  // the character picker
  await p.goto('http://localhost:8080/'); await p.waitForTimeout(2500);
  await p.tap('#tLook'); await p.waitForTimeout(500);
  await p.tap('#avRow-knight').catch(() => {});
  await p.waitForTimeout(4000);
  await shot('5-characters');
  await b.close();
})();
