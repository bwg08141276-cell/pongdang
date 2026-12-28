/* 화면을 그리는 함수들. 데이터만 읽고, 바꾸는 일은 app.js 가 한다 */
const ic = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const I = {
  back: ic('<path d="M14.500 4.500L7 12l7.500 7.500"/>'), next: ic('<path d="M9 5l7 7-7 7"/>'), down: ic('<path d="M6 9.500l6 6 6-6"/>'), up: ic('<path d="M6 14.500l6-6 6 6"/>'), x: ic('<path d="M5 5l14 14M19 5L5 19"/>'),
  search: ic('<circle cx="11" cy="11" r="7"/><path d="M16.200 16.200L21 21"/>'), more: ic('<circle cx="12" cy="5.5" r="1.500" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.500" fill="currentColor" stroke="none"/><circle cx="12" cy="18.5" r="1.500" fill="currentColor" stroke="none"/>'),
  dots: ic('<g fill="currentColor" stroke="none"><circle cx="12" cy="5" r="1.500"/><circle cx="12" cy="12" r="1.500"/><circle cx="12" cy="19" r="1.500"/></g>'),
  heart: ic('<path d="M12 21C5.500 16.200 2.500 12.700 2.500 8.800 2.500 5.700 4.800 3.500 7.500 3.500c1.900 0 3.600 1 4.500 2.700.9-1.700 2.600-2.700 4.500-2.700 2.700 0 5 2.200 5 5.300 0 3.900-3 7.400-9.500 12.200z" fill="currentColor" stroke="none"/>'),
  trash: ic('<path d="M4 6.500h16M9 6.500V4h6v2.500M6 6.500V18a2.500 2.500 0 0 0 2.500 2.500h7A2.500 2.500 0 0 0 18 18V6.500M10 11v5M14 11v5"/>'),
  store: ic('<path d="M4.500 11v7a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-7M3.500 8L5 4h14l1.500 4a2.800 2.800 0 0 1-5.600 0 2.900 2.900 0 0 1-5.800 0 2.800 2.800 0 0 1-5.600 0zM8.500 15.500h4"/>'),
  bell: ic('<path d="M5 17.500c1.200-1.400 1.500-3 1.500-6.500a5.500 5.500 0 0 1 11 0c0 3.500.3 5.100 1.500 6.500zM10 20.300a2.200 2.200 0 0 0 4 0"/>'), bellOff: ic('<path d="M7 8.700c-.3.700-.5 1.500-.5 2.300 0 3.500-.3 5.100-1.500 6.500h12.500M9 6.400A5.500 5.500 0 0 1 17.500 11c0 2 .1 3.400.4 4.500M10 20.300a2.200 2.200 0 0 0 4 0M4 4l16 16"/>'),
  grid: ic('<rect x="4" y="4" width="16" height="16" rx="1.500"/><path d="M12 4v16M4 12h16"/>'), arrow: ic('<path d="M4 12h16M14 6l6 6-6 6"/>'),
  camera: ic('<rect x="4" y="4" width="16" height="16" rx="2.500"/><circle cx="12" cy="12.500" r="3.200"/><path d="M7.500 7.500v.01"/>'), cake: ic('<path d="M4 20h16M5.500 20v-7a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v7M12 11V7.500M12 4.500v.01M5.500 15.500c2.200 1.700 4.300 1.700 6.500 0 2.200 1.700 4.300 1.700 6.500 0"/>'),
  gear: ic('<path d="M12 2.800l8 4.600v9.200l-8 4.600-8-4.600V7.400z"/><circle cx="12" cy="12" r="2.600"/>'),
  person: ic('<circle cx="12" cy="7.500" r="3.700"/><path d="M4.500 20.200c0-4 3-6 7.500-6s7.500 2 7.500 6z"/>'), chat: ic('<path d="M12 3.500h1a7.500 7.500 0 0 1 7.500 7.500v7a2 2 0 0 1-2 2H11A7.500 7.500 0 0 1 3.500 12.500V11A7.500 7.500 0 0 1 11 3.500z"/>'),
  notice: ic('<path d="M4 9.500v5h3.500L19 19V5L7.500 9.500zM8 14.500l1 4.500"/>'), faq: ic('<circle cx="12" cy="12" r="8.800"/><path d="M9.500 9.700a2.500 2.500 0 1 1 3.600 2.300c-.8.400-1.100.9-1.100 1.700M12 16.800v.01"/>'),
  level: ic('<path d="M12 3.500c3.500 4 6 7 6 10.300a6 6 0 0 1-12 0c0-3.300 2.500-6.300 6-10.300z"/><path d="M9 14a3 3 0 0 0 3 3"/>'),
  copy: ic('<rect x="8.500" y="8.500" width="11.500" height="11.500" rx="2.500"/><path d="M15.500 8.500V6.500a2.500 2.500 0 0 0-2.500-2.500H6.500A2.500 2.500 0 0 0 4 6.500V13a2.500 2.500 0 0 0 2.500 2.500h2"/>'), reply: ic('<path d="M9.500 6L4 11.500 9.500 17M4.500 11.500H14a6 6 0 0 1 6 6v1"/>'), pause: ic('<path d="M8 5.500v13M16 5.500v13" stroke-width="3"/>'), mic: ic('<rect x="9" y="3.500" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v2.500"/>'), sound: ic('<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10.500v3"/>'), clock: ic('<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5.200l3.300 2"/>'), key: ic('<circle cx="8" cy="15.500" r="4"/><path d="M11 12.500L20 4M16.500 7.500l2.500 2.500"/>'),
  star: ic('<path d="M12 3.800l2.500 5.200 5.700.8-4.100 4 1 5.700-5.100-2.700-5.100 2.700 1-5.700-4.100-4 5.700-.8z"/>'), smile: ic('<circle cx="12" cy="12" r="8.800"/><path d="M8.500 14.200c1.700 2.600 5.300 2.600 7 0M9 9.500v.6M15 9.500v.6"/>'),
  send: ic('<path d="M3.500 5.500l17.500 6-17.500 7 3-6.700zM6.500 11.800l6-.2"/>'), check: ic('<path d="M5 12.500l4.500 4.500L19 7.500"/>'), plus: ic('<path d="M12 5v14M5 12h14"/>'), minus: ic('<path d="M6 12h12"/>'),
  vote: ic('<path d="M5 19.500V6.500a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v13M2.500 19.500h19M8.500 11.500l2.500 2.500 4.500-4.500"/>'), photo: ic('<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><circle cx="9" cy="10" r="1.600"/><path d="M4 17l5-4 3.500 2.500L16 12l4.500 4"/>'),
  calendar: ic('<rect x="4" y="5" width="16" height="15" rx="2.500"/><path d="M4 9.500h16M8.500 3v3.500M15.500 3v3.500"/>'), pen: ic('<path d="M4.500 19.500l1-4.500L16 4.500l3.500 3.500L9 18.500z"/>'), redo: ic('<path d="M4.500 12a7.500 7.500 0 1 0 2.600-5.700L4.500 8.500M4.500 4v4.500H9"/>'), out: ic('<path d="M14 4.500H6.500a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H14M10 12h10.500M17 8.500l3.500 3.500-3.500 3.500"/>'), play: ic('<path d="M7.500 5v14l11.500-7z" fill="currentColor"/>'),
};
const btn = (act, icon, label, cls = '') => `<button class="ic ${cls}" data-do="${act}" aria-label="${label}">${I[icon]}</button>`;
// 채팅방 말풍선 옆 사진: 누르면 프로필이 열린다
const faceBtn = a => `<button class="faceBtn ${badgeOf(a) ? '' : 'plain'}" data-do="go:artist-${a.id}" aria-label="${esc(a.이름)} 프로필 보기">${face(a)}</button>`;
const face = (a, cls = '') => img(a.사진) ? `<img class="face ${cls}" src="${img(a.사진)}" alt="">` : `<span class="face none ${cls}">${ic('<circle cx="12" cy="8.800" r="3.600"/><path d="M4.800 19.500v-.8c0-3.200 3-5.200 7.200-5.200s7.200 2 7.200 5.200v.8z"/>')}</span>`;
const myFace = (cls = '') => S.photo ? `<img class="face ${cls}" src="${img(S.photo)}" alt="">` : `<span class="face none ${cls}">${ic('<circle cx="12" cy="8.800" r="3.600"/><path d="M4.800 19.500v-.8c0-3.200 3-5.200 7.200-5.200s7.200 2 7.200 5.200v.8z"/>')}</span>`;
const badge = '<span class="artist">ARTIST</span>', badgeOf = a => room(a).badge === false ? '' : badge;
const count = n => n > 99 ? '99+' : n;

