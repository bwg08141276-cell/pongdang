/* 앱(store.js), 알림(sw.js), 알림 서버(push/)가 함께 쓰는 계산. 화면이나 저장소를 건드리지 않는다 */
const SITE = 'https://bwg08141276-cell.github.io/pongdang/';
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(), 16777619); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); return (h ^ h >>> 13) >>> 0; };
const linesOf = s => (s || '').split('\n').map(x => x.trim()).filter(Boolean);

/* 이름 넣기: 받침에 따라 아/야, 은/는, 이/가, 을/를 */
const callAs = (s, name) => {
  const nick = name || '햇살', c = nick.charCodeAt(nick.length - 1) - 0xAC00, ko = c >= 0 && c < 11172, end = ko && c % 28 > 0;
  const pair = {은: ['은', '는'], 는: ['은', '는'], 이: ['이', '가'], 가: ['이', '가'], 을: ['을', '를'], 를: ['을', '를']};
  return (s || '').replaceAll('{이름아}', () => nick + (ko ? end ? '아' : '야' : ''))
    .replace(/\{이름\}([은는이가을를])(?=\s|$)/g, (_, p) => nick + pair[p][end ? 0 : 1])
    .replaceAll('{이름}', () => nick);
};
// 목록과 알림에 보이는 한 줄. 이름은 아직 {이름} 그대로
const briefOf = m => m.poll ? `[투표] ${m.poll.ask}` : m.media ? {image: '사진을', video: '동영상을', audio: '음성 메시지를'}[m.media.kind] + ' 보냈습니다.' : m.voice ? '음성 메시지를 보냈습니다.' : m.text || '';

const openOf = a => a.오픈 ? Date.parse(a.오픈.replace(' ', 'T') + ':00+09:00') : 0;                // 채팅방이 열리는 시각
/* 인사와 말 걸기, 문을 여는 첫말: 이틀 전부터 내일까지의 것. 정해진 시각은 한국 시각이고, 누가 계산해도 결과가 같다 */
function autosOf(a, t) {
  const out = [], two = n => String(n).padStart(2, '0'), open = openOf(a);
  const put = (id, due, since, lines, seed) => {
    if (due >= open && due > (since || 0) && lines.length) out.push(lines[hash(seed) % lines.length].split(' / ').map((text, k) => ({id: `${id}-${k}`, due: due + k * 2500, text: text.trim(), auto: true})));
  };
  if (open && a.첫말) put('open', open, 0, [a.첫말], '');
  for (let d = -2; d <= 1; d++) {
    const day = new Date(t + 9 * 36e5 + d * 864e5), ymd = day.toISOString().slice(0, 10), at = hm => Date.parse(`${ymd}T${hm}:00+09:00`);
    for (const g of a.인사 || []) if (!g.꺼짐 && g.요일.includes(day.getUTCDay())) put(`g-${g.id}-${ymd}`, at(g.시각), g.since, linesOf(g.말), ymd + a.id + g.id);
    const n = a.말걸기?.횟수 || 0;
    for (let k = 0; k < n; k++) {                                                      // 오전 11시부터 밤 10시 사이 아무 때나
      const span = 660 / n, min = 660 + Math.floor(span * k + hash(ymd + a.id + k) % span);
      put(`t-${k}-${ymd}`, at(`${two(Math.floor(min / 60))}:${two(min % 60)}`), a.말걸기.since, linesOf(a.말걸기.말), k + ymd + a.id);
    }
  }
  return out;                                                                          // [[한 번에 이어서 오는 글들], …]
}
