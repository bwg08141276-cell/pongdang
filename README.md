# pongdang (퐁당)
빌드 없이 그대로 열리는 정적 웹앱. GitHub Pages에 폴더째 올리면 된다.

- `index.html` 앱 / `admin.html` 관리자 화면으로 바로 가는 주소
- `js/data.js` 기본 아티스트, 대화, 인사, 말투, 공지, FAQ, 배경 목록 (문법은 파일 맨 위)
- `js/db.js` 저장 창구. 글은 localStorage, 사진·동영상·음성은 IndexedDB. 이 기기에만 남는다
- `js/config.js` Firebase 연결 값. `null` 이면 미리보기로 움직인다
- `js/cloud.js` 모두가 함께 보는 저장소(Firestore). 관리자 메시지, 파일, 팬 답장, 투표
- `js/owner.js` 지금 관리자인지 확인. 방문자에게는 관리자 메뉴가 보이지 않는다
- `firestore.rules` 서버 보안 규칙. Firebase 콘솔에 그대로 붙여넣는다
- `js/shared.js` 앱, 알림, 알림 서버가 함께 쓰는 계산(이름 넣기, 인사 시각)
- `js/push.js` 알림 켜고 끄기와 안내 / `sw.js` 알림 보여 주기 / `js/push-url.js` 알림 서버 주소. 비우면 알림 기능이 숨는다
- `push/`와 `wrangler.jsonc` 알림 서버(Cloudflare Workers). 저장소와 연결해 두면 push할 때 함께 배포된다. 비밀 값은 서버가 스스로 만들어 보관한다
- `manifest.json` 홈 화면에 추가했을 때의 이름과 아이콘
- `js/ai.js` AI를 연결할 자리. 지금은 연결된 것이 없다. API 키를 이 폴더에 적으면 누구나 볼 수 있으니 적지 말 것
- `js/store.js` 메시지 해석, 예약과 인사 만들기, 날짜와 레벨 계산
- `js/views.js` 화면 그리기 / `js/app.js` 버튼 동작, 화면 이동, 메시지 도착
- `js/admin.js` 관리자 화면. 버튼 이름은 `app.js`와 같은 `DO`에 모이므로 겹치지 않게 지을 것
- `css/app.css` 디자인 (색과 크기는 맨 위 `:root`)
- `img/` 프로필, 보낸 사진, 채팅방 배경

예약 메시지는 미리 서버에 올라가고 시각이 되면 화면에 나온다. 개발자 도구를 쓰면 예약 내용을 미리 볼 수 있으니 큰 비밀은 담지 말 것.

js나 css를 고치면 `index.html`의 `?v=` 숫자를 하나 올린다. 그래야 방문자가 옛 파일을 보지 않는다.
