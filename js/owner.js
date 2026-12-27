/* 지금 관리자인가. 메뉴를 보이고 감추는 데만 쓴다.
   실제 보안은 firestore.rules 가 맡으므로, 값을 억지로 바꿔도 서버에는 아무것도 쓰거나 읽을 수 없다. */
const OWNER = {
  key: 'pongdang-owner',
  get flag() { try { return localStorage.getItem(this.key) === 'yes'; } catch { return false; } },
  get on() { return !FIREBASE || this.flag; },                                         // 미리보기에서는 누구나
  set(on) { try { on ? localStorage.setItem(this.key, 'yes') : localStorage.removeItem(this.key); } catch {} buildArtists(); },      // 아직 안 열린 채팅방은 관리자만 본다
};
