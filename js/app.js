/* 버튼 동작, 화면 이동, 메시지 도착 */
const UI = {find: false, q: '', edit: false, pick: new Set(), fold: false, typing: '', voice: new Set(), asArtist: false, quote: '', mark: '', win: 20, pos: {}, poll: null, month: '', day: null, jump: '', until: 10, atab: 'send'};
const app = $('#app'), home = $('#home'), layer = $('#layer'), pagesEl = $('#pages');
const player = new Audio();
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const applySize = () => app.style.setProperty('--fs', ['14px', '15px', '17px'][S.set.size]);

/* ---------- 화면 이동 ----------
   탭: #friends #chats #more   그 위에 쌓이는 화면: #chat-아이디 #artist-아이디 #back-아이디 #store 등 */
let tab = 'chats', open = null, trail = [];               // open: 지금 위에 올라온 화면 {name, a, el}
const go = hash => { location.hash = hash; };
const parse = h => { const [name, id] = h.replace('#', '').split('-'); return PAGES[name] && (!PAGES[name].length || artist(id)) && (name !== 'cal' || (UI.month ||= now().slice(0, 7))) ? {name, a: artist(id)} : TABS[name] ? {tab: name} : {tab}; };
function back() { trail.length > 1 ? history.back() : go(open?.name === 'cal' ? `chat-${open.a.id}` : open?.a ? 'chats' : tab); }

function route() {
  const hash = location.hash, pop = trail.at(-2) === hash;
  pop ? trail.pop() : trail.at(-1) !== hash && trail.push(hash);
  closeLayer(); banner();
  const to = S.nick ? parse(hash) : {name: 'hello'};
  leaveRoom();
  if (to.tab) {
    if (to.tab !== tab) { UI.find = UI.edit = false; UI.q = ''; UI.pick.clear(); }
    tab = to.tab; drawHome();
    slideOut(open?.el); open = null; app.classList.remove('covered', 'wide');
    return;
  }
  if (to.name === 'chat' && !room(to.a).sub) return go(`artist-${to.a.id}`);
  if (to.name === 'studio' && !OWNER.on) return go('admin');
  const old = open?.el, el = document.createElement('section');
  open = {...to, el}; fill();
  if (to.name === 'chat' && old?.classList.contains('room')) { old.remove(); pagesEl.append(el); }      // 방에서 다른 방으로 바로 갈 때. 같은 id가 두 벌이면 새 방이 비어 보인다
  else if (pop && old) { pagesEl.prepend(el); slideOut(old); }
  else { pagesEl.append(el); if (!calm && trail.length > 1) el.classList.add('in'); if (old) setTimeout(() => old.remove(), calm ? 0 : 340); }
  app.classList.add('covered');
  if (to.name === 'chat') enterRoom();
  if (to.name === 'admin' || to.name === 'studio') app.classList.add('wide'); else app.classList.remove('wide');
  if (to.name === 'notice') { S.notice = NOTICES.length; save(); }
}
function slideOut(el) { if (!el) return; el.classList.remove('in'); el.classList.add('out'); setTimeout(() => el.remove(), calm ? 0 : 300); }
function fill() {                                          // 지금 화면의 내용을 (다시) 그린다
  const p = PAGES[open.name](open.a), at = $('.scroll', open.el)?.scrollTop || 0;
  open.el.className = `page ${p.cls || ''} ${open.el.classList.contains('in') ? 'in' : ''}`; open.el.style.cssText = p.style || ''; open.el.innerHTML = p.html;
  if ($('.scroll', open.el)) $('.scroll', open.el).scrollTop = at;
}
function drawHome() { const el = $('#tabBody'); if (el) UI.pos['tab-' + home.dataset.tab] = el.scrollTop; home.innerHTML = homeHtml(tab); home.dataset.tab = tab; $('#tabBody').scrollTop = UI.pos['tab-' + tab] || 0; }

