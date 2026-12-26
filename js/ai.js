/* AI 대화를 연결하는 자리. 지금은 아무것도 연결되어 있지 않다.

   연결하는 법
     AI.connect(async ({system, messages}) => '메시지 한 줄\n메시지 한 줄');
   그러면 관리자 화면의 '보내기'에 'AI 초안' 버튼이 생기고, 받은 글이 보낼 목록에 채워진다.

   주의: GitHub Pages에 올린 파일은 누구나 볼 수 있으니 API 키를 이 폴더에 적지 말 것.
         키는 별도 서버에 두고, 여기서는 그 서버 주소만 부른다.                              */
const AI = {
  provider: null,
  connect(fn) { this.provider = fn; },

  // 말투, 성격, 최근 대화를 묶는다. 팬 답장은 누가 썼는지 없이 넘긴다
  context(a, limit = 40) {
    const list = timeline(a).slice(-limit);
    return {
      system: [`너는 ${a.직업 || '아티스트'} ${a.이름}이다. 구독한 팬 모두에게 똑같이 가는 메시지를 쓴다.`,
        a.성격 && `성격: ${a.성격}`, a.말투 && `말투: ${a.말투}`,
        '한 줄에 메시지 하나씩, 짧게 쓴다. 팬 한 명의 답장에 콕 집어 답하지 않는다.',
        '팬을 부를 때는 {이름아}, 이름만 쓸 때는 {이름}이라고 쓴다. 메시지 말고 다른 설명은 쓰지 않는다.'].filter(Boolean).join('\n'),
      messages: list.map(m => ({role: m.by === 'me' ? 'user' : 'assistant', at: m.ts, content: m.poll ? `[투표] ${m.poll.ask}` : m.media ? `[${KINDS[m.media.kind]}] ${m.text || ''}`.trim() : m.text})),
    };
  },
  prompt(a) {
    const c = this.context(a);
    return `${c.system}\n\n최근 대화\n${c.messages.map(m => `${m.at} ${m.role === 'user' ? '팬' : a.이름}: ${m.content}`).join('\n')}\n\n이어서 보낼 메시지를 5줄 써 줘.`;
  },
  async draft(a) { return String(await this.provider(this.context(a))).split('\n').map(x => x.trim()).filter(Boolean); },
};
