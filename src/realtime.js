// A small Supabase Realtime client (the Phoenix channel protocol over one WebSocket):
// broadcast messages between players and presence for the matchmaking lobby.
// Public channels only; they carry game moves, nothing private.

export class Realtime {
  constructor(url, key) {
    this.url = `${url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(key)}&vsn=1.0.0`;
    this.ref = 0;
    this.chans = new Map();
    this.onclose = null;
  }

  connect() {
    return new Promise((resolve, reject) => {
      let ws;
      try { ws = new WebSocket(this.url); } catch (e) { reject(e); return; }
      this.ws = ws;
      ws.onopen = () => { this.beat = setInterval(() => this.push('phoenix', 'heartbeat', {}), 25000); resolve(); };
      ws.onerror = () => reject(new Error('Could not reach the online service. Check your connection.'));
      ws.onclose = () => { clearInterval(this.beat); this.ws = null; this.onclose?.(); };
      ws.onmessage = (e) => {
        let m; try { m = JSON.parse(e.data); } catch { return; }
        this.chans.get(m.topic)?.recv(m);
      };
    });
  }

  get open() { return this.ws?.readyState === 1; }
  push(topic, event, payload, joinRef) {
    if (!this.open) return;
    this.ws.send(JSON.stringify({ topic, event, payload, ref: String(++this.ref), join_ref: joinRef }));
  }

  /** Join a channel. presenceKey: this player's key in the channel's presence list. */
  channel(name, presenceKey) {
    const ch = new Channel(this, `realtime:${name}`, presenceKey);
    this.chans.set(ch.topic, ch);
    return ch;
  }

  close() { for (const c of this.chans.values()) c.leave(); this.ws?.close(); this.ws = null; }
}

class Channel {
  constructor(rt, topic, key) {
    this.rt = rt; this.topic = topic; this.key = key;
    this.handlers = {};
    this.state = {}; // presence: key -> latest meta
    this.joinRef = String(++rt.ref);
    rt.push(topic, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: key || '' } } }, this.joinRef);
  }

  on(event, fn) { this.handlers[event] = fn; return this; }
  send(event, payload) { this.rt.push(this.topic, 'broadcast', { type: 'broadcast', event, payload }, this.joinRef); }
  track(meta) { this.rt.push(this.topic, 'presence', { type: 'presence', event: 'track', payload: meta }, this.joinRef); }
  untrack() { this.rt.push(this.topic, 'presence', { type: 'presence', event: 'untrack' }, this.joinRef); }
  leave() {
    if (!this.rt.chans.has(this.topic)) return;
    this.rt.push(this.topic, 'phx_leave', {}, this.joinRef);
    this.rt.chans.delete(this.topic);
  }
  /** Presence as a list of { key, ...meta }. */
  people() { return Object.entries(this.state).map(([key, meta]) => ({ key, ...meta })); }

  recv(m) {
    if (m.event === 'broadcast') this.handlers[m.payload.event]?.(m.payload.payload);
    else if (m.event === 'presence_state') {
      this.state = {};
      for (const [k, v] of Object.entries(m.payload)) if (v.metas?.length) this.state[k] = v.metas[v.metas.length - 1];
      this.handlers.presence?.(this.people());
    } else if (m.event === 'presence_diff') {
      // joins first: an updated track arrives as a join of the new meta and a leave of the old one
      for (const [k, v] of Object.entries(m.payload.joins || {})) if (v.metas?.length) this.state[k] = v.metas[v.metas.length - 1];
      for (const k of Object.keys(m.payload.leaves || {})) {
        const left = m.payload.leaves[k].metas || [];
        const cur = this.state[k];
        if (cur && left.some((x) => x.phx_ref === cur.phx_ref)) { delete this.state[k]; this.handlers.left?.(k); }
      }
      this.handlers.presence?.(this.people());
    } else if (m.event === 'phx_reply' && m.payload?.status === 'error') this.handlers.error?.(m.payload.response);
  }
}