/* ---------- 채팅방 ---------- */
const inRoom = a => open?.name === 'chat' && (!a || open.a.id === a.id);
function enterRoom() {
  const a = open.a, r = room(a);
  const fresh = unreadList(a), back = !fresh.length && UI.pos[a.id];
  r.hid = false; UI.mark = fresh[0]?.key || ''; UI.win = Math.max(20, back?.win || fresh.length + 8); r.read = open.a.대본.length; r.items.forEach(x => delete x.un); save();
  UI.asArtist = false; UI.quote = ''; UI.voice.clear(); UI.hits = null;
  $('#text').value = r.draft; roomBar(); composer(); drawLog(true); drawHome();
  if (UI.jump) {                                          // 달력에서 고른 사진 자리로
    const all = timeline(a), i = all.findIndex(m => m.key === UI.jump), key = UI.jump; UI.jump = '';
    if (i >= 0) { UI.win = Math.max(UI.win, all.length - i + 6); drawLog(); $(`[data-key="${key}"]`, $('#log')).scrollIntoView({block: 'center'}); $('#toEnd').classList.remove('off'); }
  } else if (back) $('#log').scrollTop = $('#log').scrollHeight - back.up;
  else if (UI.mark) {                                     // 안 읽은 것이 한 화면을 넘으면 첫 줄부터
    const l = $('#log'), y = $('.mark', l)?.offsetTop - 100; if (y < l.scrollTop) { l.scrollTop = y; $('#toEnd').classList.remove('off'); }
  }
}
function leaveRoom() {
  if (inRoom() && $('#log')) { const l = $('#log'), r = room(open.a); UI.pos[open.a.id] = far(l) > 90 ? {win: UI.win, up: l.scrollHeight - l.scrollTop} : null; r.read = open.a.대본.length; r.items.forEach(x => delete x.un); }
  UI.typing = ''; UI.hits = null; player.pause(); stopFans();
}
const far = l => l.scrollHeight - l.scrollTop - l.clientHeight;
function roomBar() {
  $('#roomBar').className = `bar ${UI.hits ? 'finding' : ''}`;
  $('#roomBar').innerHTML = UI.hits
    ? `<div class="finder"><label>${I.search}<input id="find" type="search" placeholder="대화 내용 검색" autocomplete="off" enterkeyhint="search"></label><small id="hits"></small>${btn('hit:-1', 'up', '이전 결과')}${btn('hit:1', 'down', '다음 결과')}<button data-do="find">취소</button></div>`
    : `${btn('back', 'back', '뒤로')}<h1><button data-do="go:artist-${open.a.id}">${esc(roomName(open.a))}</button></h1><span>${btn('find', 'search', '대화 검색')}${btn('roomMenu', 'dots', '메뉴')}</span><p aria-label="구독한 지 ${daysSince(room(open.a).sub)}일"><b>pongdang</b>${I.heart}<span>+ ${daysSince(room(open.a).sub)}</span></p>`;
}
function drawLog(end) {
  const log = $('#log'), stick = end || far(log) < 90, at = log.scrollTop;
  log.innerHTML = logHtml(open.a);
  log.scrollTop = stick ? log.scrollHeight : at;
  if (!stick) $('#toEnd').classList.remove('off');
  if (UI.hits) search($('#find').value, true);
}
function composer() {
  const r = room(open.a), t = $('#text'), lim = UI.asArtist ? 200 : level().limit, ok = UI.asArtist || r.left > 0;
  t.maxLength = lim; t.disabled = !ok;
  t.placeholder = UI.asArtist ? `${open.a.이름} 이름으로 쓰기` : ok ? `답장 ${r.left}번 남음` : '다음 메시지가 오면 답장할 수 있어요';
  t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 104) + 'px';
  $('#count').textContent = t.value ? `${t.value.length}/${lim}` : '';
  $('#composer .send').disabled = !ok || !t.value.trim();
  $('#plus').hidden = !UI.asArtist;                        // 팬은 글만, 아티스트로 쓸 때는 사진·음성·투표도
  $('#modeBar').innerHTML = UI.quote ? `<p><b>${UI.asArtist ? 'ARTIST의 답장' : `${esc(open.a.이름)}에게 답장`}</b><span>${esc(UI.quote)}</span>${btn('noQuote', 'x', '인용 취소')}</p>`
    : UI.asArtist ? `<p><b>아티스트로 쓰는 중</b><span>답장을 길게 누르면 인용할 수 있어요</span><button data-do="asArtist">끄기</button></p>` : '';
}
const popLast = key => { if (!calm) $(`[data-key="${key}"]`)?.classList.add('pop'); };
function send() {
  const t = $('#text'), v = t.value.trim();
  if (!v) return;
  if (sendItem({text: v, ...(UI.quote && {quote: UI.quote})})) { t.value = ''; UI.quote = ''; room(open.a).draft = ''; composer(); }
}
// 팬이면 내 답장으로, 아티스트로 쓰는 중이면 관리자가 보낸 글로 남긴다
function sendItem(m) {
  const a = open.a, r = room(a);
  if (OWNER.on && (UI.asArtist || m.poll)) {
    const p = {id: uid(), due: Date.now(), text: '', ...m}; postsOf(a.id).push(p);
    if (!saveC()) toast('저장 공간이 부족해요');
    CLOUD.changed(true); deliver(a, p); drawLog(true); return true;
  }
  if (r.left < 1 || m.media) return false;
  const x = {id: uid(), t: Date.now(), ts: stamp(a), by: 'me', ...m};
  r.left--; r.items.push(x); CLOUD.reply(a, x);
  if (!save()) toast('저장 공간이 부족해요');
  UI.win++; composer(); drawLog(true); popLast('x' + x.id); drawHome();
  return true;
}

/* ---------- 메시지 도착 ---------- */
function typing(a, on) { if (on ? !S.set.typing || !inRoom(a) || UI.typing : UI.typing !== a.id) return; UI.typing = on ? a.id : ''; drawLog(); }
function arrived(a, key, quiet) {
  const r = room(a);
  if (UI.typing === a.id) UI.typing = '';
  r.left = 3;
  if (inRoom(a)) { UI.win++; r.read = a.대본.length; r.items.forEach(x => delete x.un); save(); drawLog(); popLast(key); composer(); }
  else { r.hid = false; save(); if (!UI.find) drawHome(); if (S.set.banner && !r.mute && !quiet) banner(a); }
}

