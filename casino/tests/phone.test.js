import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../engine/life.js';
import * as N from '../engine/social.js';
import * as D from '../engine/dating.js';
import * as G from '../engine/goods.js';
import { level } from '../engine/empire.js';

const life = (seed = 5, cash = 5000) => { const t = L.newLife(seed, { name: 'V' }); t.clean = cash; t.quit = true; return t; };

test('social: one post a day, repeats and fakery cost reach, and the trend pays', () => {
  const s = life(), t = N.trending(s), plain = Object.keys(N.KINDS).find((k) => k !== t); assert.ok(N.pull(s, t) / N.KINDS[t].x > N.pull(s, plain) / N.KINDS[plain].x);
  const r = N.share(s, 'life', 0); assert.ok(r.gain > 0); assert.equal(s.page.posts[0].text, N.captions(s, 'life')[0]); assert.throws(() => N.share(s, 'joke', 0), /One post/);
  assert.equal(N.comments(s).length, 3); N.reply(s, 0, 'nice'); assert.throws(() => N.reply(s, 0, 'nice'), /already/); N.reply(s, 1, 'sharp');
  s.day++; assert.equal(N.comments(s).length, 0); while (N.trending(s) === 'life') s.day++; const one = N.pull(s, 'life'); s.net.run = 3; assert.ok(N.pull(s, 'life') < one); assert.throws(() => N.share(s, 'love', 0), /nothing like/);
});
test('social: going live, adverts and likes each have a limit', () => {
  const s = life(); assert.match(N.noLive(s), /Needs/); s.page.followers = 5000; const was = s.clean; N.goLive(s); assert.ok(s.clean > was); assert.match(N.noLive(s), /Once/);
  const a = N.advert(s), real = s.net.real; assert.ok(a.pay > 0); N.answerAd(s, true); assert.ok(s.net.real < real); assert.equal(N.advert(s), null);
  const w = N.wall(s); if (w.length) { const p = s.people[w[0].id].trust; N.like(s, w[0].id); N.like(s, w[0].id); assert.ok(s.people[w[0].id].trust - p < 1.5); }
});
test('dating: closed to nobodies and the taken; talking well leads to a partner', () => {
  const s = life(); s.into = 'any'; assert.match(D.shut(s), /nobody/); assert.throws(() => D.swipe(s, true)); s.things = ['suit', 'diver', 'coupe']; assert.ok(level(s) >= 1); s.mood = 90; s.skill.charm = 10;
  let m = null; for (let d = 0; d < 20 && !m; d++) { while (D.next(s) && !m) m = D.swipe(s, true); if (!m) s.day++; } assert.ok(m, 'someone liked you back');
  assert.match(D.noDate(s, m), /Talk/); for (let d = 0; d < 6 && m.heat < D.READY; d++) { while (D.texts(s, m)) D.chat(s, m.id, D.VIBES[m.vibe][1]); assert.throws(() => D.chat(s, m.id, 'ask'), /keen/); s.day++; }
  assert.ok(m.heat >= D.READY); let r = null; s.clean = 1e5; assert.equal(D.noDate(s, m), ''); r = D.firstDate(s, m.id); if (r.ok) { assert.equal(s.partner.name, m.name); assert.match(D.shut(s), /seeing/); } else assert.equal(s.partner, null); assert.ok(s.clean < 1e5);
});
test('dating: the wrong tone cools it, and they leave', () => { const s = life(); s.things = ['suit', 'diver', 'coupe']; s.skill.charm = 0; D.book(s).list = [{ id: 1, vibe: 'dry', name: 'Q', heat: 20, sent: 0, day: 0, at: s.day }]; assert.equal(D.chat(s, 1, 'bold').gone, true); assert.equal(s.dates.list.length, 0); });
test('delivery: a fifth more than the shop, and supper once a day', () => { const s = life(); G.orderIn(s, 'lamp'); assert.ok(G.own(s, 'lamp')); assert.equal(s.clean, 5000 - G.dropCost('lamp')); G.eatIn(s, 'pizza'); assert.throws(() => G.eatIn(s, 'noodles'), /eaten/); });
