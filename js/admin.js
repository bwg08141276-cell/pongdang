/* 관리자 화면: #admin (아티스트 목록), #studio-아이디 (보내기 · 기록 · 자동 · 프로필)
   여기서 바꾼 내용은 모두 C 에 담겨 이 기기에만 저장된다 */
const draftOf = id => C.drafts[id] ||= {list: [{text: ''}], gap: 3, vary: true, when: ''};
const GAPS = [[1, '1초'], [3, '3초'], [10, '10초'], [60, '1분']];
const localInput = t => stampOf(new Date(t)).replace(' ', 'T');
const pending = a => postsOf(a.id).filter(p => !p.gone && p.due > Date.now()).sort((x, y) => x.due - y.due);
const filled = d => d.text?.trim() || d.media || (d.poll && d.poll.ask.trim() && readPoll(linesOf(d.poll.opts)).length > 1);
const seg = (act, list, on, label) => `<div class="seg" role="radiogroup" aria-label="${label}">${list.map(([k, t]) => `<button type="button" role="radio" aria-checked="${k === on}" data-do="${act}:${k}">${t}</button>`).join('')}</div>`;

const gateHtml = () => `${bar('관리자')}<div class="scroll pad">${CLOUD.ready ? `<form id="gateForm"><p class="lead">관리자만 들어갈 수 있어요.</p>
  <label class="field">이메일<input id="gateMail" type="email" autocomplete="username" autocapitalize="none" spellcheck="false"></label>
  <label class="field">비밀번호<input id="gatePw" type="password" autocomplete="current-password"></label><button class="cta">로그인</button></form>` : empty('서버에 연결하는 중이에요', '오래 걸리면 인터넷 연결을 확인해 주세요')}</div>`;
const fillGate = () => { if (open?.name === 'studio' && !OWNER.on) go('admin'); else if (open?.name === 'admin') { fill(); app.classList.toggle('wide', OWNER.on); } };
PAGES.admin = () => !OWNER.on || CLOUD.on && !CLOUD.ready ? {html: gateHtml()} : ({cls: 'desk', html: `${bar('관리자', btn('newArtist', 'plus', '아티스트 추가'))}<div class="scroll pad">
  <p class="lead">${CLOUD.on ? '여기서 보낸 메시지는 링크로 들어온 모두에게 보여요.' : '미리보기에서는 쓴 내용이 이 기기에만 저장돼요.'}</p>
  ${ARTISTS.map(a => { const n = pending(a).length; return `<button class="friend" data-do="go:studio-${a.id}">${face(a)}<b>${esc(a.이름)}</b><small>${n ? `예약 ${n}개` : room(a).sub ? '' : '구독 안 함'}</small>${I.next}</button>`; }).join('') || empty('아티스트가 없어요', '오른쪽 위 + 버튼으로 추가해 보세요')}
  ${C.added.some(x => C.artists[x.id]?.지움) || BASE.some(x => C.artists[x.id]?.지움) ? '<button class="soft back" data-do="restore">지운 아티스트 되돌리기</button>' : ''}
  ${CLOUD.on ? '<button class="soft back" data-do="lock">로그아웃</button>' : ''}</div>`});

PAGES.studio = a => ({cls: 'desk', html: `${bar(esc(a.이름), btn(`go:chat-${a.id}`, 'chat', '채팅방 보기'))}
  <div class="tabs" role="tablist">${[['send', '보내기'], ['fans', '답장'], ['log', '기록'], ['auto', '자동'], ['info', '프로필']].map(([k, t]) => `<button role="tab" aria-selected="${UI.atab === k}" data-do="atab:${k}">${t}</button>`).join('')}</div>
  <div class="scroll pad" id="studio">${STUDIO[UI.atab](a)}</div>${UI.atab === 'send' ? `<footer id="sendBar" data-now="${esc(sendBar(a))}">${sendBar(a)}</footer>` : ''}`});