// 관리자가 보낸 글, 예약, 인사: 때가 되면 채팅방에 넣는다
function deliver(a, p, quiet) {
  const r = room(a);
  const at = r.items.findLastIndex(x => (x.t || ms(x.ts)) <= p.due) + 1, due = stampOf(new Date(p.due)), end = a.대본.at(-1)?.ts || '';
  r.items.splice(at, 0, {id: p.id, post: true, t: p.due, ts: due < end ? end : due, un: !inRoom(a)});      // 늦게 받아도 보낸 시각 자리에
  arrived(a, 'x' + p.id, quiet);
}
let beat = 0;
function tick(quiet) {
  const t = Date.now(); let any = false;
  if (t >= nextOpen) { buildArtists(); beat = 0; any = true; }
  for (const a of subs()) {
    if (beat % 40 === 0 && makeAutos(a, t)) saveC();
    const r = room(a), got = new Set(r.items.map(x => x.id)), wait = postsOf(a.id).filter(p => !p.gone && !got.has(p.id) && p.due > (r.since || 0)).sort((x, y) => x.due - y.due);
    for (const p of wait) {
      if (p.due <= t) { deliver(a, p, quiet); any = true; }
      else { if (p.due - t < 1800) typing(a, true); break; }
    }
  }
  beat++;
  if (any) { drawHome(); if (open?.name === 'studio') studioList(); }
}

// 서버에서 새 내용이나 파일이 왔을 때 지금 화면을 다시 그린다
let rt = 0, quietly = true;
function refresh(quiet) {
  quietly = quietly && quiet; clearTimeout(rt);
  rt = setTimeout(() => {
    const q = quietly; quietly = true;
    buildArtists();
    if (open?.a) { open.a = artist(open.a.id); if (!open.a) return go('chats'); }
    beat = 0; tick(q); if (!S.nick) return;
    drawHome();
    if (inRoom()) { if (!UI.hits) roomBar(); drawLog(); }
    else if (/^(artist|admin|cal)$/.test(open?.name)) fill();
    else if (open?.name === 'studio' && !$('#studio').contains(document.activeElement) && !layer.innerHTML) redo();
  }, 60);
}

/* ---------- 대화 검색 ---------- */
function search(q, keep) {
  q = q.trim();
  if (q && UI.win < 1e6) { UI.win = 1e6; $('#log').innerHTML = logHtml(open.a); }
  UI.hits = q ? [...$('#log').querySelectorAll('.bub,.jumbo,.quote p,.poll strong')].filter(e => e.textContent.includes(q)) : [];
  if (!keep || UI.hit >= UI.hits.length) UI.hit = UI.hits.length - 1;
  hit(0);
}
function hit(d) {
  const n = UI.hits.length; $('#hits').textContent = $('#find').value.trim() ? n ? `${UI.hit + 1}/${n}` : '없음' : '';
  $('#log').querySelectorAll('.hit').forEach(e => e.classList.remove('hit'));
  if (!n) return;
  UI.hit = (UI.hit + d + n) % n; $('#hits').textContent = `${UI.hit + 1}/${n}`;
  UI.hits[UI.hit].classList.add('hit'); UI.hits[UI.hit].scrollIntoView({block: 'center'});
}