/* ---------- 아래 탭 세 화면 ---------- */
const TABS = {
  friends: {
    icons: btn('search', 'search', '친구 검색') + btn('go:store', 'store', '스토어'),
    title: 'FRIENDS', hint: '이름 검색',
    body(q) {
      const row = a => `<button class="friend" data-do="go:artist-${a.id}"><span class="dotted ${unread(a) ? 'on' : ''}">${face(a)}</span><b>${esc(a.이름)}</b><small>${esc(a.소개)}</small></button>`;
      const f = subs().filter(a => a.이름.includes(q)), r = recos().filter(a => a.이름.includes(q));
      const mine = `<h2>내 프로필</h2><button class="friend me" data-do="go:me">${myFace()}<b>${esc(S.nick)}</b><small>${esc(S.mood)}</small></button><hr>`;
      if (q && !f.length && !r.length) return empty('찾는 친구가 없어요');
      return `${q ? '' : mine}${f.length ? `<h2>친구 ${f.length}</h2>${f.map(row).join('')}` : ''}${f.length && r.length ? '<hr>' : ''}
        ${r.length ? `<h2><button data-do="fold" aria-expanded="${!UI.fold}">추천 친구 ${r.length}${UI.fold ? I.down : I.up}</button></h2>${UI.fold && !q ? '' : r.map(row).join('')}` : ''}`;
    },
  },
  chats: {
    get icons() { return btn('search', 'search', '채팅방 검색') + btn('edit', 'trash', '채팅방 삭제'); },
    title: 'CHATS', hint: '이름이나 대화 내용 검색',
    body(q) {
      const all = subs().filter(a => !room(a).hid).map(a => ({a, m: lastOf(a)}))
        .filter(({a, m}) => !q || a.이름.includes(q) || roomName(a).includes(q) || timeline(a).some(x => preview(x).includes(q)))
        .sort((x, y) => (x.m?.ts || room(x.a).sub) < (y.m?.ts || room(y.a).sub) ? 1 : -1);
      if (!all.length) return q ? empty('검색 결과가 없어요') : empty('아직 채팅방이 없어요', '친구를 추가하면 여기에 채팅방이 생겨요', 'go:friends', '친구 보러 가기');
      const row = ({a, m}) => {
        const n = unread(a), hit = q && !a.이름.includes(q) && !roomName(a).includes(q) && timeline(a).findLast(x => preview(x).includes(q));
        return `<button class="chat" data-do="${UI.edit ? 'pick' : 'go:chat'}${UI.edit ? ':' : '-'}${a.id}" ${UI.edit ? `aria-pressed="${UI.pick.has(a.id)}"` : ''}>
          ${UI.edit ? `<i class="pick">${I.check}</i>` : ''}${face(a)}<div><b>${esc(roomName(a))}${room(a).mute ? I.bellOff : ''}</b><p>${m ? esc(preview(hit || m)) : '아직 메시지가 없어요'}</p></div><aside>${m ? listDate(m.ts) : ''}${n ? `<em>${count(n)}</em>` : ''}</aside></button>`;
      };
      const fav = all.filter(x => room(x.a).fav), rest = all.filter(x => !room(x.a).fav);
      return `${q || UI.edit ? '' : PUSH.card()}${fav.length ? `<h2>즐겨찾는 채팅방</h2>${fav.map(row).join('')}` : ''}${fav.length && rest.length ? '<hr>' : ''}${rest.length ? `<h2>최근 채팅방</h2>${rest.map(row).join('')}` : ''}`;
    },
  },
  more: {
    icons: btn('go:setup', 'gear', '설정'), title: 'MORE',
    body() {
      const news = NOTICES.length - S.notice;
      const item = (go, icon, t, extra = '') => `<button class="item" data-do="go:${go}">${I[icon]}<span>${t}${extra}</span>${I.next}</button>`;
      return `<button class="mine" data-do="go:me">${myFace('big')}<b>${esc(S.nick)}</b><small>${esc(S.mood) || '상태 메시지를 남겨 보세요'}</small></button><hr>
        ${item('my', 'person', 'My pongdang')}${item('store', 'store', 'STORE')}${item('notice', 'notice', 'Notice', news > 0 ? '<i class="dot"></i>' : '')}
        ${item('faq', 'faq', 'FAQ')}${item('level', 'level', 'pongdang Level')}${item('setup', 'gear', '설정')}`;
    },
  },
};
const empty = (t, d = '', act = '', label = '') => `<div class="empty"><b>${t}</b>${d ? `<p>${d}</p>` : ''}${act ? `<button class="soft" data-do="${act}">${label}</button>` : ''}</div>`;

