// Cloud profile, saves and leaderboard on Supabase. No SDK: plain fetch to the
// project's Auth and REST endpoints. Everything is optional: the game is fully
// playable offline, and nothing is sent until the player picks a name.
//
// Tables (see supabase/pickleball.sql): pb_players (public name and leaderboard
// numbers) and pb_saves (private save, one per player). Row-level security lets
// each player write only their own rows; online ratings are server-only.

export const SUPA = 'https://yadkdkhfbwabkqapoapk.supabase.co';
// a publishable key: safe to ship in the page (access is decided by row-level security)
export const KEY = 'sb_publishable_kOdCcsJWitvDiU4CFO6HYA_iK4EoMqq';
const SESSION = 'pb-cloud';
const STATS = 'pb-stats';

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

let session = read(SESSION, null);
let me = null; // this player's pb_players row, once known
let syncing = null, again = false;

async function call(path, { method = 'GET', body, auth = true, prefer } = {}) {
  const h = { apikey: KEY, 'content-type': 'application/json' };
  if (auth && session?.access_token) h.authorization = `Bearer ${session.access_token}`;
  if (prefer) h.prefer = prefer;
  const r = await fetch(SUPA + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  const data = text ? JSON.parse(text) : null;
  if (!r.ok) {
    const msg = data?.msg || data?.message || data?.error_description || data?.error || `HTTP ${r.status}`;
    const e = new Error(msg); e.status = r.status; e.code = data?.code || data?.error_code; throw e;
  }
  return data;
}

function keep(s) {
  session = { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600), uid: s.user?.id || session?.uid };
  write(SESSION, session);
}

/** A valid session: refresh it if it's about to expire, or start a guest one. */
async function ensure() {
  if (session?.access_token && session.expires_at > Date.now() / 1000 + 60) return;
  if (session?.refresh_token) {
    try { keep(await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: session.refresh_token }, auth: false })); return; }
    catch (e) { if (e.status && e.status < 500) { session = null; write(SESSION, null); } else throw e; }
  }
  // a guest account: no email or password, tied to this device
  keep(await call('/auth/v1/signup', { method: 'POST', body: { data: {}, gotrue_meta_security: {} }, auth: false }));
}

/** Local progress, in the shape the cloud save stores. */
function localSave() {
  return {
    career: read('pb-career', {}).beaten || 0,
    drills: read('pb-drills', {}),
    stats: read(STATS, { wins: 0, losses: 0 }),
  };
}

/** Best of both: progress only ever goes up, whichever device it was made on. */
function merge(a, b) {
  const drills = { ...a.drills };
  for (const [k, v] of Object.entries(b.drills || {})) drills[k] = Math.max(drills[k] || 0, v || 0);
  return {
    career: Math.max(a.career || 0, b.career || 0),
    drills,
    stats: { wins: Math.max(a.stats?.wins || 0, b.stats?.wins || 0), losses: Math.max(a.stats?.losses || 0, b.stats?.losses || 0) },
  };
}

function applyLocal(s) {
  const c = read('pb-career', {});
  write('pb-career', { ...c, beaten: Math.min(8, s.career) });
  write('pb-drills', s.drills);
  write(STATS, s.stats);
}

const totalStars = (d) => Math.min(15, Object.values(d || {}).reduce((a, b) => a + (b || 0), 0));
const nice = (e) => (/anonymous/i.test(e.message) ? 'Guest sign-in is turned off on the server.'
  : e.code === '23505' ? 'That name is taken. Try another.'
  : e.code === '23514' && /clean/.test(e.message) ? 'That name isn\'t allowed. Pick another.'
  : e.code === '23514' ? 'Names are 3 to 16 letters, numbers, spaces, dots, dashes or underscores.'
  : e instanceof TypeError ? 'Can\'t reach the server. Check your connection.' : e.message);