function sendBar(a) {
  const d = draftOf(a.id), n = d.list.filter(filled).length;
  return `<button class="dock wide" data-do="sendAll" ${n ? '' : 'disabled'}>${n ? `${n}개 ${d.when ? '예약하기' : '보내기'}` : '보낼 메시지를 써 주세요'}</button>`;
}
const STUDIO = {
  send(a) {
    const d = draftOf(a.id);
    return `<div class="set lined"><span>간격</span>${seg('gap', GAPS, d.gap, '메시지 간격')}<label class="num"><input type="number" inputmode="numeric" min="0" max="3600" data-a="gap" value="${d.gap}" aria-label="간격(초)">초</label></div>
      <button class="set lined" role="switch" aria-checked="${d.vary}" data-do="vary"><span>간격을 조금씩 다르게<small>사람이 치는 것처럼 들쭉날쭉하게 보내요</small></span><i class="switch"></i></button>
      <div class="set lined"><span>보내는 때</span>${seg('when', [['now', '지금'], ['later', '예약']], d.when ? 'later' : 'now', '보내는 때')}</div>
      ${d.when ? `<label class="field at">예약 시각<input type="datetime-local" data-a="when" value="${d.when}"></label>` : ''}
      <div class="drafts">${d.list.map((m, i) => draftHtml(m, i, d.list.length)).join('')}</div>
      <div class="adds"><button class="soft" data-do="addDraft">메시지 추가</button><button class="soft" data-do="addPoll">투표 추가</button><button class="soft" data-do="paste">여러 줄 붙여넣기</button>${AI.provider ? '<button class="soft pt" data-do="aiDraft">AI 초안</button>' : ''}</div>
      <p class="fine">{이름아}라고 쓰면 “${esc(call('{이름아}'))}”, {이름}은 “${esc(call('{이름}'))}”처럼 팬이 정한 이름으로 바뀌어요.</p>`;
  },
  fans(a) {
    if (UI.fansOf !== a.id) watchFans(a, 50);
    const list = CLOUD.on ? UI.fans : room(a).items.filter(x => x.by === 'me').map(x => ({id: x.id, nick: S.nick, text: x.text, quote: x.quote, kind: x.media?.kind, ts: x.ts})).reverse();
    if (!list) return UI.fansFail ? empty('답장을 불러오지 못했어요', '로그인이 풀렸거나 연결이 끊겼어요', 'go:admin', '관리자 첫 화면으로') : '<p class="older"><i class="spin"></i>답장을 불러오는 중</p>';
    return `${CLOUD.on ? '' : '<p class="lead">미리보기에서는 내가 보낸 답장만 보여요. 배포하면 모든 팬의 답장이 여기에 모여요.</p>'}${list.map(x => `<button class="entry fan" data-do="fan:${x.id}"><span>${x.quote ? `<small>“${esc(x.quote)}”에 답장</small>` : ''}${esc([x.kind && `[${KINDS[x.kind]}]`, x.text].filter(Boolean).join(' '))}<small>${esc(x.nick)} · ${dateSlash(x.ts).slice(5)} ${clock(x.ts)}</small></span></button>`).join('') || empty('아직 받은 답장이 없어요', '팬이 답장을 보내면 여기에 모여요')}
      ${CLOUD.on && list.length >= UI.fansMax ? '<button class="soft" data-do="moreFans">이전 답장 더 보기</button>' : ''}`;
  },
  log(a) {
    const wait = pending(a), list = timeline(a, true).filter(m => m.by === 'ar').reverse(), rest = room(a).sub ? a.대본.slice(room(a).n).map((m, k) => ({...m, key: 's' + (room(a).n + k)})).filter(m => !editOf(a, m.key)?.gone) : [];
    const row = (key, when, m) => `<button class="entry" data-do="editMsg:${key}"><time>${when}</time><span>${m.quote ? `<small>답장 · ${esc(m.quote)}</small>` : ''}${esc(m.poll ? `[투표] ${m.poll.ask}` : [m.media && `[${KINDS[m.media.kind]}]`, m.voice && '[음성 메시지]', editOf(a, key)?.text ?? m.text].filter(Boolean).join(' '))}</span>${I.next}</button>`;
    const short = ts => `${ts.slice(5, 10).replace('-', '/')}<br>${ts.slice(11)}`;
    return `${wait.length ? `<h2>예약됨 ${wait.length}</h2>${wait.map(p => row('x' + p.id, short(stampOf(new Date(p.due))), p)).join('')}` : ''}
      ${rest.length ? `<h2>첫 답장 뒤에 이어서 올 메시지 ${rest.length}</h2>${rest.map(m => row(m.key, '대기', m)).join('')}` : ''}
      <h2>보낸 메시지 ${list.length}</h2>${list.map(m => row(m.key, short(m.ts), m)).join('') || empty('보낸 메시지가 없어요')}`;
  },
  auto(a) {
    const t = a.말걸기;
    return `<h2>시간대별 인사</h2><p class="lead">한 줄이 하루치예요. 여러 줄을 쓰면 날마다 다른 말을 골라요. / 로 나누면 메시지 두 개로 보내요.</p>
      ${a.인사.map((g, i) => `<div class="auto"><div class="head"><input type="time" data-a="g:${i}:시각" value="${g.시각}" aria-label="인사 시각"><button class="switchBtn" role="switch" aria-checked="${!g.꺼짐}" data-do="gOn:${i}" aria-label="인사 켜기"><i class="switch"></i></button><button class="ic" data-do="gDel:${i}" aria-label="인사 지우기">${I.trash}</button></div>
        <div class="week">${[...DAYS].map((d, k) => `<button aria-pressed="${g.요일.includes(k)}" data-do="gDay:${i}.${k}" aria-label="${d}요일">${d}</button>`).join('')}</div>
        <textarea rows="4" data-a="g:${i}:말" placeholder="좋은 아침 / 잘 잤어?" aria-label="인사말">${esc(g.말)}</textarea></div>`).join('')}
      <button class="soft" data-do="gAdd">인사 추가</button>
      <h2>먼저 말 걸기</h2><p class="lead">오전 11시부터 밤 10시 사이, 정하지 않은 시각에 먼저 말을 걸어요.</p>
      <div class="set lined"><span>하루에</span>${seg('talks', [[0, '안 함'], [1, '1번'], [2, '2번'], [3, '3번']], t.횟수, '하루 횟수')}</div>
      <div class="auto"><textarea rows="5" data-a="talk" placeholder="뭐 해?" aria-label="먼저 걸 말">${esc(t.말)}</textarea></div>
      <p class="fine">앱을 닫아 둔 동안 보냈어야 할 메시지는 다음에 열 때 도착해요. 휴대폰 잠금 화면 알림은 오지 않아요.</p>`;
  },
  info(a) {
    const f = (k, t, n, hint = '') => `<label class="field">${t}<input data-a="i:${k}" maxlength="${n}" autocomplete="off" placeholder="${hint}" value="${esc(a[k])}"></label>`;
    const area = (k, t, hint) => `<label class="field">${t}<textarea rows="3" data-a="i:${k}" placeholder="${hint}">${esc(a[k])}</textarea></label>`;
    return `<div class="shots"><label class="shot">${face(a, 'big')}<span>프로필 사진</span><input type="file" data-file="사진" accept="image/*"></label>
        <label class="shot"><i class="wall" ${img(a.배경) ? `style="background-image:url('${img(a.배경)}')"` : ''}></i><span>프로필 배경</span><input type="file" data-file="배경" accept="image/*"></label></div>
      ${f('이름', '이름', 12)}${f('소개', '소개 문구', 30, '프로필에 보이는 한마디')}${f('직업', '직업', 12, '배우')}${f('소속', '소속', 24, '소속사 이름')}
      ${area('성격', '성격', '어떤 사람인지 써 주세요')}${area('말투', '말투', '짧은 반말, 퉁명스러움처럼 써 주세요')}
      <button class="soft" data-do="copyPrompt">AI에게 줄 설명 복사</button>
      <p class="fine">성격, 말투, 최근 대화를 묶어서 복사해요. AI에게 붙여넣고, 받은 글은 ‘보내기’의 ‘여러 줄 붙여넣기’에 넣으면 돼요.</p>
      ${BASE.some(b => b.id === a.id) ? `<button class="set lined" role="switch" aria-checked="${!a.대본숨김}" data-do="script"><span>처음 들어 있던 대화<small>끄면 내가 쓴 메시지만 남아요</small></span><i class="switch"></i></button>` : ''}
      <button class="item flat danger" data-do="delArtist"><span>아티스트 지우기</span></button>`;
  },
};
function draftHtml(m, i, n) {
  const tool = (act, icon, t, off) => `<button class="ic" data-do="${act}:${i}" aria-label="${t}" ${off ? 'disabled' : ''}>${I[icon]}</button>`;
  return `<div class="draft"><div class="body">
    ${m.quote != null ? `<input data-a="d:${i}:quote" value="${esc(m.quote)}" maxlength="60" autocomplete="off" placeholder="인용할 팬의 답장" aria-label="인용할 팬의 답장">` : ''}
    ${m.media ? `<div class="thumb">${m.media.kind === 'image' ? `<img src="${img(m.media.id)}" alt="">` : m.media.kind === 'video' ? `<video src="${img(m.media.id)}#t=0.1" muted playsinline preload="metadata"></video>` : `<span>${I.sound}음성 ${secs(m.media.dur || 0)}</span>`}<button class="ic" data-do="dropMedia:${i}" aria-label="첨부 빼기">${I.x}</button></div>` : ''}
    ${m.poll ? `<input data-a="d:${i}:ask" value="${esc(m.poll.ask)}" maxlength="30" autocomplete="off" placeholder="투표 제목" aria-label="투표 제목"><textarea rows="3" data-a="d:${i}:opts" placeholder="한 줄에 항목 하나씩&#10;자른다 27&#10;놔둔다 73" aria-label="투표 항목">${esc(m.poll.opts)}</textarea><small>뒤에 숫자를 쓰면 그 비율이 결과로 나와요.</small>${seg('dur' + i, [[10, '10분'], [60, '1시간'], [1440, '하루']], m.poll.dur, '투표 마감')}`
      : `<textarea rows="2" data-a="d:${i}:text" placeholder="메시지 ${i + 1}" aria-label="메시지 ${i + 1}">${esc(m.text)}</textarea>`}</div>
    <div class="tools">${m.poll ? '' : `<label class="ic" aria-label="사진이나 동영상 붙이기">${I.photo}<input type="file" data-draft="${i}" accept="image/*,video/*"></label><label class="ic" aria-label="음성 파일 붙이기">${I.sound}<input type="file" data-draft="${i}" accept="audio/*"></label>${tool('quoteOn', 'reply', '팬 답장 인용')}`}<i></i>${tool('up', 'up', '위로', !i)}${tool('down', 'down', '아래로', i === n - 1)}${tool('dropDraft', 'trash', '메시지 빼기')}</div></div>`;
}