function homeHtml(tab) {
  const t = TABS[tab], n = unreadAll(), news = NOTICES.length > S.notice;
  const head = UI.find
    ? `<div class="finder"><label>${I.search}<input id="q" type="search" placeholder="${t.hint}" value="${esc(UI.q)}" autocomplete="off" enterkeyhint="search"></label><button data-do="search">취소</button></div>`
    : `<div class="icons">${t.icons}</div>`;
  const nav = UI.edit
    ? `<div class="editbar"><button data-do="edit">취소</button><button data-do="remove" class="danger" ${UI.pick.size ? '' : 'disabled'}>삭제${UI.pick.size ? ` ${UI.pick.size}` : ''}</button></div>`
    : `<nav>${[['friends', 'person', 'FRIENDS'], ['chats', 'chat', 'CHATS'], ['more', 'more', 'MORE']].map(([k, i, l]) =>
        `<button data-do="go:${k}" aria-label="${l}" ${k === tab ? 'aria-current="page"' : ''}>${I[i]}${k === 'chats' && n ? `<em>${count(n)}</em>` : k === 'more' && news ? '<em>N</em>' : ''}</button>`).join('')}</nav>`;
  return `<header>${head}<h1>${t.title}</h1></header><div class="scroll" id="tabBody">${t.body(UI.q)}</div><footer>${nav}</footer>`;
}

/* ---------- 채팅방 ---------- */
const backOf = a => { const r = room(a); return r.bg === 'mine' && r.mine ? {그림: r.mine, 글자: r.mineTone} : BACKS.find(b => b.id === r.bg) || BACKS[0]; };
const jumbo = s => /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\uFE0F|\u200D){1,12}$/u.test(s) && [...s].filter(c => /\p{Extended_Pictographic}/u.test(c)).length <= 3;
const BARS = [7, 12, 17, 10, 15, 20, 12, 8, 16, 19, 11, 14, 7, 16, 10];
const mins = ts => toDate(ts).getTime() / 6e4;

function pollState(p, vote, page, id) {
  const left = Math.ceil((p.end - Date.now()) / 6e4), closed = left <= 0, until = stampOf(new Date(p.end)), fixed = p.opts.some(o => o[1] > 0);
  if (!fixed && CLOUD.on && id) {                            // 모두의 표를 센다. 숫자를 못 읽었으면 내 표만
    const v = CLOUD.counts[id]?.v || (vote != null ? {['o' + vote]: 1} : {}), n = p.opts.map((_, k) => v['o' + k] || 0), all = n.reduce((x, y) => x + y, 0);
    return {closed, when: closed ? '마감된 투표' : page && left < 60 ? `${left}분 남음` : `${dateSlash(until).slice(2)} ${clock(until)}까지`, rate: k => all ? Math.round(n[k] / all * 100) : 0, count: all};
  }
  return {closed, when: closed ? '마감된 투표' : page && left < 60 ? `${left}분 남음` : `${dateSlash(until).slice(2)} ${clock(until)}까지`,
    rate: k => fixed ? p.opts[k][1] : vote === k ? 100 : 0, count: fixed ? null : vote == null ? 0 : 1};   // 결과를 정해 두지 않은 투표는 내 표만 센다
}
const secs = n => `${Math.floor(n / 60)}:${pad(Math.floor(n % 60))}`;
const waves = '<i>' + BARS.map(x => `<s style="height:${x}px"></s>`).join('') + '</i>';

