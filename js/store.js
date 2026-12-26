/* 메시지 해석, 상태 계산. 저장은 db.js 에 맡긴다 */
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const img = name => !name ? '' : /^data:/.test(name) ? name : name.startsWith('m:') ? DB.url(name) || (CLOUD.want(name), '') : `img/${name}.jpg`;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const KINDS = {image: '사진', video: '동영상', audio: '음성 메시지'};

/* ---------- 날짜 (화면에는 'YYYY-MM-DD HH:MM' 글자로 다룬다) ---------- */
const pad = n => String(n).padStart(2, '0');
const stampOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
const now = () => stampOf(new Date());
const toDate = ts => { const [y, m, d, h = 0, i = 0] = ts.split(/\D/).map(Number); return new Date(y, m - 1, d, h, i); };
const ms = ts => toDate(ts).getTime();
const clock = ts => { const [h, m] = ts.slice(11).split(':').map(Number); return `${h < 12 ? '오전' : '오후'} ${pad(h % 12 || 12)}:${pad(m)}`; };
const dateSlash = ts => ts.slice(0, 10).replaceAll('-', '/');
const DAYS = '일월화수목금토';
const dateLong = ts => { const d = toDate(ts); return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 ${DAYS[d.getDay()]}요일`; };
const listDate = ts => ts.slice(0, 10) === now().slice(0, 10) ? clock(ts) : dateSlash(ts);
const daysSince = ymd => Math.max(1, Math.round((toDate(now().slice(0, 10)) - toDate(ymd)) / 864e5) + 1);

/* ---------- data.js 의 대화 해석 ---------- */
const readPoll = lines => lines.map(o => { const x = o.trim().match(/^(.*\S)\s+(\d+)%?$/); return x ? [x[1], +x[2]] : [o.trim(), 0]; }).filter(o => o[0]);
function parseTalk(src) {
  let day = '2026-01-01', fresh = null; const list = [], ends = [];
  for (const l of (src || '').split('\n').map(x => x.trim()).filter(Boolean)) {
    if (l.startsWith('===')) { if (l.includes('새 메시지')) fresh = list.length; else ends.push(list.length); continue; }
    if (l[0] === '#') { day = l.match(/\d+/g).slice(0, 3).map(pad).join('-'); continue; }
    const [, t, line] = l.match(/^(\d+:\d+)\s+(.*)$/) || [, '00:00', l], body = line.replace(/ \/\/ /g, '\n');
    const m = {ts: `${day} ${t.padStart(5, '0')}`, text: body}, k = body.match(/^\[(사진|음성|답장|투표)\s*(.*?)\]\s*([^]*)$/);
    if (k) {
      const [, kind, arg, rest] = k; m.text = rest;
      if (kind === '사진') { const [id, w, h] = arg.split(/[ :]/); m.media = {kind: 'image', id, ...(h && {w: +w, h: +h})}; }
      if (kind === '음성') m.voice = arg;
      if (kind === '답장') m.quote = arg;
      if (kind === '투표') { const [ask, until, ...opts] = arg.split('|').map(x => x.trim()); m.poll = {ask, dur: Math.max(1, (ms(`${day} ${until}`) - ms(m.ts)) / 6e4), opts: readPoll(opts)}; }
    }
    list.push(m);
  }
  return {list, ends, fresh};
}
for (const a of BASE) {
  const t = parseTalk(a.대화);
  a.대본 = t.list; a.끝 = t.ends; a.처음 = t.ends[0] ?? t.list.length; a.새 = t.fresh ?? a.처음;
  a.옛글 = parseTalk(a.이전).list;
}

/* ---------- 상태 ----------
   S: 팬 쪽(이름, 답장, 읽은 위치, 설정)      C: 관리자 쪽(아티스트, 보낸 글, 예약, 고친 글) */
const newS = () => ({nick: '', mood: '', photo: '', rooms: {}, set: {banner: true, typing: true, size: 1}, notice: 0});
const newC = () => ({start: Date.now(), artists: {}, added: [], posts: {}, drafts: {}, edits: {}});
let S = newS(), C = newC();
const ARTISTS = [];
function loadState() {
  const s = DB.read('fan'), c = DB.read('studio');
  S = newS();
  if (s) S = {...S, ...s, set: {...S.set, ...s.set}};
  else try { const o = JSON.parse(localStorage.getItem('pongdang-4') || localStorage.getItem('pongdang-3')); if (o) S.nick = o.nick || ''; } catch {}
  C = {...newC(), ...c};
  if (!c) DB.write('studio', C);
  buildArtists();
  for (const a of ARTISTS) {                                 // 대본이 바뀐 판이면 옛 자리에 묶인 기록을 비운다. 내 답장은 남는다
    const r = S.rooms[a.id]; if (!a.판 || !r || r.판 === a.판) continue;
    Object.assign(r, {판: a.판, n: a.대본.length, read: a.대본.length, at: {}, gone: r.gone?.filter(k => k[0] === 'x') || [], votes: Object.fromEntries(Object.entries(r.votes || {}).filter(([k]) => k[0] === 'x'))});
    r.items.forEach(x => x.at = r.n);
    if (!CLOUD.on) { delete C.edits[a.id]; DB.write('studio', C); }
    save();
  }
}
const save = () => DB.write('fan', S), saveC = () => { CLOUD.changed(); return DB.write('studio', C); };
// data.js 의 사람 위에 관리자가 고친 값을 덮어쓴다
function buildArtists() {
  const blank = {직업: '', 소속: '', 소개: '', 사진: '', 배경: '', 방배경: 'plain', 성격: '', 말투: '', 인사: [], 말걸기: {횟수: 0, 말: ''}, 대본: [], 끝: [], 처음: 0, 새: 0, 옛글: []};
  const list = [...BASE, ...C.added].map(b => ({...blank, ...b, ...C.artists[b.id]})).filter(a => !a.지움)
    .map(a => a.대본숨김 ? {...a, 대본: [], 옛글: [], 끝: [], 처음: 0, 새: 0} : a);
  ARTISTS.splice(0, ARTISTS.length, ...list);
}
const artist = id => ARTISTS.find(a => a.id === id);
const setArtist = (id, v) => { C.artists[id] = {...C.artists[id], ...v}; buildArtists(); return saveC(); };
const postsOf = id => C.posts[id] ||= [];
const editOf = (a, key) => C.edits[a.id]?.[key];

/* 채팅방 하나의 기록
   n: 도착한 대본 수, read: 읽은 대본 수, at: 대본이 실제로 도착한 시각, left: 남은 답장,
   go: 첫 답장을 보냈는가. 그때부터 대본의 '조금 뒤' 메시지가 온다. 관리자가 보낸 글은 답장과 상관없이 온다
   items: 내 답장(by me)과 관리자가 보낸 글(post), gone: 내 화면에서 지운 것, since: 이 시각 뒤에 온 글만 받는다 */
const freshRoom = a => ({n: a.처음, go: false, read: a.새, at: {}, left: 3, items: [], votes: {}, gone: [], draft: '', since: 0});
const room = a => { const r = S.rooms[a.id] ||= {...freshRoom(a), 판: a.판, bg: a.방배경, sub: a.구독일 || '', fav: !!a.즐겨찾기}; r.at ||= {}; r.gone ||= []; if (r.sub && r.sub < a.구독일) r.sub = a.구독일; return r; };
const subs = () => ARTISTS.filter(a => room(a).sub);
const recos = () => ARTISTS.filter(a => !room(a).sub);
const unreadList = a => { const r = room(a); return timeline(a).filter(m => m.by === 'ar' && (m.i != null ? m.i >= r.read : m.un)); };
const unread = a => room(a).sub && !room(a).hid ? unreadList(a).length : 0;
const unreadAll = () => subs().reduce((n, a) => n + unread(a), 0);

// 지난 대화 + 대본 + 관리자가 보낸 글 + 내 답장을 도착한 순서로 합친다
function timeline(a, all) {
  const r = room(a), N = Math.min(r.n, a.대본.length), out = []; let i = 0;
  const add = m => { const e = editOf(a, m.key); if (e?.gone || (!all && r.gone.includes(m.key))) return; if (e) m = {...m, ...e}; if (m.poll?.dur) m.poll = {...m.poll, end: ms(m.ts) + m.poll.dur * 6e4}; out.push(m); };
  const script = () => { add({...a.대본[i], ts: r.at[i] || a.대본[i].ts, by: 'ar', key: 's' + i, i}); i++; };
  a.옛글.forEach((m, k) => add({...m, by: 'ar', key: 'p' + k}));
  for (const x of r.items) {
    while (i < Math.min(x.at, N)) script();
    if (!x.post) { add({...x, key: 'x' + x.id}); continue; }
    const p = postsOf(a.id).find(p => p.id === x.id);
    if (p && !p.gone) add({...p, ts: x.ts, un: x.un, by: 'ar', post: true, key: 'x' + x.id});
  }
  while (i < N) script();
  return out;
}
const lastOf = a => timeline(a).at(-1);
const stamp = (a, t = now()) => { const l = timeline(a, true).at(-1)?.ts || ''; return t < l ? l : t; };      // 시각은 앞 메시지보다 빨라지지 않는다

/* ---------- 이름 넣기: 받침에 따라 아/야, 은/는, 이/가, 을/를 ---------- */
const call = s => {
  const nick = S.nick || '햇살', c = nick.charCodeAt(nick.length - 1) - 0xAC00, ko = c >= 0 && c < 11172, end = ko && c % 28 > 0;
  const pair = {은: ['은', '는'], 는: ['은', '는'], 이: ['이', '가'], 가: ['이', '가'], 을: ['을', '를'], 를: ['을', '를']};
  return (s || '').replaceAll('{이름아}', () => nick + (ko ? end ? '아' : '야' : ''))
    .replace(/\{이름\}([은는이가을를])(?=\s|$)/g, (_, p) => nick + pair[p][end ? 0 : 1])
    .replaceAll('{이름}', () => nick);
};
const textOf = m => m.by === 'me' ? m.text || '' : call(m.text);
const preview = m => m.poll ? `[투표] ${m.poll.ask}` : m.media ? `${KINDS[m.media.kind]}${m.media.kind === 'image' ? '을' : m.media.kind === 'video' ? '을' : '를'} 보냈습니다.` : m.voice ? '음성 메시지를 보냈습니다.' : textOf(m);

/* ---------- 레벨: 가장 오래 구독한 날수로 정해진다 ---------- */
const LEVELS = [[1, 30], [50, 50], [100, 100], [200, 150], [365, 200]];      // [며칠부터, 글자 수]
const level = () => {
  const days = Math.max(1, ...subs().map(a => daysSince(room(a).sub))), i = LEVELS.findLastIndex(l => days >= l[0]);
  return {days, lv: i + 1, limit: LEVELS[i][1], from: LEVELS[i][0], next: LEVELS[i + 1]?.[0]};
};

/* ---------- 아티스트가 먼저 보내는 글 만들기 ---------- */
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(), 16777619); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); return (h ^ h >>> 13) >>> 0; };
const linesOf = s => (s || '').split('\n').map(x => x.trim()).filter(Boolean);
// 최근 사흘 안에 보냈어야 할 인사와 말 걸기를 글로 만든다. 앱을 꺼 둔 사이의 것도 다음에 열 때 도착한다
function makeAutos(a, t) {
  const posts = postsOf(a.id), old = new Set(posts.map(p => p.id)); let made = false;
  const put = (id, due, lines, seed) => {
    if (due > t || due <= Math.max(C.start, room(a).since || 0) || !lines.length || old.has(`${id}-0`)) return;
    lines[hash(seed) % lines.length].split(' / ').forEach((text, k) => old.has(`${id}-${k}`) || posts.push({id: `${id}-${k}`, due: due + k * 2500, text: text.trim(), auto: true})); made = true;
  };
  for (let d = 2; d >= 0; d--) {
    const day = new Date(t); day.setDate(day.getDate() - d); const ymd = stampOf(day).slice(0, 10);
    for (const g of a.인사) if (!g.꺼짐 && g.요일.includes(day.getDay())) { const due = ms(`${ymd} ${g.시각}`); if (due > (g.since || 0)) put(`g-${g.id}-${ymd}`, due, linesOf(g.말), ymd + a.id + g.id); }
    for (let k = 0; k < a.말걸기.횟수; k++) {                                   // 오전 11시부터 밤 10시 사이 아무 때나
      const span = 660 / a.말걸기.횟수, min = 660 + Math.floor(span * k + hash(ymd + a.id + k) % span);
      const due = ms(`${ymd} ${pad(Math.floor(min / 60))}:${pad(min % 60)}`); if (due > (a.말걸기.since || 0)) put(`t-${k}-${ymd}`, due, linesOf(a.말걸기.말), k + ymd + a.id);
    }
  }
  return made;
}
