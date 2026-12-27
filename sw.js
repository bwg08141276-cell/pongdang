/* 알림 받기. 서버가 "새 글이 있다"고 깨우면 몇 개가 왔는지 확인해서 하나씩 보여 준다. 메시지 내용은 알림에 넣지 않는다.
   화면 파일은 저장하지 않으므로 앱은 항상 최신으로 열린다 */
importScripts('js/push-url.js');
const memo = async (k, v) => {                              // 화면(push.js)과 함께 쓰는 작은 메모
  const c = await caches.open('pongdang');
  if (v === undefined) return (await c.match(k))?.json().catch(() => null);
  await c.put(k, new Response(JSON.stringify(v)));
};
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => e.waitUntil((async () => {
  const show = (title, body, opt) => self.registration.showNotification(title, {body, icon: 'img/icon-192.png', badge: 'img/badge.png', lang: 'ko', ...opt});
  const seen = await memo('seen') || {due: 0, ids: []};
  let list = [];
  try {
    const stop = new AbortController(); setTimeout(() => stop.abort(), 8000);
    list = (await (await fetch(PUSH_URL + '/latest', {signal: stop.signal, cache: 'no-store'})).json()).list || [];
  } catch { return show('pongdang', '새 메시지가 도착했어요', {tag: 'new', data: 'chats'}); }
  const say = p => show(p.name, '메시지가 도착했습니다.', {tag: p.id, data: 'chat-' + p.room, timestamp: p.due});
  const mute = await memo('mute') || []; list = list.filter(p => !mute.includes(p.room));
  const fresh = list.filter(p => p.due > seen.due && !seen.ids.includes(p.id));
  if (!fresh.length) {                                      // 아이폰은 깨울 때마다 알림을 꼭 보여 줘야 한다
    if (await memo('hello')) { await memo('hello', false); return show('pongdang', '알림을 켰어요. 새 메시지가 오면 여기로 알려 드릴게요.', {tag: 'hello', data: 'chats'}); }
    return list.length ? say(list.at(-1)) : show('pongdang', '새 메시지가 도착했어요', {tag: 'new', data: 'chats'});
  }
  await memo('seen', {due: seen.due, ids: [...seen.ids, ...fresh.map(p => p.id)].slice(-60)});
  const n = (await memo('badge') || 0) + fresh.length; await memo('badge', n);
  await self.navigator.setAppBadge?.(n).catch(() => {});
  for (const p of fresh.slice(-5)) await say(p);
})()));

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const url = new URL('./#' + (e.notification.data || 'chats'), self.registration.scope).href;
    const win = (await self.clients.matchAll({type: 'window', includeUncontrolled: true}))[0];
    if (!win) return self.clients.openWindow(url);
    await win.focus().catch(() => {}); win.postMessage({go: e.notification.data || 'chats'});
  })());
});