function mediaHtml(m) {
  const {kind, id, dur, poster} = m.media, url = kind === 'video' ? DB.url(id) : img(id), shape = m.media.w ? `style="aspect-ratio:${Math.max(.62, Math.min(1.8, m.media.w / m.media.h))}"` : '';
  if (!url && CLOUD.files[id] && CLOUD.on) {                 // 서버에서 받는 중. 동영상은 누를 때 받는다
    if (kind === 'image') return `<div class="pic" ${shape}>${m.media.tiny ? `<img class="tiny" src="${m.media.tiny}" alt="">` : ''}<i class="spin"></i></div>`;
    if (kind === 'video') return `<button class="pic film" data-do="film:${id}" aria-label="동영상 재생">${img(poster) ? `<img src="${img(poster)}" alt="" ${shape}>` : `<b ${shape}></b>`}<span>${I.play}</span>${dur ? `<small>${secs(dur)}</small>` : ''}</button>`;
    return `<button class="bub voice" data-do="audio:${m.key}" aria-label="음성 메시지 재생"><span>${I.play}${waves}<small>${secs(dur || 0)}</small></span></button>`;
  }
  if (!url) return `<div class="bub lost">${KINDS[kind]} 파일을 찾을 수 없어요</div>`;
  if (kind === 'image') return `<button class="pic" data-do="view:${id}" aria-label="사진 크게 보기"><img src="${url}" alt="" ${m.media.w ? `style="aspect-ratio:${Math.max(.62, Math.min(1.8, m.media.w / m.media.h))}"` : ''}></button>`;
  if (kind === 'video') return `<button class="pic film" data-do="film:${id}" aria-label="동영상 재생"><video src="${url}#t=0.1" preload="metadata" muted playsinline ${m.media.w ? `style="aspect-ratio:${Math.max(.62, Math.min(1.8, m.media.w / m.media.h))}"` : ''}></video><span>${I.play}</span>${dur ? `<small>${secs(dur)}</small>` : ''}</button>`;
  return `<button class="bub voice" data-do="audio:${m.key}" aria-label="음성 메시지 재생"><span>${I.play}${waves}<small>${secs(dur || 0)}</small></span></button>`;
}

function logHtml(a) {
  const r = room(a), all = timeline(a), list = all.slice(-UI.win); let h = all.length > list.length ? '<p class="older"><i class="spin"></i>이전 메시지를 불러오는 중</p>' : '', day = '';
  if (!all.length && UI.typing !== a.id) return `<div class="empty"><b>아직 메시지가 없어요</b><p>${esc(a.이름)}의 첫 메시지를 기다려 주세요</p></div>`;
  list.forEach((m, k) => {
    const prev = list[k - 1], next = list[k + 1], d = m.ts.slice(0, 10), line = m.key === UI.mark;
    if (d !== day) h += `<p class="day">${dateLong(m.ts)}</p>`;
    if (line) h += '<p class="mark">여기부터 새 메시지</p>';
    const cont = prev && prev.by === m.by && prev.ts.slice(0, 10) === day && mins(m.ts) - mins(prev.ts) <= 3 && !line;
    const time = !next || next.by !== m.by || next.ts !== m.ts || next.key === UI.mark ? `<time>${clock(m.ts)}</time>` : '';
    day = d;
    const text = textOf(m); let b = '';
    if (m.poll) {
      const s = pollState(m.poll, r.votes[m.key]);
      b = `<button class="poll" data-do="poll:${m.key}"><small>pongdang 투표</small><span class="cover"><b>투표 시작</b>${I.vote}</span><strong>Q. ${esc(call(m.poll.ask, a.id))}</strong><small>${s.when}</small><span class="act">${s.closed || r.votes[m.key] != null ? '결과 보기' : '투표하기'}${I.next}</span></button>`;
    } else if (m.voice) {
      b = `<button class="bub voice" data-do="voice:${m.key}" aria-label="음성 메시지 ${esc(m.voice)}"><span>${I.play}${waves}<small>${esc(m.voice)}</small></span>${UI.voice.has(m.key) ? `<p>${esc(text)}</p>` : ''}</button>`;
    } else {
      if (m.media) b = mediaHtml(m);
      if (text) { const t = `<div class="${jumbo(text) ? 'jumbo' : 'bub'}">${esc(text)}</div>`; b = b ? `<div class="stack">${b}${t}</div>` : t; }
    }
    const quote = m.quote ? `<div class="quote"><b>${m.by === 'me' ? `${esc(a.이름)}에게 답장` : 'ARTIST의 답장'}</b><p>${esc(m.quote)}</p></div>` : '';
    if (m.by === 'me') h += `<div class="msg mine ${cont ? 'cont' : ''}" data-key="${m.key}">${quote}<div class="line">${time}${b}</div></div>`;
    else h += `<div class="msg ${cont ? 'cont' : ''}" data-key="${m.key}">${cont ? '' : `${faceBtn(a)}<p class="name">${badgeOf(a)}${esc(a.이름)}</p>`}
      ${quote}<div class="line">${b}${time}</div></div>`;
  });
  if (UI.typing === a.id) h += `<div class="msg typing">${faceBtn(a)}<p class="name">${badgeOf(a)}${esc(a.이름)}</p><div class="line"><div class="bub dots" aria-label="입력 중"><s></s><s></s><s></s></div></div></div>`;
  return h;
}

const EMOJI = '😀 😆 😂 🥹 😊 😍 🥰 😘 😎 🤔 😴 😭 😢 😡 😱 🥺 🤭 🫠 🙄 😏 👍 👏 🙏 💪 ✌️ 🫶 👋 🤙 ❤️ 💜 💙 🖤 💔 💕 ✨ 🔥 🎉 🎂 🎁 🎄 ⛄ 🌙 ⭐ ☀️ 🌊 🌸 🍀 🐶 🐱 🐰 🍚 🍜 🍞 ☕ 🧋 🍓'.split(' ');

