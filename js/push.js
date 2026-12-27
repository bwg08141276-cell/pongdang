/* 새 메시지 알림. 주소는 push-url.js, 알림을 보여 주는 일은 sw.js, 보내는 일은 push/ 서버가 한다.
   아이폰과 아이패드는 홈 화면에 추가한 앱에서만 알림을 받을 수 있다 (iOS 16.4부터) */
const PUSH = {
  on: !!PUSH_URL, busy: false,
  ios: /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1,
  app: matchMedia('(display-mode: standalone)').matches || !!navigator.standalone,

  // on 받는 중 / off 켤 수 있음 / add 홈 화면에 먼저 추가 / inapp 카카오톡 같은 앱 속 브라우저 / blocked 막아 둠 / no 안 되는 브라우저
  get state() {
    if (PUSH_URL === 'demo') return 'add';
    if (/KAKAOTALK|Instagram|NAVER\(|FBAN|FBAV|Line\/|; wv\)/i.test(navigator.userAgent)) return 'inapp';
    if (this.ios && !this.app) return 'add';
    if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) return 'no';
    if (Notification.permission === 'denied') return 'blocked';
    return S.push && Notification.permission === 'granted' ? 'on' : 'off';
  },
  row() {
    if (!this.on) return '';
    const s = this.state, tip = {on: '앱을 꺼 두어도 새 메시지를 알려 줘요', off: '앱을 꺼 두어도 새 메시지를 알려 줘요', add: '홈 화면에 추가하면 받을 수 있어요', inapp: `${this.ios ? '사파리' : '크롬'}에서 열면 받을 수 있어요`, blocked: '휴대폰 설정에서 막혀 있어요', no: this.ios ? 'iOS 16.4 이상에서 받을 수 있어요' : '이 브라우저에서는 받을 수 없어요'}[s];
    return `<button class="set" role="switch" aria-checked="${s === 'on'}" data-do="push"><span>새 메시지 알림<small>${tip}</small></span><i class="switch"></i></button>`;
  },
  card() {
    if (!this.on || S.pushNo || !['add', 'off', 'inapp'].includes(this.state)) return '';
    return `<div class="invite"><p>앱을 꺼 두어도<br>새 메시지를 알려 드릴까요?</p><button class="soft" data-do="push">알림 받기</button>${btn('pushNo', 'x', '그만 보기')}</div>`;
  },
  press() {
    if (this.busy) return;
    const s = this.state;
    if (s === 'off') return this.enable();
    if (s === 'on') return this.off().then(() => { this.draw(); toast('알림을 껐어요'); });
    if (s === 'no') return toast(this.ios ? '아이폰을 iOS 16.4 이상으로 업데이트하면 받을 수 있어요' : '이 브라우저에서는 받을 수 없어요. 크롬에서 열어 주세요');
    this.guide(s);
  },
  guide(s) {
    const share = ic('<path d="M12 15V3.500M8 7l4-3.800L16 7M8 10.500H6.500a1.500 1.500 0 0 0-1.500 1.500v7a1.500 1.500 0 0 0 1.500 1.500h11A1.500 1.500 0 0 0 19 19v-7a1.500 1.500 0 0 0-1.500-1.500H16"/>');
    const [title, steps, fine] = {
      add: ['홈 화면에 추가하면<br>알림을 받을 수 있어요', [`사파리에서 공유 버튼 ${share} 을 눌러요<small>안 보이면 점 세 개를 누르면 나와요</small>`, '<b>홈 화면에 추가</b>를 누르고 <b>추가</b>를 눌러요<small>아래로 내려야 보일 수 있어요</small>', '홈 화면에 생긴 pongdang을 열고 <b>알림 받기</b>를 눌러요'], '홈 화면 앱에서는 이름을 한 번 더 적어요. 여기서 보낸 답장과 투표는 이 브라우저에만 남아요.'],
      inapp: [`${this.ios ? '사파리' : '크롬'}에서 열어 주세요`, ['아래 버튼으로 주소를 복사해요', `${this.ios ? '사파리' : '크롬'}를 열고 주소창에 붙여 넣어요`.replace('크롬를', '크롬을'), '열린 화면에서 <b>알림 받기</b>를 눌러요'], '지금 보고 있는 앱 안의 화면에서는 알림을 받을 수 없어요.'],
      blocked: ['알림이 막혀 있어요', this.ios ? ['휴대폰 <b>설정</b>을 열고 <b>알림</b>을 눌러요', '목록에서 <b>pongdang</b>을 찾아요', '<b>알림 허용</b>을 켜고 다시 돌아와요'] : ['주소창 왼쪽 아이콘을 눌러요<small>홈 화면 앱이라면 아이콘을 길게 눌러 앱 정보를 열어요</small>', '<b>알림</b>을 <b>허용</b>으로 바꿔요', '이 화면을 새로고침해요'], ''],
    }[s];
    show(`<div class="sheet guide" role="dialog" aria-label="알림 받는 방법"><h2>${title}</h2><ol>${steps.map(x => `<li><span>${x}</span></li>`).join('')}</ol>${fine ? `<p class="fine">${fine}</p>` : ''}${s === 'inapp' ? '<button class="cta" data-do="copyLink">주소 복사하기</button>' : '<button class="cta" data-do="close">알겠어요</button>'}</div>`, 'dim');
  },
  draw() { drawHome(); if (open?.name === 'setup') fill(); },

  /* ---------- 켜고 끄기 ---------- */
  async memo(k, v) { try { await (await caches.open('pongdang')).put(k, new Response(JSON.stringify(v))); } catch {} },
  async call(path, body) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 12000);
    try { const r = await fetch(PUSH_URL + path, {signal: stop.signal, ...(body && {method: 'POST', body: JSON.stringify(body)})}); if (!r.ok) throw new Error(`${path} ${r.status}`); return await r.json(); } finally { clearTimeout(t); }
  },
  async subscribe() {
    await navigator.serviceWorker.register('sw.js'); const reg = await navigator.serviceWorker.ready;
    const {key} = await this.call('/key'), raw = Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
    let sub = await reg.pushManager.getSubscription();
    const used = sub?.options?.applicationServerKey;
    if (used && String(new Uint8Array(used)) !== String(raw)) { await sub.unsubscribe(); sub = null; }      // 서버를 새로 만들어 열쇠가 바뀐 경우
    return sub || reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: raw});
  },
  async enable() {
    this.busy = true;
    try {
      const ok = await Notification.requestPermission();                                 // 누른 순간에 바로 물어야 아이폰이 허락한다
      if (ok !== 'granted') { this.draw(); return toast(ok === 'denied' ? '알림이 막혀 있어요. 휴대폰 설정에서 켤 수 있어요' : '알림을 켜지 않았어요'); }
      toast('알림을 켜는 중이에요');
      const sub = await this.subscribe(), {now} = await this.call('/latest');
      await this.memo('seen', {due: now, ids: []}); await this.memo('hello', true);
      const r = await this.call('/sub', {endpoint: sub.endpoint, mute: await this.muted()}); if (r.error) throw new Error(r.error);
      S.push = Date.now(); save(); toast('알림을 켰어요');
    } catch (e) { console.error(e); toast('알림을 켜지 못했어요. 잠시 뒤에 다시 해 주세요'); } finally { this.busy = false; }
    this.draw();
  },
  // 알림을 끈 채팅방. 서버는 그 방만의 새 글로는 이 기기를 깨우지 않고, 여러 방의 글이 겹치면 sw.js 가 거른다
  async muted() { const list = ARTISTS.filter(a => room(a).mute).map(a => a.id); await this.memo('mute', list); return list; },
  async mute() {
    const mute = await this.muted(); if (this.state !== 'on') return;
    const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
    if (sub) { const r = await this.call('/sub', {endpoint: sub.endpoint, mute}); if (r.error) throw new Error(r.error); }
  },
  async off() {
    if (!S.push) return;
    S.push = 0; save();
    try { const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription(); if (sub) { this.call('/unsub', {endpoint: sub.endpoint}).catch(() => {}); await sub.unsubscribe(); } } catch (e) { console.error(e); }
  },
  // 앱을 열면 숫자와 쌓인 알림을 지우고, 하루에 한 번 신청이 살아 있는지 확인한다
  async start() {
    if (!this.on || PUSH_URL === 'demo' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.addEventListener('message', e => { if (e.data?.go) go(e.data.go); });
    const seen = async () => {
      if (document.hidden || !S.push) return;
      navigator.clearAppBadge?.().catch(() => {}); this.memo('badge', 0);
      for (const n of await (await navigator.serviceWorker.getRegistration())?.getNotifications() || []) if (n.tag !== 'hello') n.close();
    };
    document.addEventListener('visibilitychange', seen); seen().catch(() => {});
    if (this.state === 'on' && Date.now() - S.push > 864e5) try { await this.call('/sub', {endpoint: (await this.subscribe()).endpoint, mute: await this.muted()}); S.push = Date.now(); save(); } catch (e) { console.error(e); }
  },
  // 관리자가 보낸 글이 서버에 올라간 직후. 실패해도 알림 서버가 1분 안에 스스로 찾는다
  ping() { if (this.on && PUSH_URL !== 'demo') fetch(PUSH_URL + '/ping', {method: 'POST', keepalive: true}).catch(() => {}); },
};