/* ---------- 위에 덮는 것들: 시트, 확인 창, 투표, 사진 ---------- */
let undoFocus = null;
function show(html, cls) { undoFocus = document.activeElement; layer.className = cls; layer.innerHTML = html; $('button,input', layer)?.focus({preventScroll: true}); }
function closeLayer() { if (!layer.innerHTML) return; layer.className = ''; layer.innerHTML = ''; UI.poll = null; if (undoFocus?.isConnected && undoFocus.tagName === 'BUTTON') undoFocus.focus({preventScroll: true}); }
// 열려 있는 메뉴의 내용만 바꾼다. 통째로 다시 넣으면 또 밀려 들어온다
function freshDrawer(a) { const d = $('.drawer', layer), t = document.createElement('template'); if (d) { t.innerHTML = drawerHtml(a); d.replaceChildren(...t.content.firstElementChild.childNodes); } }
let onYes = null;
function ask(title, body, yes, fn) { onYes = fn; show(`<div class="dialog" role="alertdialog" aria-label="${title}"><b>${title}</b><p>${body}</p><div><button data-do="close">취소</button><button data-do="yes">${yes}</button></div></div>`, 'dim mid'); }
let tt = 0, bt = 0;
function toast(t) { $('#toast').textContent = t; $('#toast').classList.toggle('off', !t); clearTimeout(tt); tt = setTimeout(() => $('#toast').classList.add('off'), 2200); }
function banner(a) {
  const b = $('#banner'); clearTimeout(bt); b.classList.toggle('off', !a);
  if (!a) return;
  b.innerHTML = `${face(a)}<span><b>${esc(a.이름)}</b>${esc(preview(lastOf(a)))}</span>`; b.dataset.do = `go:chat-${a.id}`;
  bt = setTimeout(() => b.classList.add('off'), 3800);
}
// 위쪽 알림은 손가락으로 밀어 올려 지운다. 덜 밀면 제자리로 돌아온다
{
  const b = $('#banner'); let from = null, moved = 0;
  const done = () => {
    if (from == null) return; from = null; b.classList.remove('drag'); b.style.transform = '';
    if (moved < -22) b.classList.add('off'); else bt = setTimeout(() => b.classList.add('off'), 2500);
  };
  b.addEventListener('pointerdown', e => { from = e.clientY; moved = 0; clearTimeout(bt); b.setPointerCapture(e.pointerId); });
  b.addEventListener('pointermove', e => {
    if (from == null) return; moved = e.clientY - from;
    b.classList.add('drag'); b.style.transform = `translateY(${moved < 0 ? moved : moved / 6}px)`;
  });
  b.addEventListener('pointerup', done); b.addEventListener('pointercancel', done);
  b.addEventListener('click', e => { if (Math.abs(moved) > 6) { e.stopPropagation(); moved = 0; } });
}
// 큰 사진은 줄여서 저장한다. 움직이는 GIF와 동영상, 음성은 그대로
async function shrink(file, size) {
  const u = URL.createObjectURL(file), im = new Image();
  try {
    im.src = u; await im.decode();
    const k = Math.min(1, size / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const s = document.createElement('canvas').getContext('2d'); s.drawImage(c, 0, 0, 8, 8);
    const d = s.getImageData(0, 0, 8, 8).data; let l = 0; for (let i = 0; i < 256; i += 4) l += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
    const png = file.type === 'image/png' && k === 1 && file.size < 4e5;
    return {blob: file.type === 'image/gif' || png ? file : await new Promise(ok => c.toBlob(ok, 'image/jpeg', .8)), w: c.width, h: c.height, tiny: tiny(c), tone: l / 64 > 150 ? 'dark' : 'light'};
  } finally { URL.revokeObjectURL(u); }
}
// 사진을 받는 동안 먼저 보여 줄 아주 작은 그림(1KB 안쪽)
function tiny(im) {
  const k = 20 / Math.max(im.width, im.height), c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .6);
}
async function saveImage(file, size) {                     // 실패하면 알려 주고 null
  try { const x = await shrink(file, size); return {id: await DB.put(x.blob), kind: 'image', w: x.w, h: x.h, tone: x.tone, tiny: x.tiny}; } catch { toast('이 사진은 저장할 수 없어요'); return null; }
}
// 동영상의 첫 장면. 아직 받지 않은 동영상 자리에 보인다
async function poster(v) {
  try {
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    await new Promise((ok, no) => { v.onseeked = ok; v.onerror = no; setTimeout(no, 4000); v.currentTime = Math.min(.1, v.duration / 2 || 0); });
    const c = document.createElement('canvas'), k = Math.min(1, 480 / Math.max(v.videoWidth, v.videoHeight)); c.width = v.videoWidth * k; c.height = v.videoHeight * k;
    c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    return await new Promise(ok => c.toBlob(ok, 'image/jpeg', .8));
  } catch { return null; }
}
async function saveMedia(file, known) {
  if (file.type.startsWith('image/')) return saveImage(file, 1280);
  const kind = file.type.startsWith('video/') ? 'video' : 'audio';
  const max = CLOUD.on ? CLOUD.limit : 80e6;
  if (file.size > max) { toast(`${max / 1e6}MB보다 작은 파일만 보낼 수 있어요`); return null; }
  toast('올리는 중이에요');
  const u = URL.createObjectURL(file), el = document.createElement(kind);
  try {
    const info = await new Promise((ok, no) => { el.preload = 'metadata'; el.onloadedmetadata = () => ok({dur: known || (isFinite(el.duration) ? el.duration : 0), w: el.videoWidth || 0, h: el.videoHeight || 0}); el.onerror = no; el.src = u; setTimeout(no, 10000); });
    const still = kind === 'video' && await poster(el);
    return {id: await DB.put(file), kind, ...info, ...(still && {poster: await DB.put(still)})};
  } catch { toast(`이 ${kind === 'video' ? '동영상' : '음성 파일'}은 열 수 없어요`); return null; } finally { URL.revokeObjectURL(u); }
}