/* ---------- 밀려 들어오는 화면들 ---------- */
const bar = (title, right = '') => `<header class="bar">${btn('back', 'back', '뒤로')}<h1>${title}</h1><span>${right}</span></header>`;
const accordion = list => list.map(([t, d, sub]) => `<details><summary><span>${sub ? `<small>${sub}</small>` : ''}${t}</span>${I.down}</summary><p>${d}</p></details>`).join('');
const toggle = (key, t, d) => `<button class="set" role="switch" aria-checked="${S.set[key]}" data-do="toggle:${key}"><span>${t}<small>${d}</small></span><i class="switch"></i></button>`;
// 적는 대로 어떻게 불리는지 보여 준다. 비어 있으면 예시 이름으로
const NICK_TIP = '성은 빼고 적어 주세요', hintText = (name, base = '서연') => `“${callAs('{이름아}', name.trim() || base)}, 오늘 뭐 했어?”`;
const hintHtml = (name, base) => `<p class="callHint"><small>이렇게 불려요</small><span id="callHint" data-base="${esc(base || '서연')}">${esc(hintText(name, base))}</span></p>`;
const meForm = label => `<form id="meForm">
    <label class="shot">${myFace('big')}<span>${S.photo ? '사진 바꾸기' : '사진 넣기'}</span><input type="file" id="mePhoto" accept="image/*"></label>
    <label class="field">불릴 이름<input id="meNick" maxlength="10" autocomplete="off" placeholder="${NICK_TIP}" value="${esc(S.nick)}"></label>${hintHtml(S.nick)}
    <label class="field">상태 메시지<input id="meMood" maxlength="20" autocomplete="off" placeholder="20자까지" value="${esc(S.mood)}"></label>
    <button class="cta">${label}</button></form>`;

// 사진 달력에 들어가는 것: 아티스트가 보낸 사진과 동영상
const shotsOf = a => timeline(a).filter(m => m.by === 'ar' && m.media && m.media.kind !== 'audio');
const thumb = ({media: {kind, id, poster}}) => { const u = img(kind === 'video' ? poster : id); return u ? `<img src="${u}" alt="">` : kind === 'image' ? '<i class="spin"></i>' : I.play; };

const birthText = () => S.birth ? S.birth.split('-').map(Number).join('월 ') + '일' : '';
const pick2 = (id, label, n, on) => `<label class="field">${label}<select id="${id}"><option value="">선택</option>${Array.from({length: n}, (_, i) => `<option value="${pad(i + 1)}" ${on === pad(i + 1) ? 'selected' : ''}>${i + 1}${label}</option>`).join('')}</select></label>`;
const meSetHtml = k => {
  const [t, d, max] = {nick: ['닉네임', '아티스트의 메시지에서 이 이름으로 불려요. 채팅방에서 애칭을 따로 정했다면 그 방에서는 애칭으로 불려요.', 10], mood: ['상태 메시지', '내 프로필에 보여요.', 20], birth: ['생일', '이 기기에만 저장되고 나에게만 보여요.']}[k], [m, day] = S.birth.split('-');
  return `<form id="meSetForm" class="sheet" data-k="${k}"><h2>${t}</h2><p>${d}</p>${k === 'birth' ? `<div class="pair2">${pick2('birthM', '월', 12, m)}${pick2('birthD', '일', 31, day)}</div>${S.birth ? '<button type="button" class="soft" data-do="meClear:birth">생일 지우기</button>' : ''}`
    : `<label class="field">${t}<input id="meSetText" maxlength="${max}" autocomplete="off" enterkeyhint="done" placeholder="${k === 'nick' ? NICK_TIP : `${max}자까지`}" value="${esc(S[k])}"></label>${k === 'nick' ? hintHtml(S.nick) : ''}`}<button class="cta">저장</button></form>`;
};