/* ---------- 팬 답장: 탭을 보는 동안만 서버를 지켜본다 ---------- */
function watchFans(a, n) {
  stopFans(); UI.fansOf = a.id; UI.fansMax = n; if (!CLOUD.on) return;
  UI.fansStop = CLOUD.watchReplies(a, n, list => { UI.fans = list; UI.fansFail = !list; if (open?.name === 'studio' && UI.atab === 'fans' && !layer.innerHTML) redo(); });
}
function stopFans() { UI.fansStop?.(); UI.fansStop = UI.fansOf = UI.fans = null; }
const fanOf = id => CLOUD.on ? UI.fans?.find(x => x.id === id) : room(open.a).items.filter(x => x.id === id).map(x => ({...x, kind: x.media?.kind}))[0];

/* ---------- 입력칸 ---------- */
const change = v => { const ok = setArtist(open.a.id, v); open.a = artist(open.a.id); if (!ok) toast('저장 공간이 부족해요'); };
const drawSend = () => { const b = $('#sendBar'), h = b && sendBar(open.a); if (b && b.dataset.now !== h) { b.innerHTML = h; b.dataset.now = h; } };      // 누르는 도중에 버튼이 바뀌지 않게, 달라졌을 때만
const redo = () => { const s = $('#studio'), at = s.scrollTop; s.innerHTML = STUDIO[UI.atab](open.a); s.scrollTop = at; drawSend(); };
function adminInput(t) {
  const [k, i, f] = t.dataset.a.split(':'), a = open.a, d = draftOf(a.id), v = t.value;
  if (k === 'gap') { d.gap = Math.max(0, Math.min(3600, +v || 0)); $('#studio .seg').querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', b.dataset.do === `gap:${d.gap}`)); }
  if (k === 'when') d.when = v || localInput(Date.now() + 36e5);
  if (k === 'd') { const m = d.list[i]; if (f === 'ask' || f === 'opts') m.poll[f] = v; else m[f] = v; }
  if (k === 'g' && (f !== '시각' || v)) change({인사: a.인사.map((g, n) => n === +i ? {...g, [f]: v, ...(f === '시각' && {since: Date.now()})} : g)});
  if (k === 'talk') change({말걸기: {...a.말걸기, 말: v}});
  if (k === 'i') { if (i === '이름' && !v.trim()) return; change({[i]: v}); if (i === '이름') $('.bar h1', open.el).textContent = v; drawHome(); return; }
  saveC(); drawSend();
}
async function adminFile(t, f) {
  const a = open.a;
  if (t.dataset.file) { const m = await saveImage(f, t.dataset.file === '사진' ? 640 : 1600); if (m) { change({[t.dataset.file]: m.id}); redo(); drawHome(); } }
  if (t.dataset.draft) { const m = await saveMedia(f); if (m) { draftOf(a.id).list[t.dataset.draft].media = m; saveC(); toast(''); if (open?.a?.id === a.id && open.name === 'studio') redo(); } }
}
const studioList = () => { if (UI.atab === 'log' && !layer.innerHTML) redo(); };

/* ---------- 버튼 ---------- */
function installAdmin(DO) {
  const D = () => draftOf(open.a.id), keep = () => { saveC(); redo(); };
  Object.assign(DO, {
    lock() { ask('로그아웃할까요?', '보낸 메시지는 그대로 남아요.', '로그아웃', () => { CLOUD.logout(); go('more'); }); },
    newArtist() { show(`<form id="artistForm" class="sheet"><h2>아티스트 추가</h2><p>추가하면 바로 친구가 되고 채팅방이 생겨요.</p><label class="field">이름<input id="aName" maxlength="12" autocomplete="off"></label><button class="cta">추가</button></form>`, 'dim'); },
    restore() { for (const k in C.artists) delete C.artists[k].지움; buildArtists(); saveC(); fill(); drawHome(); },
    fan(id) { show(menuHtml([[`fanQuote:${id}`, 'reply', '골라서 답장 쓰기'], [`fanCopy:${id}`, 'copy', '복사'], CLOUD.on && [`fanDel:${id}`, 'trash', '지우기', 'danger']]), 'dim'); },
    fanQuote(id) { const x = fanOf(id), l = D().list; if (!x) return; const m = {text: '', quote: (x.text || `[${KINDS[x.kind]}]`).slice(0, 60)}; if (l.length === 1 && !filled(l[0])) l[0] = m; else l.push(m); saveC(); DO.atab('send'); $('.draft:last-child textarea').focus(); },
    fanCopy(id) { copyText(fanOf(id)?.text || ''); },
    fanDel(id) { const a = open.a; ask('이 답장을 지울까요?', '받은 답장 목록에서 사라지고 되돌릴 수 없어요.', '지우기', () => CLOUD.unreply(a, {rid: id})); },
    moreFans() { watchFans(open.a, UI.fansMax + 50); },
    atab(k) { if (k !== 'fans') stopFans(); UI.atab = k; fill(); $('#studio').scrollTop = 0; },
    gap(n) { D().gap = +n; keep(); }, vary() { D().vary = !D().vary; keep(); },
    when(k) { D().when = k === 'later' ? localInput(Date.now() + 36e5) : ''; keep(); },
    addDraft() { D().list.push({text: ''}); keep(); $('.draft:last-child textarea').focus(); },
    addPoll() { D().list.push({poll: {ask: '', opts: '', dur: 60}}); keep(); $('.draft:last-child input').focus(); },
    up(i) { const l = D().list; l.splice(i - 1, 0, ...l.splice(i, 1)); keep(); }, down(i) { DO.up(+i + 1); },
    dropDraft(i) { const l = D().list; l.splice(i, 1); if (!l.length) l.push({text: ''}); keep(); },
    dropMedia(i) { delete D().list[i].media; keep(); },
    quoteOn(i) { const m = D().list[i]; if (m.quote == null) m.quote = ''; else delete m.quote; keep(); },
    dur(n, el) { D().list[el.closest('.draft').querySelector('[data-a]').dataset.a.split(':')[1]].poll.dur = +n; keep(); },
    paste() { show(`<form id="pasteForm" class="sheet"><h2>여러 줄 붙여넣기</h2><p>한 줄이 메시지 하나가 돼요.</p><textarea id="pasteText" class="boxed" rows="8" aria-label="붙여넣을 글"></textarea><button class="cta">목록에 넣기</button></form>`, 'dim'); },
    async aiDraft(_, el) { el.disabled = true; el.textContent = '쓰는 중'; try { addLines(await AI.draft(open.a)); } catch { toast('AI가 답하지 않았어요'); } keep(); },
    sendAll() {
      const a = open.a, d = D(), list = d.list.filter(filled), t0 = d.when ? ms(d.when.replace('T', ' ')) : Date.now();
      if (d.when && t0 < Date.now()) return toast('예약 시각이 이미 지났어요');
      let due = t0;
      list.forEach((m, k) => {
        if (k) due += d.gap * 1000 * (d.vary ? .6 + Math.random() * .8 : 1);
        postsOf(a.id).push({id: uid(), due: Math.round(due), text: (m.text || '').trim(), ...(m.quote?.trim() && {quote: m.quote.trim()}), ...(m.media && {media: m.media}), ...(m.poll && {poll: {ask: m.poll.ask.trim(), opts: readPoll(linesOf(m.poll.opts)), dur: m.poll.dur}})});
      });
      d.list = [{text: ''}]; const later = d.when; d.when = '';
      if (!saveC()) toast('저장 공간이 부족해요');
      CLOUD.changed(true);
      redo(); if (!room(a).sub) return toast('구독하지 않은 아티스트라서 채팅방에는 보이지 않아요');
      if (later) { toast(`${list.length}개를 예약했어요`); return DO.atab('log'); }
      tick(); go(`chat-${a.id}`);
    },
    editMsg(key) {
      const a = open.a, p = key[0] === 'x' && postsOf(a.id).find(p => 'x' + p.id === key), m = p || timeline(a, true).find(m => m.key === key) || {...a.대본[key.slice(1)], ...editOf(a, key)}, wait = p && p.due > Date.now();
      show(`<form id="editForm" class="sheet" data-key="${key}"><h2>메시지 고치기</h2><p>${wait ? '아직 보내지 않은 메시지예요.' : '고치면 채팅방에도 바로 바뀌어요.'}</p>
        ${m.poll ? `<label class="field">투표 제목<input id="eAsk" maxlength="30" autocomplete="off" value="${esc(m.poll.ask)}"></label>` : m.media && !m.text ? '' : `<textarea id="eText" class="boxed" rows="3" aria-label="메시지">${esc(m.text)}</textarea>`}
        ${m.quote != null ? `<label class="field">인용한 팬의 답장<input id="eQuote" maxlength="60" autocomplete="off" value="${esc(m.quote)}"></label>` : ''}
        ${wait ? `<label class="field">보낼 시각<input type="datetime-local" id="eDue" value="${localInput(p.due)}"></label>` : ''}
        <button class="cta">저장</button><div class="two">${wait ? '<button type="button" class="soft" data-do="sendNow">지금 보내기</button>' : ''}<button type="button" class="soft danger" data-do="erasePost">지우기</button></div></form>`, 'dim');
    },
    sendNow() { const p = postsOf(open.a.id).find(p => 'x' + p.id === $('#editForm').dataset.key); p.due = Date.now(); saveC(); closeLayer(); tick(); redo(); toast('보냈어요'); },
    erasePost() { const a = open.a, key = $('#editForm').dataset.key; ask('메시지를 지울까요?', '채팅방에서도 사라지고 되돌릴 수 없어요.', '지우기', () => { putEdit(a, key, {gone: true}); redo(); drawHome(); }); },
    gOn(i) { change({인사: open.a.인사.map((g, n) => n === +i ? {...g, 꺼짐: !g.꺼짐, since: Date.now()} : g)}); redo(); },
    gDel(i) { change({인사: open.a.인사.filter((_, n) => n !== +i)}); redo(); },
    gDay(x) { const [i, d] = x.split('.').map(Number); change({인사: open.a.인사.map((g, n) => n === i ? {...g, since: Date.now(), 요일: g.요일.includes(d) ? g.요일.filter(k => k !== d) : [...g.요일, d]} : g)}); redo(); },
    gAdd() { change({인사: [...open.a.인사, {id: uid(), 시각: '12:00', 요일: [0, 1, 2, 3, 4, 5, 6], 말: '', since: Date.now()}]}); redo(); },
    talks(n) { change({말걸기: {...open.a.말걸기, 횟수: +n, since: Date.now()}}); redo(); },
    copyPrompt() { copyText(AI.prompt(open.a)); },
    script() { stop(open.a); change({대본숨김: !open.a.대본숨김}); redo(); drawHome(); },
    delArtist() { const a = open.a; ask(`${a.이름}을 지울까요?`.replace(/(.)을 /, (_, c) => c + ((c.charCodeAt() - 0xAC00) % 28 ? '을 ' : '를 ')), '앱 전체에서 사라져요. 관리자 화면에서 되돌릴 수 있어요.', '지우기', () => { stop(a); setArtist(a.id, {지움: true}); drawHome(); go('admin'); }); },
  });
}
const addLines = lines => { const d = draftOf(open.a.id); d.list = [...d.list.filter(filled), ...lines.map(text => ({text}))]; if (!d.list.length) d.list.push({text: ''}); saveC(); };
function putEdit(a, key, v) {
  const p = key[0] === 'x' && postsOf(a.id).find(p => 'x' + p.id === key);
  if (p) Object.assign(p, v, {edited: true}); else { const e = C.edits[a.id] ||= {}; e[key] = {...e[key], ...v}; }
  saveC();
}
async function gate() {
  const b = $('#gateForm .cta'), mail = $('#gateMail').value.trim(), pw = $('#gatePw').value;
  if (!mail || !pw) return toast('이메일과 비밀번호를 적어 주세요');
  b.disabled = true;
  try { await CLOUD.login(mail, pw); fillGate(); }
  catch (e) { toast(/permission/.test(e.code) ? '관리자 계정이 아니에요' : /network|unavailable/.test(e.code) || e.message === 'offline' ? '서버에 연결하지 못했어요' : /too-many/.test(e.code) ? '잠시 뒤에 다시 시도해 주세요' : '이메일이나 비밀번호가 맞지 않아요'); b.disabled = false; }
}
function adminSubmit(id) {
  if (id === 'gateForm') return gate();
  if (id === 'artistForm') {
    const name = $('#aName').value.trim(); if (!name) return toast('이름을 적어 주세요');
    const a = {id: 'a' + uid(), 이름: name}; C.added.push(a); buildArtists(); saveC(); room(artist(a.id)).sub = now().slice(0, 10); save(); closeLayer(); drawHome(); UI.atab = 'info'; go(`studio-${a.id}`);
  }
  if (id === 'pasteForm') { const l = linesOf($('#pasteText').value); if (!l.length) return toast('붙여넣은 글이 없어요'); closeLayer(); addLines(l); redo(); }
  if (id === 'editForm') {
    const a = open.a, key = $('#editForm').dataset.key, v = {}, p = postsOf(a.id).find(p => 'x' + p.id === key);
    if ($('#eText')) { v.text = $('#eText').value.trim(); if (!v.text) return toast('내용을 적어 주세요'); }
    if ($('#eAsk')) v.poll = {...(p?.poll || timeline(a, true).find(m => m.key === key)?.poll || a.대본[key.slice(1)].poll), ask: $('#eAsk').value.trim()};
    if ($('#eQuote')) v.quote = $('#eQuote').value.trim();
    if ($('#eDue')?.value) v.due = ms($('#eDue').value.replace('T', ' '));
    putEdit(a, key, v); closeLayer(); tick(); redo(); drawHome(); toast('저장했어요');
  }
}