/* ---------- 버튼: data-do="이름:값" ---------- */
const DO = {
  go, back, close: closeLayer, yes() { const f = onYes; closeLayer(); f?.(); },
  search() { UI.find = !UI.find; UI.q = ''; UI.edit = false; drawHome(); if (UI.find) $('#q').focus(); },
  fold() { UI.fold = !UI.fold; drawHome(); },
  edit() { UI.edit = !UI.edit; UI.find = false; UI.q = ''; UI.pick.clear(); drawHome(); },
  pick(id) { UI.pick.has(id) ? UI.pick.delete(id) : UI.pick.add(id); drawHome(); },
  remove() { ask('채팅방을 삭제할까요?', '대화와 내 답장이 지워져요. 구독은 그대로라서 프로필에서 다시 열 수 있어요.', '삭제', () => { UI.pick.forEach(id => wipe(artist(id), true)); DO.edit(); toast('채팅방을 삭제했어요'); }); },

  add(id) {
    const a = artist(id), r = room(a);
    Object.assign(r, freshRoom(a), {sub: now().slice(0, 10), fav: false, hid: false, since: a.대본.length ? Date.now() : 0}); save(); drawHome(); fill(); toast(`${a.이름}님을 친구로 추가했어요`);
  },
  talk(id) { trail.at(-2) === `#chat-${id}` ? history.back() : go(`chat-${id}`); },
  fav(id) { const r = room(artist(id)); r.fav = !r.fav; save(); drawHome(); if (open?.name === 'artist') fill(); freshDrawer(artist(id)); toast(r.fav ? '즐겨찾기에 추가했어요' : '즐겨찾기에서 뺐어요'); },
  unsub(id) {
    const a = artist(id);
    ask(`${a.이름}님 구독을 해지할까요?`, '채팅방과 내 답장도 함께 지워져요.', '해지', () => { wipe(a); Object.assign(room(a), {sub: '', fav: false}); save(); drawHome(); fill(); toast('구독을 해지했어요'); });
  },
  artistMenu(id) { show(menuHtml([[`unsub:${id}`, 'out', '구독 해지', 'danger']]), 'dim'); },

  roomMenu() { show(drawerHtml(open.a), 'dim side'); },
  roomMute() {
    const a = open.a, r = room(a), set = on => { r.mute = on; save(); drawHome(); freshDrawer(a); };
    set(!r.mute); toast(r.mute ? '이 채팅방 알림을 껐어요' : '이 채팅방 알림을 켰어요');
    PUSH.mute().catch(e => { console.error(e); set(!r.mute); toast('알림 설정을 바꾸지 못했어요. 잠시 뒤에 다시 해 주세요'); });
  },
  meSet(k) { show(meSetHtml(k), 'dim'); },
  meClear(k) { S[k] = ''; save(); closeLayer(); fill(); drawHome(); toast(k === 'birth' ? '생일을 지웠어요' : '기본으로 바꿨어요'); },
  roomSet(k) { show(roomSetHtml(open.a, k), 'dim'); },
  roomBadge() { const r = room(open.a); r.badge = r.badge === false; save(); fill(); },
  // 사진 달력
  cal() { UI.month = (shotsOf(open.a).at(-1)?.ts || now()).slice(0, 7); go(`cal-${open.a.id}`); },
  month(m) { UI.month = m; fill(); },
  day(d) { UI.day = {list: shotsOf(open.a).filter(m => m.ts.startsWith(d)), k: 0}; DO.dayGo(0); },
  dayGo(d) {
    const {list} = UI.day, k = UI.day.k = (UI.day.k + +d + list.length) % list.length, m = list[k], url = m.media.kind === 'image' ? img(m.media.id) : '';
    show(`${m.media.kind === 'video' ? `<button class="pic film" data-do="film:${m.media.id}" aria-label="동영상 재생">${thumb(m)}<span>${I.play}</span></button>` : url ? `<img src="${url}" alt="${dateLong(m.ts)}에 받은 사진">` : '<i class="spin"></i>'}${btn('close', 'x', '닫기')}
      <p class="when">${dateLong(m.ts)}<small>${clock(m.ts)}${list.length > 1 ? ` · ${k + 1}/${list.length}` : ''}</small></p>
      <div class="acts">${list.length > 1 ? btn('dayGo:-1', 'back', '이전 사진') : ''}<button data-do="jump:${m.key}">대화에서 보기</button>${list.length > 1 ? btn('dayGo:1', 'next', '다음 사진') : ''}</div>`, 'viewer');
  },
  jump(key) { UI.jump = key; const to = `#chat-${open.a.id}`; trail.at(-2) === to ? history.back() : go(to.slice(1)); },
  again() { const a = open.a; ask('처음부터 다시 볼까요?', '내 답장과 투표가 지워지고, 처음 들어온 화면으로 돌아가요.', '다시 보기', () => { wipe(a); tick(true); inRoom() ? enterRoom() : DO.talk(a.id); }); },
  leave() { const a = open.a; ask('채팅방을 나갈까요?', '대화와 내 답장이 지워져요. 구독은 그대로예요.', '나가기', () => { wipe(a, true); go('chats'); }); },
  find() { UI.hits = UI.hits ? null : []; roomBar(); if (UI.hits) $('#find').focus(); else $('#log .hit')?.classList.remove('hit'); },
  hit(d) { if (UI.hits.length) hit(+d); },
  toEnd() { $('#log').scrollTo({top: $('#log').scrollHeight, behavior: calm ? 'auto' : 'smooth'}); },
  asArtist() { UI.asArtist = !UI.asArtist; UI.quote = ''; composer(); drawLog(); if (UI.asArtist) toast(CLOUD.on ? '쓴 메시지는 모두에게 보여요' : '쓴 메시지는 이 기기에만 저장돼요'); },
  noQuote() { UI.quote = ''; composer(); },
  quote(key) { const m = timeline(open.a).find(m => m.key === key); UI.quote = m.poll || m.media && !m.text ? preview(m) : textOf(m); composer(); $('#text').focus(); },
  copy(key) { copyText(textOf(timeline(open.a).find(m => m.key === key))); },
  erase(key) {
    const a = open.a, r = room(a), m = timeline(a).find(m => m.key === key), own = m.by === 'me';
    ask('이 메시지를 지울까요?', own ? '내 답장이 지워져요.' : '내 채팅방에서만 보이지 않게 돼요.', '삭제', () => { if (own) { CLOUD.unreply(a, m); r.items = r.items.filter(x => 'x' + x.id !== key); } else r.gone.push(key); save(); drawLog(); drawHome(); });
  },
  attach() { if (UI.asArtist) show(attachHtml(), 'dim'); },
  async film(id) {
    player.pause();
    if (!DB.url(id)) { toast('동영상을 불러오는 중이에요'); const at = location.hash; try { await CLOUD.want(id); } catch { return toast('동영상을 불러오지 못했어요'); } toast(''); if (location.hash !== at) return; }
    show(`<video src="${img(id)}" controls playsinline autoplay></video>${btn('close', 'x', '닫기')}`, 'viewer');
  },
  audio(key) {
    const m = timeline(open.a).find(m => m.key === key);
    if (!img(m.media.id)) return toast('음성을 불러오는 중이에요');
    if (player.key === key && !player.paused) return player.pause();
    if (player.key !== key) { player.pause(); player.key = key; player.src = img(m.media.id); }
    player.play().catch(() => toast('이 음성은 재생할 수 없어요'));
  },
  async record() {
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({audio: true}); } catch { return toast('마이크를 쓸 수 없어요. 권한을 확인해 주세요'); }
    const rec = new MediaRecorder(stream), parts = [], from = Date.now(); let keep = false;
    rec.ondataavailable = e => parts.push(e.data);
    show(`<div class="sheet recorder"><b id="recTime">0:00</b><p>녹음하고 있어요</p><div><button class="soft" data-do="close">취소</button><button class="cta" data-do="recSend">보내기</button></div></div>`, 'dim');
    const box = $('#recTime'), iv = setInterval(() => { if (!box.isConnected) return rec.stop(); box.textContent = secs((Date.now() - from) / 1000); }, 200);
    DO.recSend = () => { keep = true; closeLayer(); rec.stop(); };
    rec.onstop = async () => { clearInterval(iv); stream.getTracks().forEach(t => t.stop()); if (!keep || !inRoom()) return; const m = await saveMedia(new File(parts, 'voice', {type: rec.mimeType || 'audio/mp4'}), (Date.now() - from) / 1000); if (m) sendItem({media: m}); };
    rec.start();
  },
  emoji() { const e = $('#emoji'), end = $('#log').scrollHeight - $('#log').scrollTop - $('#log').clientHeight < 90; e.hidden = !e.hidden; if (!e.hidden) $('#text').blur(); if (end) $('#log').scrollTop = 1e9; },
  put(e) { const t = $('#text'); if (t.disabled || t.value.length + e.length > t.maxLength) return; const p = t.selectionStart ?? t.value.length; t.value = t.value.slice(0, p) + e + t.value.slice(t.selectionEnd ?? p); t.selectionStart = t.selectionEnd = p + e.length; typed(); },
  view(name) { show(`<img src="${img(name)}" alt="크게 본 사진">${btn('close', 'x', '닫기')}`, 'viewer'); },
  voice(key, el) {
    const first = !UI.voice.has(key); UI.voice.add(key); if (first) drawLog();
    const bars = [...$(`[data-key="${key}"] .voice`).querySelectorAll('s')]; let k = 0;
    clearInterval(DO.vt); bars.forEach(b => b.classList.remove('on'));
    DO.vt = setInterval(() => k < bars.length && bars[k].isConnected ? bars[k++].classList.add('on') : clearInterval(DO.vt), 400);
  },

  poll(key) { player.pause(); UI.poll = {a: open.a, key}; drawPoll('up'); if (UI.poll.m.post && !UI.poll.m.poll.opts.some(o => o[1] > 0)) CLOUD.watchPoll(UI.poll.m.id); },
  pickOpt(k) { UI.poll.pick = +k; drawPoll(); $(`[data-do="pickOpt:${k}"]`)?.focus(); },
  vote() { const p = UI.poll, r = room(p.a); if (pollState(p.m.poll, null).closed) return drawPoll(); const was = r.votes[p.key]; r.votes[p.key] = p.pick ?? was; delete p.pick; if (p.m.post) CLOUD.vote(p.m.id, was, r.votes[p.key]); save(); drawPoll(); drawLog(); },
  revote() { UI.poll.pick = room(UI.poll.a).votes[UI.poll.key] ?? null; drawPoll(); },
  makePoll() { UI.until = 10; show(makePollHtml(), 'dim'); },
  moreOpt() { const o = $('#pOpts'); o.insertAdjacentHTML('beforeend', optField(o.children.length + 1)); o.lastElementChild.firstElementChild.focus(); $('[data-do=moreOpt]').hidden = o.children.length > 4; },
  lessOpt(_, el) { el.parentNode.remove(); [...$('#pOpts').children].forEach((x, i) => { x.firstElementChild.placeholder = `항목 ${i + 1}`; }); $('[data-do=moreOpt]').hidden = false; },
  until(n, el) { UI.until = +n; el.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', b === el)); },

  push() { PUSH.press(); },
  pushNo() { S.pushNo = true; save(); drawHome(); },
  async copyLink() { try { await navigator.clipboard.writeText(SITE); toast('주소를 복사했어요'); } catch { toast('복사하지 못했어요. 주소창의 주소를 길게 눌러 복사해 주세요'); } },
  toggle(k) { S.set[k] = !S.set[k]; save(); $(`[data-do="toggle:${k}"]`).setAttribute('aria-checked', S.set[k]); },
  size(i) { S.set.size = +i; save(); applySize(); fill(); },
  back2(id) { room(open.a).bg = id; save(); fill(); },
  reset() { ask('모두 초기화할까요?', `이름, 친구, 대화, 설정${OWNER.on && !CLOUD.on ? '과 관리자 화면에서 만든 내용' : ''}이 전부 지워져요.`, '초기화', () => { PUSH.off(); DB.clear(); loadState(); if (CLOUD.ready) CLOUD.apply(true); UI.pos = {}; applySize(); trail = []; tab = 'chats'; if (location.hash === '#chats') route(); else go('chats'); }); },
};
installAdmin(DO);
function wipe(a, hid = false) { delete UI.pos[a.id]; const r = room(a); Object.assign(r, freshRoom(a), {hid, bg: r.bg, since: hid ? Date.now() : 0}); if (hid) r.read = a.대본.length; save(); }
function drawPoll(cls) {
  const p = UI.poll; p.m = timeline(p.a).find(m => m.key === p.key);
  const html = pollHtml(p.a, p.m, p.pick === null ? undefined : p.pick);
  cls ? show(`<div class="page white ${cls}">${html}</div>`, 'full') : $('.page', layer).innerHTML = html;
}

