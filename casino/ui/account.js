// Your life, kept with your Claude account as well as in this browser, so it follows you to any device and outlives a
// cleared one. The rule everywhere: never write over a life this copy of the game has not seen, and never drop one
// without keeping a copy. `local` is this browser's slot (see store.js); `db` is the page's private per-player store.
const COPIES = 10, HOURS6 = 216e5, LIMIT = 240000;
const token = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const parse = (x) => { try { const s = JSON.parse(x); return s?.v === 2 && s.who ? s : null; } catch { return null; } };

export class Account {
  constructor({ db, uid, local, about, now = Date.now, foreign = () => {}, pause = 900 }) {
    const base = `data/users/${uid}`;
    Object.assign(this, { local, about, now, foreign, pause, db, base, main: db.doc(`${base}/street`), past: db.doc(`${base}/street-lives`), state: 'ready', at: 0, seen: null, copies: null, pushing: null });
  }
  /** The document as the store itself has it: a copy from an earlier visit is no answer, because it may be out of date. */
  async read(ref) { for (let i = 0; ; i++) { const q = await ref.get(); if (!q.metadata?.fromCache) return q.exists ? q.data() : null; if (i > 5) throw new Error('offline'); await wait(this.pause); } }
  sent() { try { return JSON.parse(this.local.get('-sent')) || []; } catch { return []; } }
  /** Has this browser seen that save? Ones it sent count even if the answer never came back. */
  known(rev) { return rev === this.local.get('-rev') || this.sent().includes(rev); }
  /** Which life is the right one? none | same | push (ours is newer) | take (theirs is newer) | clash (both moved on). */
  async compare() {
    const cloud = await this.read(this.main), mine = this.local.life(); this.seen = cloud; const theirs = cloud && parse(cloud.life);
    if (!theirs) return mine ? 'push' : 'none'; if (!mine) return 'take'; if (cloud.life === mine) { this.accept(); this.local.set('-dirty', '0'); return 'same'; }
    const dirty = this.local.get('-dirty') !== '0'; if (this.known(cloud.rev)) return dirty ? 'push' : 'same'; return dirty ? 'clash' : 'take';
  }
  /** Puts the account's life in this browser. */
  take(cloud = this.seen) { this.local.adopt(cloud.life); this.local.set('-rev', cloud.rev); this.local.set('-dirty', '0'); this.at = cloud.at; this.state = 'ok'; }
  /** The player chose this browser's life over the account's: from now on that one has been seen. */
  accept() { this.local.set('-rev', this.seen.rev); }
  async list() { const q = await this.db.collection(this.base).get(); return q.docs.filter((d) => /^copy-\d+$/.test(d.id)).map((d) => ({ slot: d.id, ...d.data() })).sort((a, b) => b.at - a.at); }
  /** Keeps a life that is about to be replaced, in the oldest slot. */
  async keep(life, sum, why, at = this.now()) {
    if (!life) return; const list = this.copies ||= await this.list(); if (list.some((x) => x.life === life)) return;
    const used = new Set(list.map((x) => x.slot)), free = Array.from({ length: COPIES }, (_, i) => `copy-${i}`).find((k) => !used.has(k)), slot = free || list.at(-1).slot, doc = { life, sum, why, at };
    await this.db.doc(`${this.base}/${slot}`).set(doc); this.copies = [{ slot, ...doc }, ...list.filter((x) => x.slot !== slot)].sort((a, b) => b.at - a.at);
  }
  /** Sends this browser's life up. One at a time; asking again while one is on its way sends the newest afterwards. */
  push() { return (this.pushing ||= this.send().finally(() => { this.pushing = null; })); }
  async send() {
    const life = this.local.life(), s = parse(life); if (!s || this.local.halted()) return false; if (life.length > LIMIT) { this.state = 'big'; return false; }
    try {
      const old = await this.read(this.main); if (old && !this.known(old.rev) && old.life !== life) { this.seen = old; this.foreign(); return false; }
      const sum = this.about(s), was = old?.sum, last = (this.copies ||= await this.list())[0]?.at || 0;
      const why = !old ? '' : was.id !== sum.id ? 'left' : was.ch !== sum.ch ? 'chapter' : this.now() - last > HOURS6 ? 'time' : ''; if (why) await this.keep(old.life, was, why, old.at);
      const rev = token(), at = this.now(); this.local.set('-sent', JSON.stringify([rev, ...this.sent()].slice(0, 6))); await this.main.set({ life, sum, rev, at }); this.local.set('-rev', rev); if (this.local.life() === life) this.local.set('-dirty', '0');
      this.at = at; this.state = 'ok'; await this.graves(); return true;
    } catch (e) { this.state = e?.code === 'invalid_argument' ? 'refused' : e?.code === 'quota_exceeded' ? 'full' : 'offline'; return false; }
  }
  /** Past lives from every device, in one list. */
  async graves() {
    const a = this.local.lives(), key = JSON.stringify(a); if (this.buried === key) return; const b = (await this.read(this.past))?.list || [], all = [...a, ...b.filter((x) => !a.some((y) => y.id === x.id))].slice(0, 30), out = JSON.stringify(all);
    if (out !== JSON.stringify(b)) await this.past.set({ list: all }); this.local.setLives(all); this.buried = out;
  }
  /** Copies worth going back to. Death is still death: a life that ended is not in it, unless you only walked away. */
  async earlier() { const gone = new Set(this.local.lives().filter((x) => x.end !== 'left').map((x) => x.id)), now = this.local.life(); return (this.copies = await this.list()).filter((x) => parse(x.life) && !parse(x.life).over && !gone.has(x.sum.id) && x.life !== now); }
  /** Goes back to a copy, keeping today's life as one. */
  async restore(x) { const life = this.local.life(), s = parse(life); if (s && !s.over) await this.keep(life, this.about(s), 'before'); this.local.adopt(x.life); this.local.set('-dirty', '1'); }
  /** Hears about it when another device saves. */
  listen() { try { this.stop = this.main.onSnapshot((q) => { if (q.metadata?.fromCache || q.metadata?.hasPendingWrites || !q.exists) return; const d = q.data(); if (this.known(d.rev) || d.life === this.local.life()) return; this.seen = d; this.foreign(); }, () => { this.state = 'offline'; }); } catch { /* no live updates: every push still looks first */ } }
}

/** Signs in with the Claude account the page is open under. Null when there is none, or this page cannot keep anything. */
export async function signIn(o) {
  const use = globalThis.claude?.use; if (!use) return null; const [db, user] = await Promise.all([use('db'), use('user')]); const uid = db && user ? await user.id() : null; return uid ? new Account({ db, uid, ...o }) : null;
}
