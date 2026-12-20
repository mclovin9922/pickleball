// Captures App Store screenshots (2796x1290, iPhone 6.7"/6.9" landscape).
// Run `npm start` in another terminal first, then: node store/screenshots.cjs
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 932, height: 430 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const shot = (n) => p.screenshot({ path: path.join(__dirname, 'screenshots', `${n}.png`) });
  await p.goto('http://localhost:8080/');
  await p.waitForTimeout(1500);
  await shot('1-menu');
  await p.tap('#go');
  await p.addStyleTag({ content: '#toast{display:none}' });
  await p.evaluate(() => { const g = window.__game; g.server = 'human'; g.score = { human: 9, ai: 8 }; g.games = { human: 1, ai: 1 }; g.setupServe(); });
  await p.waitForTimeout(900);
  await shot('2-match-point');
  // let the CPU rally against a scripted human for a mid-rally frame
  await p.evaluate(() => {
    const g = window.__game; g.server = 'ai'; g.setupServe();
    g.toast = null; g.hud.toast = () => {};
    g.human.place(0.8, 4.4);
  });
  for (let i = 0; i < 40; i++) {
    await p.waitForTimeout(60);
    const r = await p.evaluate(() => { const g = window.__game; return g.state === 'rally' && g.rally.shots === 1 && g.ball.p.z > -1 ? 1 : 0; });
    if (r) break;
  }
  await shot('3-rally');
  await b.close();
})();