// 결과가 보이는 동안에만 숫자를 바꾼다. 고르는 중에 다시 그리면 누른 것이 빗나갈 수 있다
function freshPoll() {
  if (!$('.opt em', layer)) return;
  const at = [...layer.querySelectorAll('*')].map(e => e.scrollTop).find(Boolean) || 0; drawPoll();
  if (at) for (const e of layer.querySelectorAll('*')) if (e.scrollHeight > e.clientHeight) e.scrollTop = at;
}

app.addEventListener('click', e => {
  if (e.target === layer && /^(dim|press|dim side)$/.test(layer.className)) return closeLayer();
  const el = e.target.closest('[data-do]');
  if (!el || el.disabled) return;
  const [, name, arg] = el.dataset.do.replace(/^dur\d+/, 'dur').match(/^(\w+):?(.*)$/);
  if (el.closest('.menu,.float,.owner')) closeLayer();
  DO[name](arg, el);
});
app.addEventListener('pointerdown', e => { if (e.target.closest('.send,#emoji button')) e.preventDefault(); });   // 자판이 내려가지 않게
const typed = () => { room(open.a).draft = UI.asArtist ? '' : $('#text').value; save(); composer(); };
app.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.a) return adminInput(t);
  if (t.id === 'q') { UI.q = t.value.trim(); $('#tabBody').innerHTML = TABS[tab].body(UI.q); }
  if (t.id === 'find') search(t.value);
  if (t.id === 'text') typed();
  if (/^(meNick|meSetText|roomSetText)$/.test(t.id) && $('#callHint')) $('#callHint').textContent = hintText(t.value, $('#callHint').dataset.base);
});
app.addEventListener('change', async e => {
  if (e.target.dataset.a) return adminInput(e.target);
  const f = e.target.files?.[0]; if (!f) return;
  const id = e.target.id; e.target.disabled = true;
  if (id === 'mePhoto') { const m = await saveImage(f, 480); if (m) { const v = [$('#meNick')?.value, $('#meMood')?.value]; S.photo = m.id; save(); fill(); if ($('#meNick')) { $('#meNick').value = v[0]; $('#meMood').value = v[1]; $('#callHint').textContent = hintText(v[0]); } drawHome(); } }
  else if (id === 'meCover') { const m = await saveImage(f, 1280); if (m) { S.cover = m.id; save(); fill(); } }
  else if (id === 'backPhoto') { const m = await saveImage(f, 1600); if (m) { Object.assign(room(open.a), {mine: m.id, mineTone: m.tone, bg: 'mine'}); save(); fill(); } }
  else if (id === 'sendMedia' || id === 'sendAudio') { closeLayer(); const m = await saveMedia(f); if (m && inRoom()) { toast(''); sendItem({media: m}); } }
  else await adminFile(e.target, f);
  if (e.target.isConnected) { e.target.disabled = false; e.target.value = ''; }
});
app.addEventListener('submit', e => {
  e.preventDefault();
  adminSubmit(e.target.id);
  if (e.target.id === 'composer') send();
  if (e.target.id === 'meForm') {
    const v = $('#meNick').value.trim();
    if (!v) { $('#meNick').focus(); return toast('불릴 이름을 적어 주세요'); }
    S.nick = v; S.mood = $('#meMood').value.trim(); save(); drawHome();
    route();
  }
  if (e.target.id === 'meSetForm') {
    const k = e.target.dataset.k; let v = $('#meSetText')?.value.trim();
    if (k === 'nick' && !v) { $('#meSetText').focus(); return toast('닉네임을 적어 주세요'); }
    if (k === 'birth') {
      const m = $('#birthM').value, d = $('#birthD').value;
      if (!m || !d) return toast('월과 일을 모두 골라 주세요');
      if (+d > new Date(2024, +m, 0).getDate()) return toast(`${+m}월에는 ${+d}일이 없어요`);
      v = `${m}-${d}`;
    }
    S[k] = v; save(); closeLayer(); fill(); drawHome(); toast('저장했어요');
  }
  if (e.target.id === 'roomSetForm') { room(open.a)[e.target.dataset.k] = $('#roomSetText').value.trim(); save(); closeLayer(); fill(); drawHome(); toast('저장했어요'); }
  if (e.target.id === 'pollForm') {
    const q = $('#pAsk').value.trim(), opts = [...$('#pOpts').querySelectorAll('input')].map(x => x.value.trim()).filter(Boolean);
    if (!q) { $('#pAsk').focus(); return toast('투표 제목을 적어 주세요'); }
    if (opts.length < 2) return toast('항목을 두 개 이상 적어 주세요');
    closeLayer(); sendItem({poll: {ask: q, opts: opts.map(o => [o, 0]), dur: UI.until}}); drawHome();
  }
});
app.addEventListener('keydown', e => {
  if (e.key === 'Escape' && layer.innerHTML) return closeLayer();
  if (e.key === 'Enter' && e.target.id === 'text' && !e.shiftKey && !e.isComposing && matchMedia('(hover:hover)').matches) { e.preventDefault(); send(); }
  if (e.key === 'Enter' && e.target.id === 'find' && !e.isComposing) DO.hit(-1);
});
app.addEventListener('focusin', e => { if (e.target.id === 'text') { $('#emoji').hidden = true; } });
let olding = false;
app.addEventListener('scroll', e => {
  const l = e.target; if (l.id !== 'log') return;
  if (far(l) < 90) $('#toEnd').classList.add('off'); else if (far(l) > 500) $('#toEnd').classList.remove('off');
  if (l.scrollTop < 40 && $('.older', l) && !olding) {      // 맨 위까지 올리면 이전 메시지를 더 불러온다
    olding = true;
    setTimeout(() => { olding = false; if (!l.isConnected || !inRoom()) return; const up = l.scrollHeight - l.scrollTop; UI.win += 20; l.innerHTML = logHtml(open.a); l.scrollTop = l.scrollHeight - up; }, 350);
  }
}, true);

