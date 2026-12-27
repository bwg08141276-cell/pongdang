/* 모두가 함께 보는 저장소 (Firebase 무료 요금제). config.js 의 FIREBASE 가 null 이면 아무 일도 하지 않는다.

   app/studio              관리자가 쓴 모든 내용을 한 문서에. 누구나 읽고 관리자만 쓴다
   files/아이디_번호         관리자가 올린 사진·동영상·음성을 0.9MB씩 나눠 담은 것
   rooms/아티스트/replies   팬이 보낸 답장. 누구나 보낼 수 있고 관리자만 읽는다
   votes/메시지아이디        투표 수. 누가 골랐는지는 담지 않는다

   화면은 기기에 저장된 사본(C)으로 그리고, 서버 내용이 바뀌면 사본을 갈아 끼운다. */
const CLOUD = {
  on: !!FIREBASE, ready: false, F: null, db: null, auth: null, A: null,
  last: '', timer: 0, busy: false, files: {}, wanted: new Map(), counts: {}, limit: 20e6,
  SDK: 'https://www.gstatic.com/firebasejs/13.4.0/firebase-',

  /* 읽기는 SDK(약 0.7MB)를 기다리지 않고 바로 한다. 첫 화면과 사진이 빨리 뜨게 */
  async read(path) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 30000);
    try {
      const r = await fetch(`${window.__EMULATOR__ ? 'http://127.0.0.1:8080' : 'https://firestore.googleapis.com'}/v1/projects/${FIREBASE.projectId}/databases/(default)/documents/${path}`, {signal: stop.signal});
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`${path} ${r.status}`);
      return (await r.json()).fields;
    } finally { clearTimeout(t); }
  },
  async start() {
    if (!this.on) return;
    this.files = C.files || {}; this.warm();
    this.early.then(f => { if (f?.json && !this.ready && !this.last) { this.last = f.json.stringValue; this.apply(true); } });
    try {
      const [{initializeApp}, F] = await Promise.all([import(this.SDK + 'app.js'), import(this.SDK + 'firestore.js')]);
      this.app = initializeApp(FIREBASE); this.F = F; this.db = F.getFirestore(this.app);
      if (window.__EMULATOR__) F.connectFirestoreEmulator(this.db, '127.0.0.1', 8080);
      F.onSnapshot(F.doc(this.db, 'app', 'studio'), d => {
        if (d.metadata.fromCache && !d.exists()) return;                              // 아직 서버에 닿지 않음
        const json = d.data()?.json || '';
        if (this.timer || this.busy || (this.ready && json === this.last)) return;     // 내가 고치는 중이거나 내가 쓴 것
        const same = !OWNER.on && json === this.last;                                  // 먼저 읽어 둔 것과 같음
        this.last = json; if (!same) this.apply(!this.ready); this.ready = true; fillGate();
      }, () => {});
      if (OWNER.flag) await this.session();
    } catch (e) { console.error(e); if (OWNER.flag) toast('서버에 연결하지 못했어요'); }
  },

  /* ---------- 관리자 로그인 ---------- */
  async session() {
    if (this.auth) return;
    this.A = await import(this.SDK + 'auth.js'); this.auth = this.A.getAuth(this.app);
    if (window.__EMULATOR__) this.A.connectAuthEmulator(this.auth, 'http://127.0.0.1:9099', {disableWarnings: true});
    this.A.onAuthStateChanged(this.auth, u => { if (!u && OWNER.flag) { OWNER.set(false); fillGate(); } });
  },
  async login(mail, pw) {
    if (!this.F) throw new Error('offline');
    await this.session(); await this.A.signInWithEmailAndPassword(this.auth, mail, pw);
    try { await this.F.getDocFromServer(this.F.doc(this.db, 'app', 'owner')); }        // 관리자 계정만 읽을 수 있는 자리
    catch (e) { await this.A.signOut(this.auth); throw e; }
    OWNER.set(true);
  },
  async logout() { OWNER.set(false); await this.A?.signOut(this.auth); },

  /* ---------- 관리자가 쓴 내용 ---------- */
  apply(quiet) {
    if (this.last) {
      const n = JSON.parse(this.last), old = C;
      this.files = n.files || {};
      C = {...newC(), ...n, drafts: old.drafts};
      for (const id in old.posts) {                                                    // 인사는 기기마다 만들므로 남겨 둔다
        const have = new Set((C.posts[id] || []).map(p => p.id));
        (C.posts[id] ||= []).push(...old.posts[id].filter(p => p.auto && !have.has(p.id)));
      }
      DB.write('studio', C); this.warm();
    }
    refresh(quiet);
  },
  // 최근 사진은 채팅방을 열기 전에 미리 받아 둔다
  warm() {
    for (const a of subs()) for (const p of (C.posts[a.id] || []).filter(p => p.media && !p.gone && p.due <= Date.now()).sort((x, y) => y.due - x.due).slice(0, 6)) img(p.media.kind === 'image' ? p.media.id : p.media.poster);
  },
  json() {
    const {start, artists, added, posts, edits} = C, keep = {};
    for (const id in posts) keep[id] = posts[id].filter(p => p.auto ? p.edited : !p.gone);
    const body = JSON.stringify({start, artists, added, posts: keep, edits}), used = new Set(body.match(/m:[a-z0-9]+/g) || []);
    return {body, used};
  },
  changed(soon) {
    if (!this.on || !OWNER.on || !this.ready) return;
    clearTimeout(this.timer); this.timer = setTimeout(() => this.push(), soon ? 0 : 900);
  },
  async push() {
    clearTimeout(this.timer); this.timer = 0;
    if (this.busy) return this.changed();
    const F = this.F, {body, used} = this.json(), files = {}, make = () => body.replace(/}$/, `,"files":${JSON.stringify(files)}}`);
    for (const id of used) if (this.files[id]) files[id] = this.files[id];
    const drop = Object.keys(this.files).filter(id => !used.has(id)), add = [...used].filter(id => !files[id]);
    if (!add.length && !drop.length && make() === this.last) return;
    this.busy = true;
    try {
      for (const id of add) { const n = await this.upload(id); if (n) files[id] = n; }
      const json = make();
      if (new Blob([json]).size > 95e4) throw new Error('full');
      await F.setDoc(F.doc(this.db, 'app', 'studio'), {json, at: F.serverTimestamp()});
      this.last = json; const old = this.files; this.files = C.files = files; DB.write('studio', C); PUSH.ping();
      for (const id of drop) for (let k = 0; k < old[id]; k++) F.deleteDoc(F.doc(this.db, 'files', `${id.slice(2)}_${k}`)).catch(() => {});
    } catch (e) { console.error(e); toast(e.message === 'full' ? '메시지가 너무 많아요. 기록에서 오래된 것을 지워 주세요' : '모두에게 보내지 못했어요. 연결을 확인하고 다시 해 주세요'); }
    this.busy = false;
  },
  async upload(id) {
    const url = DB.url(id); if (!url) return 0;
    const blob = await (await fetch(url)).blob(), size = 9e5, n = Math.ceil(blob.size / size);
    for (let k = 0; k < n; k++) {
      if (n > 3) toast(`올리는 중 ${Math.round(k / n * 100)}%`);
      await this.F.setDoc(this.F.doc(this.db, 'files', `${id.slice(2)}_${k}`), {d: this.F.Bytes.fromUint8Array(new Uint8Array(await blob.slice(k * size, (k + 1) * size).arrayBuffer())), n, t: blob.type || 'application/octet-stream'});
    }
    return n;
  },
  // 이 기기에 없는 파일을 받아 온다. 한 번 받으면 기기에 저장되어 다시 받지 않는다
  want(id) {
    if (!this.on || !this.files[id]) return null;
    if (!this.wanted.has(id)) this.wanted.set(id, (async () => {
      const n = this.files[id], parts = []; let t = '';
      const part = async (k, left = 4) => {
        try {
          const d = await this.read(`files/${id.slice(2)}_${k}`); if (!d) throw new Error('gone');
          parts[k] = Uint8Array.from(atob(d.d.bytesValue), c => c.charCodeAt(0)); t = d.t.stringValue;
        } catch (e) {
          if (!left || e.message === 'gone') throw e;
          await new Promise(ok => setTimeout(ok, (5 - left) * 1000)); return part(k, left - 1);
        }
      };
      for (let k = 0; k < n; k += 4) await Promise.all(Array.from({length: Math.min(4, n - k)}, (_, i) => part(k + i)));
      const saved = DB.put(new Blob(parts, {type: t}), id); refresh(true); await saved.catch(() => {});      // 기기에 저장되기 전에 먼저 보여 준다
    })().catch(e => { console.error(e); if (e.message !== 'gone') setTimeout(() => { this.wanted.delete(id); refresh(true); }, 15000); throw e; }));
    const p = this.wanted.get(id); p.catch(() => {}); return p;
  },

  /* ---------- 팬 답장과 투표 ---------- */
  reply(a, x) {
    if (!this.F) return;
    const F = this.F, ref = F.doc(F.collection(this.db, 'rooms', a.id, 'replies')); x.rid = ref.id;
    F.setDoc(ref, {nick: nickOf(a.id), text: x.text || '', quote: (x.quote || '').slice(0, 100), kind: x.media?.kind || '', at: F.serverTimestamp()}).catch(e => console.error(e));
  },
  unreply(a, x) { if (x.rid && this.F) this.F.deleteDoc(this.F.doc(this.db, 'rooms', a.id, 'replies', x.rid)).catch(() => {}); },
  watchReplies(a, n, fn) {
    const F = this.F;
    return F.onSnapshot(F.query(F.collection(this.db, 'rooms', a.id, 'replies'), F.orderBy('at', 'desc'), F.limit(n)),
      s => fn(s.docs.map(d => { const v = d.data({serverTimestamps: 'estimate'}); return {...v, id: d.id, ts: stampOf(v.at.toDate())}; })), () => fn(null));
  },
  // 투표 화면을 열어 둔 동안 3초마다, 2분이 지나면 15초마다 새로 읽는다.
  // 실시간 구독은 한 표마다 보는 사람 수만큼 읽기가 들어서 사람이 몰리면 무료 한도(하루 5만 번)를 금방 넘긴다
  watchPoll(id) {
    clearInterval(this.pollTimer); if (!this.on) return;
    let n = 0; const p = UI.poll, look = () => {
      if (UI.poll !== p) return clearInterval(this.pollTimer);
      if (!document.hidden && (n < 40 || n % 5 === 0)) this.count(id);
      if (pollState(p.m.poll, null).closed) clearInterval(this.pollTimer);              // 마감되면 마지막으로 한 번만
      n++;
    };
    this.pollTimer = setInterval(look, 3000); look();
  },
  async count(id) {                                                                    // 투표 수 읽기
    const c = this.counts[id] ||= {}, k = c.sent || 0; if (c.busy) return; c.busy = true;
    try {
      const f = await this.read('votes/' + id) || {}, v = Object.fromEntries(Object.entries(f).filter(([k]) => k !== 'last').map(([k, x]) => [k, +x.integerValue || 0]));
      if (k !== (c.sent || 0) || c.voting || JSON.stringify(v) === JSON.stringify(c.v)) return;      // 읽는 사이에 내가 투표했으면 다음 번에
      c.v = v; if (UI.poll?.m.id === id) freshPoll();
    } catch {} finally { c.busy = false; }
  },
  async vote(id, from, to) {
    if (!this.F || from === to) return;
    const F = this.F, ref = F.doc(this.db, 'votes', id), step = (k, d) => F.setDoc(ref, {['o' + k]: F.increment(d), last: 'o' + k}, {merge: true});
    const c = this.counts[id] ||= {}, v = c.v = {...c.v}; c.sent = (c.sent || 0) + 1; c.voting = (c.voting || 0) + 1; v['o' + to] = (v['o' + to] || 0) + 1; if (from != null) v['o' + from] = Math.max(0, (v['o' + from] || 0) - 1);
    try { if (from != null) await step(from, -1); await step(to, 1); } catch (e) { console.error(e); } finally { c.voting--; }
  },
};
CLOUD.early = CLOUD.on ? CLOUD.read('app/studio').catch(() => null) : Promise.resolve(null);
document.addEventListener('visibilitychange', () => { if (document.hidden && CLOUD.timer) CLOUD.push(); });
