/* pongdang 알림 서버 (Cloudflare Workers 무료 요금제)

   GET  /key      알림을 신청할 때 쓰는 공개 열쇠
   POST /sub      알림 신청 {endpoint, mute: [알림을 끈 채팅방]}      POST /unsub   신청 취소 {endpoint}
   GET  /status   신청한 기기가 있는지, 최근에 보낸 결과가 어땠는지 (주소는 보여 주지 않는다)
   POST /ping     관리자가 방금 보냈으니 확인해 달라는 신호. 누가 불러도 서버 내용만 다시 읽으므로 가짜 알림은 보낼 수 없다
   GET  /latest   최근에 도착한 메시지. 알림을 받은 휴대폰이 읽어서 몇 개가 왔는지 확인한다

   푸시에는 내용을 담지 않는다. "새 글이 있다"만 알리고 휴대폰이 /latest 를 읽는다.
   열쇠는 처음 켜질 때 스스로 만들어 안에 보관하므로 따로 적어 넣을 비밀 값이 없다.
   신청한 사람의 이름은 저장하지 않는다. 휴대폰 회사가 준 알림 주소만 저장한다. */
import {DurableObject} from 'cloudflare:workers';
import {BASE, SITE, autosOf, briefOf, openOf} from './app.gen.js';