/* 길게 누르기: 복사, 답장, 삭제 */
let hold = 0, held = false, hx = 0, hy = 0;
const pressable = '.bub:not(.dots),.pic,.poll,.jumbo,.quote';
function pressMenu(el) {
  const key = el.closest('.msg').dataset.key, m = timeline(open.a).find(m => m.key === key); if (!m) return;
  const can = UI.asArtist ? m.by === 'me' : m.by === 'ar' && room(open.a).left > 0, list = [can && [`quote:${key}`, 'reply', '답장'], m.text && !m.voice && [`copy:${key}`, 'copy', '복사'], [`erase:${key}`, 'trash', '삭제', 'danger']].filter(Boolean);
  const box = app.getBoundingClientRect(), b = el.getBoundingClientRect(), high = list.length * 46 + 12, below = b.bottom + high + 20 < box.bottom;
  const top = below ? b.bottom - box.top + 8 : Math.max(60, b.top - box.top - high - 8);
  show(`<div class="float" style="top:${top}px;${m.by === 'me' ? 'right:12px' : 'left:58px'}">${list.map(([act, i, t, c = '']) => `<button class="${c}" data-do="${act}"><span>${t}</span>${I[i]}</button>`).join('')}</div>`, 'press');
  el.classList.add('held'); navigator.vibrate?.(8);
}
app.addEventListener('pointerdown', e => {
  held = false; clearTimeout(hold); const el = inRoom() && !layer.innerHTML && e.button === 0 && e.target.closest(pressable);
  if (el) { hx = e.clientX; hy = e.clientY; hold = setTimeout(() => { if (el.isConnected) { held = true; pressMenu(el); } }, 420); }
});
app.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - hx, e.clientY - hy) > 9) clearTimeout(hold); });
for (const k of ['pointerup', 'pointercancel']) app.addEventListener(k, () => clearTimeout(hold));
app.addEventListener('contextmenu', e => { const el = inRoom() && e.target.closest(pressable); if (!el) return; e.preventDefault(); clearTimeout(hold); if (!layer.innerHTML) pressMenu(el); });
app.addEventListener('click', e => { if (held) { held = false; e.stopPropagation(); e.preventDefault(); } }, true);
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); toast('복사했어요'); } catch {
    const x = document.createElement('textarea'); x.value = t; app.append(x); x.select(); const ok = document.execCommand('copy'); x.remove(); toast(ok ? '복사했어요' : '복사하지 못했어요');
  }
}

