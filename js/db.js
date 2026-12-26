/* 저장소. 앱은 아래 함수들만 부른다.
   이 기기에만 남는 저장소다. 모두가 함께 보는 저장소는 cloud.js.

   DB.read(이름) / DB.write(이름, 값)     글자 데이터. 'fan' = 내 답장과 설정, 'studio' = 관리자가 쓴 내용
   DB.open()                             큰 파일 저장소를 열고 주소를 준비
   DB.put(파일) → 'm:아이디'              사진·동영상·음성 저장
   DB.url('m:아이디')                     화면에 넣을 주소                                        */
const DB = {
  keys: {fan: 'pongdang-5', studio: 'pongdang-studio'},
  files: new Map(), idb: null,

  read(name) { try { return JSON.parse(localStorage.getItem(this.keys[name])); } catch { return null; } },
  write(name, v) { try { localStorage.setItem(this.keys[name], JSON.stringify(v)); return true; } catch { return false; } },
  clear() { try { Object.values(this.keys).concat('pongdang-3', 'pongdang-4').forEach(k => localStorage.removeItem(k)); } catch {} },

  tx(mode, fn) {
    return new Promise((ok, no) => {
      const t = this.idb.transaction('files', mode), r = fn(t.objectStore('files'));
      t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error);
    });
  },
  async open(inUse) {
    try {
      this.idb = await new Promise((ok, no) => {
        const r = indexedDB.open('pongdang', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('files', {keyPath: 'id'});
        r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error);
        setTimeout(() => no(new Error('timeout')), 4000);
      });
      for (const f of await this.tx('readonly', s => s.getAll())) {
        if (inUse.includes(f.id)) this.files.set(f.id, URL.createObjectURL(f.blob));
        else this.tx('readwrite', s => s.delete(f.id)).catch(() => {});       // 아무 데서도 안 쓰는 파일은 정리
      }
    } catch { this.idb = null; }
  },
  async put(blob, id = 'm:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)) {
    this.files.set(id, URL.createObjectURL(blob));
    if (this.idb) await this.tx('readwrite', s => s.put({id, blob}));
    return id;
  },
  url(id) { return this.files.get(id) || ''; },
};