export const cloud = {
  /** This player's public row, or null until they've picked a name. */
  get me() { return me; },
  get named() { return !!me || !!read(SESSION, null)?.named; },

  /** On start-up: if this device already has a profile, load it and sync quietly. */
  async start() {
    if (!session?.named) return null;
    try { await this.sync(); } catch {}
    return me;
  },

  /** Pick or change the player's name. Creates the guest account the first time. */
  async setName(name, avatar = 'pro') {
    name = name.trim();
    try {
      await ensure();
      const uid = session.uid;
      const upd = await call(`/rest/v1/pb_players?id=eq.${uid}`, { method: 'PATCH', body: { name, avatar }, prefer: 'return=representation' });
      if (upd?.length) me = upd[0];
      else me = (await call('/rest/v1/pb_players', { method: 'POST', body: { id: uid, name, avatar }, prefer: 'return=representation' }))[0];
      session.named = true; write(SESSION, session);
      await this.sync();
      return { ok: true, me };
    } catch (e) { return { ok: false, error: nice(e) }; }
  },

  /** Ranked online: report a finished match. { ok, applied, disputed, rating, delta } */
  async reportResult(matchId, oppId, won) {
    try {
      await ensure();
      const r = await call('/rest/v1/rpc/pb_report_result', { method: 'POST', body: { p_match: matchId, p_opp: oppId, p_won: won } });
      if (r?.applied && r.rating != null && me) { me.rating = r.rating; }
      return { ok: true, ...r };
    } catch (e) { return { ok: false, error: nice(e) }; }
  },

  hasSession() { return !!session?.access_token; },

  /** Report another player (once each). reason: name | cheating | quitting | other. */
  async report(id, reason, note = '') {
    try {
      if (!session?.named) return { ok: false, error: 'Pick a player name first, so reports can\'t be anonymous spam.' };
      await ensure();
      await call('/rest/v1/pb_reports', { method: 'POST', body: { reported: id, reason, note: note.slice(0, 300) } });
      return { ok: true };
    } catch (e) { return { ok: false, error: e.code === '23505' ? 'You already reported this player.' : nice(e) }; }
  },

  /** Players this device has blocked: hidden from leaderboards and never matched online. */
  blocked() { return new Set(read('pb-blocked', [])); },
  block(id) { const b = this.blocked(); b.add(id); write('pb-blocked', [...b]); },
  unblockAll() { write('pb-blocked', []); },

  /** Delete this player's account and everything the cloud holds for them (App Store 5.1.1(v)). */
  async deleteAccount() {
    try {
      if (session?.access_token) { await ensure(); await call('/rest/v1/rpc/pb_delete_me', { method: 'POST', body: {} }); }
      session = null; me = null; write(SESSION, null);
      this.onChange?.();
      return { ok: true };
    } catch (e) { return { ok: false, error: nice(e) }; }
  },

  /** A fresh session token, to prove who this player is to the match server (null without a profile). */
  async token() {
    if (!session?.named) return null;
    try { await ensure(); return session.access_token; } catch { return null; }
  },

  /** Count a finished CPU match (quick match or career). */
  recordCpu(won) {
    const s = read(STATS, { wins: 0, losses: 0 });
    if (won) s.wins++; else s.losses++;
    write(STATS, s);
    this.sync();
  },

  /** Merge this device's progress with the cloud save and update the leaderboard numbers. */
  async sync() {
    if (!session?.named) return;
    if (syncing) { again = true; return syncing; }
    syncing = (async () => {
      try {
        await ensure();
        const uid = session.uid;
        const rows = await call(`/rest/v1/pb_saves?player_id=eq.${uid}&select=data`);
        const merged = merge(localSave(), rows?.[0]?.data || {});
        applyLocal(merged);
        if (rows?.length) await call(`/rest/v1/pb_saves?player_id=eq.${uid}`, { method: 'PATCH', body: { data: merged } });
        else await call('/rest/v1/pb_saves', { method: 'POST', body: { player_id: uid, data: merged } });
        const pub = { career_beaten: merged.career, drill_stars: totalStars(merged.drills), cpu_wins: merged.stats.wins, cpu_losses: merged.stats.losses };
        const up = await call(`/rest/v1/pb_players?id=eq.${uid}`, { method: 'PATCH', body: pub, prefer: 'return=representation' });
        if (up?.length) me = up[0];
        this.onChange?.();
      } finally {
        syncing = null;
        if (again) { again = false; this.sync().catch(() => {}); }
      }
    })();
    return syncing.catch(() => {});
  },

  /** Top players. kind: 'tour' (career, then drill stars, then CPU wins) or 'ranked' (online rating). */
  async leaderboard(kind = 'tour') {
    const order = kind === 'ranked' ? 'rating.desc,ranked_wins.desc' : 'career_beaten.desc,drill_stars.desc,cpu_wins.desc,created_at.asc';
    const filter = '&flagged=eq.false' + (kind === 'ranked' ? `&season=eq.${new Date().toISOString().slice(0, 7)}&or=(ranked_wins.gt.0,ranked_losses.gt.0)` : '');
    try {
      const rows = await call(`/rest/v1/pb_players?select=id,name,avatar,career_beaten,drill_stars,cpu_wins,rating,ranked_wins,ranked_losses&order=${order}${filter}&limit=50`, { auth: false });
      return { ok: true, rows };
    } catch (e) { return { ok: false, error: nice(e) }; }
  },
};