/* 음성 재생 */
app.append(player);
const bars = f => { const v = $(`[data-key="${player.key}"] .voice`); if (v) { v.classList.toggle('on', !player.paused); $('svg', v).outerHTML = player.paused ? I.play : I.pause; v.querySelectorAll('i s').forEach((b, k) => b.classList.toggle('on', k < f * BARS.length)); } };
const part = () => player.currentTime / (isFinite(player.duration) && player.duration || 1e9);
player.addEventListener('timeupdate', () => bars(part())); for (const k of ['play', 'pause']) player.addEventListener(k, () => bars(part()));
player.addEventListener('ended', () => { bars(0); player.key = ''; });

/* 열 수 없는 사진은 빈 칸 대신 표시한다 */
app.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.classList.add('broken'); }, true);

/* 아이폰 자판이 올라오면 화면 높이를 줄여서 입력창이 가려지지 않게 한다 */
const vv = window.visualViewport;
vv?.addEventListener('resize', () => {
  const stick = inRoom() && far($('#log')) < 320;
  const kb = innerHeight - vv.height > 100 && vv.scale < 1.05;
  app.classList.toggle('kb', kb); app.style.height = kb ? vv.height + 'px' : '';
  if (kb) scrollTo(0, 0);
  if (inRoom() && stick) $('#log').scrollTop = 1e9;
});

/* 다른 창에서 고친 내용 받기 */
addEventListener('storage', e => { if (!Object.values(DB.keys).includes(e.key)) return; loadState(); tick(); drawHome(); if (inRoom()) drawLog(); });

/* ---------- 시작 ---------- */
(async () => {
  const splash = $('#splash'), first = !location.hash;
  splash.hidden = false;
  try {
    loadState(); applySize();
    await Promise.all([DB.open((JSON.stringify(S) + JSON.stringify(C)).match(/m:[a-z0-9]+/g) || []).then(() => { CLOUD.start(); }), first && new Promise(ok => setTimeout(ok, 1000))]);
    if (!DB.idb) toast('이 브라우저에서는 사진과 동영상이 새로고침하면 사라져요');
    tick(true);
    addEventListener('hashchange', route); route();
    setInterval(() => tick(), 500); PUSH.start();
    addEventListener('visibilitychange', () => { if (!document.hidden) { beat = 0; tick(); } });
    splash.classList.add('off'); setTimeout(() => splash.hidden = true, 380);
  } catch (e) {
    console.error(e);
    splash.innerHTML = '<div class="fail"><b>앱을 열지 못했어요</b><p>잠시 뒤에 다시 시도해 주세요.</p><button class="soft">다시 시도</button></div>';
    $('button', splash).onclick = () => location.reload();
  }
})();