const PAGES = {
  chat(a) {
    const b = backOf(a);
    return {cls: `room ${b.글자}`, style: b.색 ? `background:${b.색}` : `background-image:url("${img(b.그림)}")`, html: `
      <header class="bar" id="roomBar"></header>
      <div class="scroll" id="log" aria-live="polite"></div>
      <footer><button id="toEnd" data-do="toEnd" class="off" aria-label="최신 메시지로">${I.down}</button><div id="modeBar"></div>
        <form id="composer"><button type="button" class="ic" id="plus" hidden data-do="attach" aria-label="사진, 동영상, 음성 보내기">${I.plus}</button>
          <div class="box"><textarea id="text" rows="1" aria-label="메시지 쓰기" autocomplete="off"></textarea><small id="count"></small>${btn('emoji', 'smile', '이모티콘')}</div>
          <button class="ic send" aria-label="보내기">${I.send}</button></form>
        <div id="emoji" hidden>${EMOJI.map(e => `<button type="button" data-do="put:${e}">${e}</button>`).join('')}</div></footer>`};
  },
  artist(a) {
    const r = room(a);
    return {cls: 'artistPage', style: `background-image:linear-gradient(#0003,#0009)${img(a.배경) ? `,url("${img(a.배경)}")` : ''}`, html: `
      <header class="bar">${btn('back', 'x', '닫기')}<h1></h1><span>${r.sub ? btn(`fav:${a.id}`, 'star', '즐겨찾기', r.fav ? 'on' : '') + btn(`artistMenu:${a.id}`, 'more', '메뉴') : ''}</span></header>
      <div class="who"><button data-do="view:${a.사진}" ${img(a.사진) ? '' : 'disabled'} aria-label="프로필 사진 크게 보기">${face(a, 'big')}</button>
        <h2>${badge}${esc(a.이름)}</h2>${a.소개 ? `<p>${esc(a.소개)}</p>` : ''}<span class="org">${esc([a.소속 || a.직업, a.이름].join(' · '))}</span></div>
      <button class="dock" data-do="${r.sub ? 'talk' : 'add'}:${a.id}">${r.sub ? '채팅하기' : 'pongdang 친구추가'}</button>`};
  },
  cal(a) {
    const [y, m] = UI.month.split('-').map(Number), name = `${UI.month}-`, move = d => stampOf(new Date(y, m - 1 + d, 1)).slice(0, 7), label = s => s.replace('-0', '.').replace('-', '.');
    const first = (timeline(a)[0]?.ts || now()).slice(0, 7), prev = move(-1), next = move(1), days = {};
    for (const x of shotsOf(a)) if (x.ts.startsWith(name)) (days[+x.ts.slice(8, 10)] ||= []).push(x);
    const step = (to, ok) => `<button data-do="month:${to}" ${ok ? '' : 'disabled'} aria-label="${label(to)} 보기">${label(to)}</button>`;
    const cell = d => { const l = days[d], x = l?.at(-1); return l ? `<button data-do="day:${name}${pad(d)}" aria-label="${m}월 ${d}일 사진 ${l.length}장">${thumb(x)}<b>${d}</b>${l.length > 1 ? `<em>${l.length}</em>` : ''}</button>` : `<span class="${name + pad(d) === now().slice(0, 10) ? 'today' : ''}">${d}</span>`; };
    return {html: `${bar('사진 달력')}<div class="scroll cal"><nav>${step(prev, prev >= first)}<h2>${label(UI.month)}</h2>${step(next, next <= now().slice(0, 7))}</nav>
      <div class="days">${[...DAYS].map(d => `<i>${d}</i>`).join('')}</div>
      <div class="grid">${'<span></span>'.repeat(new Date(y, m - 1, 1).getDay())}${Array.from({length: new Date(y, m, 0).getDate()}, (_, i) => cell(i + 1)).join('')}</div>
      ${Object.keys(days).length ? '' : '<p class="none">이 달에는 받은 사진이 없어요</p>'}</div>`};
  },
  me: () => ({cls: 'artistPage', style: `background-image:linear-gradient(#0002,#000a)${`,url("${img(S.cover) || img('bg-sky')}")`}`, html: `
      <header class="bar">${btn('back', 'x', '닫기')}<h1></h1><span></span></header>
      <div class="who self"><button data-do="view:${S.photo}" ${img(S.photo) ? '' : 'disabled'} aria-label="내 사진 크게 보기">${myFace('big')}</button>
        <h2>${esc(S.nick)}</h2>${S.mood ? `<p>${esc(S.mood)}</p>` : ''}${S.birth ? `<p class="birth">${I.cake}${birthText()}</p>` : ''}
        <button class="edit" data-do="go:profile"><i>${I.gear}</i>프로필 편집</button></div>`}),
  profile: () => ({html: `${bar('프로필 편집')}<div class="scroll mineEdit">
      <div class="cover2" ${img(S.cover) ? `style="background-image:url('${img(S.cover)}')"` : ''}><label aria-label="배경 사진 바꾸기">${I.camera}<input type="file" id="meCover" accept="image/*"></label></div>
      <div class="card2"><label class="shot2" aria-label="프로필 사진 바꾸기">${myFace('big')}<i>${I.camera}</i><input type="file" id="mePhoto" accept="image/*"></label>
      ${[['nick', '닉네임', S.nick], ['mood', '상태 메시지', S.mood, ''], ['birth', '생일 (선택)', birthText(), '생일은 이 기기에만 저장되고 나에게만 보여요']].map(([k, t, v, d]) => `<button class="row2" data-do="meSet:${k}"><span><small>${t}</small><b class="${v ? '' : 'none'}">${esc(v) || '미등록'}</b>${d ? `<small>${d}</small>` : ''}</span>${I.next}</button>`).join('')}
      ${S.photo || S.cover ? `<div class="undo2">${S.photo ? '<button class="soft" data-do="meClear:photo">기본 프로필 사진으로</button>' : ''}${S.cover ? '<button class="soft" data-do="meClear:cover">기본 배경으로</button>' : ''}</div>` : ''}</div></div>`}),
  hello: () => ({cls: 'hello', html: `<div class="scroll pad"><h1>아티스트가 뭐라고 부르면 좋을까요?</h1><p>메시지 속에서 이 이름으로 불려요. 나중에 언제든 바꿀 수 있어요.</p>${meForm('시작하기')}</div>`}),
  my() {
    const all = subs(), sum = f => all.reduce((n, a) => n + f(room(a)), 0);
    return {html: `${bar('My pongdang')}<div class="scroll pad"><dl class="stats"><div><dt>구독</dt><dd>${all.length}</dd></div><div><dt>보낸 답장</dt><dd>${sum(r => r.items.filter(x => x.by === 'me').length)}</dd></div><div><dt>참여한 투표</dt><dd>${sum(r => Object.keys(r.votes).length)}</dd></div></dl>
      <h2>구독 중</h2>${all.map(a => `<div class="sub"><button data-do="go:artist-${a.id}">${face(a)}<span><b>${esc(a.이름)}</b><small>${daysSince(room(a).sub)}일째 함께</small></span></button><button class="soft" data-do="unsub:${a.id}">해지</button></div>`).join('') || empty('구독 중인 아티스트가 없어요', '', 'go:store', 'STORE 가기')}</div>`};
  },
  store: () => ({html: `${bar('STORE')}<div class="scroll pad"><p class="lead">구독하면 아티스트의 메시지를 받을 수 있어요. 체험이라 결제는 되지 않아요.</p>
      ${ARTISTS.map(a => `<div class="sub"><button data-do="go:artist-${a.id}">${face(a)}<span><b>${esc(a.이름)}</b><small>${esc([a.직업, a.소속].filter(Boolean).join(' · '))}</small></span></button>${room(a).sub ? '<span class="done">구독 중</span>' : `<button class="soft pt" data-do="add:${a.id}">구독</button>`}</div>`).join('')}</div>`}),
  notice: () => ({html: `${bar('Notice')}<div class="scroll pad">${accordion(NOTICES.map(n => [n.제목, n.내용, n.날짜]))}</div>`}),
  faq: () => ({html: `${bar('FAQ')}<div class="scroll pad">${accordion(FAQS)}</div>`}),
  level() {
    const l = level(), pct = l.next ? Math.round((l.days - l.from) / (l.next - l.from) * 100) : 100;
    return {html: `${bar('pongdang Level')}<div class="scroll pad"><div class="lv">${I.level}<strong>Lv.${l.lv}</strong><p>가장 오래 구독한 날 ${l.days}일</p><i><s style="width:${pct}%"></s></i><small>${l.next ? `다음 레벨까지 ${l.next - l.days}일` : '최고 레벨이에요'}</small></div>
      <h2>레벨별 답장 글자 수</h2>${LEVELS.map(([d, n], i) => `<div class="step ${i + 1 === l.lv ? 'on' : ''}"><b>Lv.${i + 1}</b><span>${i ? `${d}일부터` : '구독 시작'}</span><span>${n}자</span></div>`).join('')}</div>`};
  },
  setup: () => ({html: `${bar('설정')}<div class="scroll pad"><h2>알림</h2>
      ${PUSH.row()}${toggle('banner', '앱 안에서 알림', '다른 화면을 볼 때 위쪽에 알려 줘요')}
      <h2>채팅</h2>${toggle('typing', '입력 중 표시', '메시지가 오기 전에 점 세 개가 나와요')}
      <div class="set"><span>글자 크기</span><div class="seg" role="radiogroup" aria-label="글자 크기">${['작게', '보통', '크게'].map((t, i) => `<button role="radio" aria-checked="${S.set.size === i}" data-do="size:${i}">${t}</button>`).join('')}</div></div>
      ${OWNER.on ? `<h2>관리</h2><button class="item flat" data-do="go:admin"><span>관리자 화면</span>${I.next}</button>` : ''}
      <h2>계정</h2><button class="item flat" data-do="go:me"><span>내 프로필 바꾸기</span>${I.next}</button><button class="item flat danger" data-do="reset"><span>모든 데이터 초기화</span></button>
      <p class="fine">pongdang과 등장인물, 메시지는 모두 가상이에요. ${CLOUD.on ? '불릴 이름과 답장은 아티스트에게 전달돼요.' : '이름, 답장, 투표는 이 기기에만 저장되고 어디에도 전송되지 않아요.'}</p></div>`}),
  option(a) {
    const r = room(a), row = (act, t, d, v) => `<button class="set" data-do="${act}"><span>${t}${d ? `<small>${d}</small>` : ''}</span><em>${esc(v)}</em>${I.next}</button>`;
    return {html: `${bar('채팅방 설정')}<div class="scroll pad option">
      ${row('roomSet:name', '채팅방 이름', '', roomName(a))}
      ${row('roomSet:nick', '애칭 설정', 'ARTIST가 불러 줄 애칭을 정할 수 있어요', nickOf(a.id))}<hr>
      ${row(`go:back-${a.id}`, '배경 설정', '', '')}
      <button class="set" role="switch" aria-checked="${r.badge !== false}" data-do="roomBadge"><span>ARTIST 뱃지 설정</span><i class="switch"></i></button><hr>
      ${row('again', '대화 처음부터 보기', '내 답장과 투표가 지워져요', '')}</div>`};
  },
  back(a) {
    const r = room(a);
    return {html: `${bar('채팅방 배경')}<div class="scroll pad"><div class="backs">${BACKS.map(b => `<button data-do="back2:${b.id}" aria-pressed="${r.bg === b.id}"><i style="${b.색 ? `background:${b.색}` : `background-image:url('${img(b.그림)}')`}">${I.check}</i>${b.이름}</button>`).join('')}
      <label class="${r.bg === 'mine' ? 'on' : ''}"><i ${r.mine ? `style="background-image:url('${img(r.mine)}')"` : ''}>${r.bg === 'mine' ? I.check : I.photo}</i>내 사진<input type="file" id="backPhoto" accept="image/*"></label></div></div>`};
  },
};