const ORIGIN = new URL(SITE).origin;
const PUSH_HOST = /^([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const BATCH = 40;                    // 무료 요금제는 한 번에 바깥 주소 50곳까지만 부를 수 있다
const FRESH = 10 * 6e4;              // 이보다 오래된 글은 뒤늦게 알리지 않는다
const LIMIT = 20000;                 // 신청할 수 있는 최대 기기 수

export default {
  async fetch(req, env) {
    const cors = {'access-control-allow-origin': env.ORIGIN || ORIGIN, 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', 'cache-control': 'no-store'};
    if (req.method === 'OPTIONS') return new Response(null, {headers: cors});
    const bell = env.BELL.get(env.BELL.idFromName('main')), path = `${req.method} ${new URL(req.url).pathname}`;
    const json = (v, status = 200) => Response.json(v, {status, headers: cors});
    try {
      if (path === 'GET /') return json({ok: true, app: 'pongdang-push'});
      if (path === 'GET /key') return json({key: await bell.publicKey()});
      if (path === 'GET /latest') return json(await bell.latest());
      if (path === 'GET /status') return json(await bell.status());
      if (path === 'POST /ping') { await bell.check(); return json({ok: true}); }
      if (path === 'POST /sub' || path === 'POST /unsub') {
        const {endpoint, mute} = JSON.parse((await req.text()).slice(0, 3000)), u = URL.parse(endpoint);
        if (u?.protocol !== 'https:' || u.port || !PUSH_HOST.test(u.hostname) || endpoint.length > 2000) return json({error: 'endpoint'}, 400);
        return json(path === 'POST /sub' ? await bell.add(endpoint, Array.isArray(mute) ? mute.filter(x => /^[\w-]{1,40}$/.test(x)).slice(0, 30) : []) : await bell.remove(endpoint));
      }
      return json({error: 'not found'}, 404);
    } catch (e) { console.error(e); return json({error: 'server'}, 500); }
  },
  async scheduled(_, env) { await env.BELL.get(env.BELL.idFromName('main')).check(); },      // 1분마다. 신호를 놓쳐도 여기서 잡는다
};

const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const text64 = v => b64(new TextEncoder().encode(JSON.stringify(v)));

export class Bell extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.raw = null; this.studio = null; this.read = 0; this.keys = null;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS subs (n INTEGER PRIMARY KEY AUTOINCREMENT, endpoint TEXT UNIQUE NOT NULL);
      CREATE TABLE IF NOT EXISTS told (id TEXT PRIMARY KEY, due INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS memo (k TEXT PRIMARY KEY, v TEXT NOT NULL);`);
    if (!this.sql.exec('PRAGMA table_info(subs)').toArray().some(c => c.name === 'mute')) this.sql.exec("ALTER TABLE subs ADD COLUMN mute TEXT NOT NULL DEFAULT '[]'");
  }
  get(k) { const r = this.sql.exec('SELECT v FROM memo WHERE k = ?', k).toArray()[0]; return r ? JSON.parse(r.v) : null; }
  set(k, v) { this.sql.exec('INSERT OR REPLACE INTO memo VALUES (?, ?)', k, JSON.stringify(v)); }

  /* ---------- 열쇠 ---------- */
  async load() {
    return this.keys ||= this.ctx.blockConcurrencyWhile(async () => {
      let k = this.get('keys');
      if (!k) {
        const pair = await crypto.subtle.generateKey({name: 'ECDSA', namedCurve: 'P-256'}, true, ['sign', 'verify']);
        k = {pub: b64(await crypto.subtle.exportKey('raw', pair.publicKey)), jwk: await crypto.subtle.exportKey('jwk', pair.privateKey)}; this.set('keys', k);
      }
      return {pub: k.pub, key: await crypto.subtle.importKey('jwk', k.jwk, {name: 'ECDSA', namedCurve: 'P-256'}, false, ['sign'])};
    });
  }
  async publicKey() { return (await this.load()).pub; }
  // 애플은 증명서를 한 시간에 한 번보다 자주 바꾸지 말라고 한다. 12시간짜리를 만들어 11시간 쓴다
  async pass(origin) {
    const old = this.get('pass ' + origin), t = Math.floor(Date.now() / 1000);
    if (old && old.exp - t > 3600) return old.auth;
    const {pub, key} = await this.load(), exp = t + 43200, body = `${text64({typ: 'JWT', alg: 'ES256'})}.${text64({aud: origin, exp, sub: SITE})}`;
    const auth = `vapid t=${body}.${b64(await crypto.subtle.sign({name: 'ECDSA', hash: 'SHA-256'}, key, new TextEncoder().encode(body)))}, k=${pub}`;
    this.set('pass ' + origin, {auth, exp}); return auth;
  }

  /* ---------- 신청 ---------- */
  async add(endpoint, mute = []) {
    const off = JSON.stringify(mute);
    if (this.sql.exec('SELECT 1 FROM subs WHERE endpoint = ?', endpoint).toArray().length) { this.sql.exec('UPDATE subs SET mute = ? WHERE endpoint = ?', off, endpoint); return {ok: true}; }
    if (this.sql.exec('SELECT COUNT(*) AS c FROM subs').one().c >= LIMIT) return {error: 'full'};
    this.sql.exec('INSERT INTO subs (endpoint, mute) VALUES (?, ?)', endpoint, off);
    return {ok: await this.send(endpoint), first: true};                                    // 잘 도착하는지 바로 한 번 보내 본다
  }
  async status() { return {now: Date.now(), devices: this.sql.exec('SELECT COUNT(*) AS c FROM subs').one().c ? 'yes' : 'none', waves: this.get('waves') || [], results: this.get('results') || [], next: await this.ctx.storage.getAlarm(), rooms: BASE.map(a => ({id: a.id, open: openOf(a) <= Date.now()}))}; }
  // 결과는 휴대폰 회사와 응답 번호만 남긴다
  note(host, status, why = '') { this.set('results', [...this.get('results') || [], {t: Date.now(), host, status, why: String(why).slice(0, 120)}].slice(-12)); }
  async remove(endpoint) { this.sql.exec('DELETE FROM subs WHERE endpoint = ?', endpoint); return {ok: true}; }

  /* ---------- 새 글 찾기 ---------- */
  async fetchStudio() {
    return this.reading ||= this.pull().finally(() => { this.reading = null; });
  }
  async pull() {
    const rest = this.read + 3000 - Date.now(); if (rest > 0) await new Promise(ok => setTimeout(ok, rest));      // 신호가 몰려도 3초에 한 번만 읽는다
    this.read = Date.now();
    const r = await fetch(this.env.STUDIO, {signal: AbortSignal.timeout(10000)});
    if (!r.ok) throw new Error('studio ' + r.status);
    const raw = (await r.json()).fields?.json?.stringValue || '{}';
    if (raw !== this.raw) { this.studio = JSON.parse(raw); this.raw = raw; }
  }
  // 앱(store.js)과 같은 방법으로 관리자가 보낸 글, 예약, 인사를 시각 순서로 모은다
  posts(t) {
    const c = this.studio || {}, out = [];
    for (const base of [...BASE, ...(c.added || [])]) {
      const a = {...base, ...c.artists?.[base.id]}, mine = c.posts?.[a.id] || [], have = new Set(mine.map(p => p.id));
      if (a.지움) continue;
      const pre = a.id === BASE[0].id ? '' : a.id + '.';                                    // 인사 아이디는 사람마다 같을 수 있다
      const autos = autosOf(a, t).filter(g => g[0].due > (c.start || 0) && !have.has(g[0].id)).flat().filter(p => !have.has(p.id));
      for (const p of [...mine, ...autos]) {
        const m = {...p, ...c.edits?.[a.id]?.['x' + p.id]};
        if (!m.gone && p.due >= openOf(a)) out.push({id: pre + p.id, due: p.due, room: a.id, name: a.이름, face: /^[\w-]+$/.test(a.사진 || '') ? a.사진 : '', text: briefOf(m)});
      }
    }
    return out.sort((x, y) => x.due - y.due);
  }
  async latest() {
    if (!this.studio) await this.fetchStudio();
    const t = Date.now(); return {now: t, list: this.posts(t).filter(p => p.due <= t && p.due > t - 864e5).slice(-20)};
  }
  async check() {
    await this.fetchStudio(); this.look(); await this.next();
  }
  // 때가 된 글 가운데 아직 알리지 않은 것이 있으면 모두에게 알리기 시작한다
  look() {
    const t = Date.now(), rooms = new Set();
    for (const p of this.posts(t)) {
      if (p.due > t || p.due < t - 2 * 864e5) continue;
      if (this.sql.exec('INSERT OR IGNORE INTO told VALUES (?, ?)', p.id, p.due).rowsWritten && p.due > t - FRESH) rooms.add(p.room);
    }
    this.sql.exec('DELETE FROM told WHERE due < ?', t - 3 * 864e5);
    if (!rooms.size) return;
    this.set('waves', [...this.get('waves') || [], t].slice(-5));
    if (this.get('at') == null) { this.set('at', 0); this.set('rooms', [...rooms]); }
    else this.set('again', [...new Set([...this.get('again') || [], ...rooms])]);            // 보내는 중에 또 왔으면 끝난 뒤 한 바퀴 더
  }
  async next() {
    const t = Date.now(), wait = this.get('at') != null ? t : this.posts(t).find(p => p.due > t)?.due;
    if (wait) await this.ctx.storage.setAlarm(wait); else await this.ctx.storage.deleteAlarm();
  }
  async alarm() {
    if (!this.studio) await this.fetchStudio();
    this.look();
    const at = this.get('at');
    if (at != null) {
      const rows = this.sql.exec('SELECT n, endpoint, mute FROM subs WHERE n > ? ORDER BY n LIMIT ?', at, BATCH).toArray();
      const rooms = this.get('rooms'), heard = r => { const off = JSON.parse(r.mute); return !rooms || rooms.some(x => !off.includes(x)); };      // 새 글이 모두 꺼 둔 방의 것이면 건너뛴다
      // 다음 자리를 먼저 적어 둔다. 중간에 멈춰도 같은 사람에게 두 번 가지 않는다
      if (rows.length === BATCH) this.set('at', rows.at(-1).n);
      else { this.sql.exec("DELETE FROM memo WHERE k = 'at'"); const more = this.get('again'); if (more) { this.set('at', 0); this.set('rooms', more === true ? null : more); this.set('again', false); } }
      await Promise.all(rows.filter(heard).map(r => this.send(r.endpoint)));
    }
    await this.next();
  }
  async send(endpoint) {
    const host = new URL(endpoint).hostname.split('.').slice(-2).join('.');
    try {
      const r = await fetch(endpoint, {method: 'POST', headers: {authorization: await this.pass(new URL(endpoint).origin), ttl: '86400', urgency: 'high', 'content-length': '0'}, signal: AbortSignal.timeout(10000)});
      if (r.status === 404 || r.status === 410) this.sql.exec('DELETE FROM subs WHERE endpoint = ?', endpoint);      // 앱을 지웠거나 알림을 끈 기기
      this.note(host, r.status, r.ok ? '' : await r.text());
      return r.ok;
    } catch (e) { this.note(host, 0, e.message); return false; }
  }
}
