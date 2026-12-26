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

  async start() {
    if (!this.on) return;
    try {
      const [{initializeApp}, F] = await Promise.all([import(this.SDK + 'app.js'), import(this.SDK + 'firestore.js')]);
      this.app = initializeApp(FIREBASE); this.F = F; this.db = F.getFirestore(this.app);
      if (window.__EMULATOR__) F.connectFirestoreEmulator(this.db, '127.0.0.1', 8080);
      F.onSnapshot(F.doc(this.db, 'app', 'studio'), d => {
        if (d.metadata.fromCache && !d.exists()) return;                              // 아직 서버에 닿지 않음
        const json = d.data()?.json || '';
        if (this.timer || this.busy || (this.ready && json === this.last)) return;     // 내가 고치는 중이거나 내가 쓴 것
        this.last = json; this.apply(!this.ready); this.ready = true; fillGate();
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
      DB.write('studio', C);
    }
    refresh(quiet);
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
      this.last = json; const old = this.files; this.files = files;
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
      const parts = []; let t = '';
      for (let k = 0; k < this.files[id]; k++) { const d = (await this.F.getDoc(this.F.doc(this.db, 'files', `${id.slice(2)}_${k}`))).data(); parts.push(d.d.toUint8Array()); t = d.t; }
      await DB.put(new Blob(parts, {type: t}), id); refresh(true);
    })().catch(e => { console.error(e); setTimeout(() => this.wanted.delete(id), 15000); throw e; }));
    const p = this.wanted.get(id); p.catch(() => {}); return p;
  },

  /* ---------- 팬 답장과 투표 ---------- */
  reply(a, x) {
    if (!this.F) return;
    const F = this.F, ref = F.doc(F.collection(this.db, 'rooms', a.id, 'replies')); x.rid = ref.id;
    F.setDoc(ref, {nick: S.nick, text: x.text || '', quote: (x.quote || '').slice(0, 100), kind: x.media?.kind || '', at: F.serverTimestamp()}).catch(e => console.error(e));
  },
  unreply(a, x) { if (x.rid && this.F) this.F.deleteDoc(this.F.doc(this.db, 'rooms', a.id, 'replies', x.rid)).catch(() => {}); },
  watchReplies(a, n, fn) {
    const F = this.F;
    return F.onSnapshot(F.query(F.collection(this.db, 'rooms', a.id, 'replies'), F.orderBy('at', 'desc'), F.limit(n)),
      s => fn(s.docs.map(d => { const v = d.data({serverTimestamps: 'estimate'}); return {...v, id: d.id, ts: stampOf(v.at.toDate())}; })), () => fn(null));
  },
  async count(id) {                                                                    // 투표 수 읽기
    if (!this.F || Date.now() - (this.counts[id]?.t || 0) < 1e4) return;
    this.counts[id] = {...this.counts[id], t: Date.now()};
    try { const d = await this.F.getDoc(this.F.doc(this.db, 'votes', id)); this.counts[id].v = d.data() || {}; if (UI.poll) drawPoll(); } catch {}
  },
  async vote(id, from, to) {
    if (!this.F || from === to) return;
    const F = this.F, ref = F.doc(this.db, 'votes', id), step = (k, d) => F.setDoc(ref, {['o' + k]: F.increment(d), last: 'o' + k}, {merge: true});
    const v = (this.counts[id] ||= {}).v ||= {}; v['o' + to] = (v['o' + to] || 0) + 1; if (from != null) v['o' + from] = Math.max(0, (v['o' + from] || 0) - 1);
    try { if (from != null) await step(from, -1); await step(to, 1); } catch (e) { console.error(e); }
  },
};
document.addEventListener('visibilitychange', () => { if (document.hidden && CLOUD.timer) CLOUD.push(); });