/* ---------- 투표 화면, 투표 만들기, 메뉴 ---------- */
function pollHtml(a, m, pick) {
  const r = room(a), vote = r.votes[m.key], s = pollState(m.poll, vote, true, m.id), done = s.closed || (vote != null && pick == null), on = pick ?? vote;
  return `<header class="bar">${btn('close', 'x', '닫기')}<h1></h1><span></span></header><div class="scroll pad"><div class="asker">${face(a)}<span><b>${badgeOf(a)}${esc(a.이름)}</b><small>${dateSlash(m.ts)} ${clock(m.ts)}</small></span></div>
    <h2 class="ask">${esc(call(m.poll.ask, a.id))}</h2><p class="when">${s.when}${!done ? '' : s.count == null ? ' · 전체 구독자 투표 결과' : OWNER.on ? ` · ${s.count}명 참여 (관리자에게만 보여요)` : ''}</p>
    <div role="radiogroup" aria-label="${esc(call(m.poll.ask, a.id))}">${m.poll.opts.map(([t], k) => `<button class="opt ${done ? 'done' : ''}" role="radio" aria-checked="${k === on}" data-do="pickOpt:${k}" ${done ? 'disabled' : ''}>${done ? `<s style="width:${s.rate(k)}%"></s>` : ''}<i>${I.check}</i><span>${esc(call(t, a.id))}</span>${done ? `<em>${s.rate(k)}%</em>` : ''}</button>`).join('')}</div></div>
    ${s.closed ? '<button class="dock wide" disabled>투표가 끝났어요</button>' : done ? '<button class="dock wide quiet" data-do="revote">다시 투표하기</button>' : `<button class="dock wide" data-do="vote" ${on == null ? 'disabled' : ''}>투표하기</button>`}`;
}
const makePollHtml = () => `<form id="pollForm" class="sheet"><h2>투표 만들기</h2><p>아티스트가 연 투표처럼 채팅방에 올라가요. ${CLOUD.on ? '모두에게 보여요.' : '이 기기에서만 보여요.'}</p>
  <label class="field">투표 제목<input id="pAsk" maxlength="30" autocomplete="off" placeholder="무엇을 물어볼까요?"></label>
  <div class="field">투표 항목<div id="pOpts">${[1, 2].map(optField).join('')}</div><button type="button" class="soft" data-do="moreOpt">항목 추가</button></div>
  <div class="field">마감 시간<div class="seg" role="radiogroup" aria-label="마감 시간">${[[10, '10분'], [60, '1시간'], [1440, '하루']].map(([n, t], i) => `<button type="button" role="radio" aria-checked="${!i}" data-do="until:${n}">${t}</button>`).join('')}</div></div>
  <button class="cta">투표 올리기</button></form>`;
const optField = n => `<div class="optField"><input maxlength="20" autocomplete="off" placeholder="항목 ${n}" aria-label="투표 항목 ${n}">${n > 2 ? `<button type="button" class="ic" data-do="lessOpt" aria-label="항목 지우기">${I.minus}</button>` : ''}</div>`;
// 채팅방 오른쪽에서 열리는 메뉴
const drawerHtml = a => {
  const r = room(a), who = (go, f, name) => `<button class="friend" data-do="go:${go}">${f}<b>${name}</b></button>`;
  return `<div class="drawer" role="dialog" aria-label="채팅방 메뉴"><header>${btn('roomMute', r.mute ? 'bellOff' : 'bell', r.mute ? '이 채팅방 알림 켜기' : '이 채팅방 알림 끄기', r.mute ? 'mute' : '')}${btn(`fav:${a.id}`, 'star', r.fav ? '즐겨찾기 해제' : '즐겨찾기', r.fav ? 'on' : 'mute')}</header>
    <div class="scroll">${who('me', myFace(), esc(nickOf(a.id)))}${who(`artist-${a.id}`, face(a, 'ring'), badge + esc(a.이름))}
      ${OWNER.on ? `<div class="owner"><button data-do="asArtist">${I.pen}<span>${UI.asArtist ? '아티스트로 쓰기 끄기' : '아티스트로 쓰기'}</span></button><button data-do="makePoll">${I.vote}<span>투표 만들기</span></button></div>` : ''}</div>
    <div class="duo"><button data-do="cal">${I.grid}<span>사진 달력</span></button><button data-do="go:option-${a.id}">${I.gear}<span>채팅방 설정</span></button></div>
    <button class="leave" data-do="leave">채팅방 나가기${I.arrow}</button></div>`;
};
const roomSetHtml = (a, k) => {
  const r = room(a), [t, d, ph] = {name: ['채팅방 이름', '채팅방 위쪽과 목록에 보여요. 나에게만 보여요.', a.이름], nick: ['애칭 설정', `${esc(a.이름)}의 메시지에서 이 애칭으로 불려요.`, S.nick]}[k];
  return `<form id="roomSetForm" class="sheet" data-k="${k}"><h2>${t}</h2><p>${d}</p><label class="field">${k === 'name' ? '이름' : '애칭'}<input id="roomSetText" maxlength="${k === 'name' ? 14 : 10}" autocomplete="off" enterkeyhint="done" placeholder="${esc(ph)}" value="${esc(r[k] || '')}"></label>${k === 'nick' ? hintHtml(r.nick || '', S.nick) : ''}
    <p class="fine">비워 두면 “${esc(ph)}”${k === 'name' ? '으로 보여요' : '(으)로 불려요'}</p><button class="cta">저장</button></form>`;
};
const menuHtml = list => `<div class="sheet menu">${list.filter(Boolean).map(([act, icon, t, cls = '']) => `<button class="item ${cls}" data-do="${act}">${I[icon]}<span>${t}</span></button>`).join('')}</div>`;

const canRecord = window.top === window && !!navigator.mediaDevices?.getUserMedia && 'MediaRecorder' in window;
const attachHtml = () => `<div class="sheet menu"><label class="item">${I.photo}<span>사진·동영상</span><input type="file" id="sendMedia" accept="image/*,video/*"></label>
  <label class="item">${I.sound}<span>음성 파일</span><input type="file" id="sendAudio" accept="audio/*"></label>
  ${canRecord ? `<button class="item" data-do="record">${I.mic}<span>목소리 녹음</span></button>` : ''}<button class="item" data-do="makePoll">${I.vote}<span>투표 만들기</span></button></div>`;
