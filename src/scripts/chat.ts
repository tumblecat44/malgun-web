/** 문의 채팅: 정해진 질문에는 바로 답하고, 나머지는 문자나 메일로 잇는다. */
const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector(s) as T;
const { chatUrl, kakaoId, phone, email } = $('#dock').dataset;

interface Answer { q: string; words: string[]; a: string; reach?: boolean }
const FAQ: Record<string, Answer> = {
  who: { q: '어떤 업체가 쓰나요?', words: ['업체', '업종', '입주', '이사', '에어컨'], a: '에어컨, 입주, 이사, 사무실 청소처럼 직접 찾아가서 일하는 청소 업체에 맞춘 앱이에요.' },
  when: { q: '알림톡은 언제 가나요?', words: ['알림톡', '카톡', '문자', '알림'], a: '예약이 잡힐 때, 바뀌거나 취소될 때, 방문 전날, 그리고 1년 뒤에 고객에게 가요. 따로 보낼 필요가 없어요.' },
  team: { q: '기사도 같이 쓸 수 있나요?', words: ['기사', '직원', '팀', '초대'], a: '네. 기사를 초대하고 예약마다 담당을 정하면 돼요. 일정과 금액을 어디까지 보여 줄지는 사장님이 정해요.' },
  pay: { q: '급여 계산도 되나요?', words: ['급여', '월급', '정산', '매출', '인센티브'], a: '돼요. 월급제, 인센티브, 둘을 섞은 방식까지 계산해요. 작업을 완료하면 매출에 바로 더해져요.' },
  price: { q: '요금은 얼마인가요?', words: ['요금', '가격', '얼마', '비용', '무료'], a: '요금은 직접 안내해 드릴게요. 편한 방법으로 연락 주세요.', reach: true },
  human: { q: '직접 문의할래요', words: ['상담', '문의', '연락', '전화'], a: '편한 방법으로 연락 주세요.', reach: true },
};
const log = $('#log'), chat = $('#chat'), input = $<HTMLInputElement>('#chat-input'), launcher = $('#launcher');
const send = $<HTMLButtonElement>('#chat-form button');
let opener: HTMLElement | null = null, busy = false;

function add(className: string, text = '') {
  const node = document.createElement('div');
  node.className = className;
  node.textContent = text;
  log.append(node);
  log.scrollTop = log.scrollHeight;
  return node;
}
function chips(except?: string) {
  log.querySelector('.chips')?.remove();
  const box = add('chips');
  for (const [key, item] of Object.entries(FAQ)) {
    if (key === except) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = item.q;
    button.onclick = () => ask(item.q, key);
    box.append(button);
  }
  log.scrollTop = log.scrollHeight;
}
function reach(question: string) {
  const box = add('reach'), body = encodeURIComponent(question);
  const ways = [
    ['문자 보내기', `sms:${phone}?&body=${body}`],
    ['메일 보내기', `mailto:${email}?subject=${encodeURIComponent('맑은예약 도입 문의')}&body=${body}`],
  ];
  if (matchMedia('(pointer:fine)').matches) ways.reverse();  // PC는 문자를 못 보내는 경우가 많다
  if (chatUrl) ways.unshift(['오픈채팅 1:1로 편하게 물어보기', chatUrl]);
  else if (kakaoId) box.append(copyId(kakaoId));
  for (const [label, href] of ways) {
    const link = document.createElement('a');
    link.textContent = label;
    link.href = href;
    box.append(link);
  }
}
/** 카톡 아이디를 복사해 준다. 복사가 막힌 브라우저에서는 버튼에 적힌 아이디를 보고 옮기면 된다. */
function copyId(id: string) {
  const button = document.createElement('button'), label = `카톡 아이디 ${id} 복사`;
  button.type = 'button';
  button.className = 'copy-id';
  button.textContent = label;
  button.onclick = async () => {
    button.textContent = await navigator.clipboard.writeText(id).then(() => '복사했어요', () => `직접 적어 주세요: ${id}`);
    setTimeout(() => (button.textContent = label), 2400);
  };
  return button;
}
const sync = () => { send.disabled = busy || !input.value.trim(); };
function ask(text: string, key?: string) {
  if (busy) return;
  busy = true;
  sync();
  log.querySelector('.chips')?.remove();
  add('say me', text);
  key ??= Object.keys(FAQ).find((k) => FAQ[k].words.some((word) => text.includes(word)));
  const typing = add('say typing-dots');
  typing.innerHTML = '<i></i><i></i><i></i>';
  setTimeout(() => {
    typing.remove();
    const item = key ? FAQ[key] : undefined;
    add('say', item ? item.a : '이 질문은 직접 답해 드릴게요. 아래 버튼을 누르면 적으신 내용이 그대로 담겨요.');
    if (!item || item.reach) reach(item ? '맑은예약을 도입하고 싶어요.' : text);
    chips(key);
    busy = false;
    sync();
  }, 600);
}
function toggle(open: boolean, from?: HTMLElement) {
  chat.hidden = !open;
  launcher.setAttribute('aria-expanded', String(open));
  dispatchEvent(new CustomEvent('chat', { detail: open }));
  if (!open) return void opener?.focus({ preventScroll: true });
  opener = from ?? launcher;
  if (!log.children.length) {
    add('say', '안녕하세요, 맑은예약이에요. 무엇이 궁금하세요?');
    chips();
  }
  if (from?.matches('[data-ask]') && !log.querySelector('.reach')) {
    log.querySelector('.chips')?.remove();
    add('say', '카톡으로 편하게 물어보세요. 아이디를 복사해서 카톡 친구 추가의 ID 검색에 붙여 넣으면 돼요.');
    reach('맑은예약을 도입하고 싶어요.');
    chips('human');
  }
  // 폰에서는 키보드가 바로 올라오지 않게 한다.
  (matchMedia('(pointer:fine)').matches ? input : $('#chat-close')).focus();
}

input.oninput = sync;
$<HTMLFormElement>('#chat-form').onsubmit = (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text || busy) return;
  input.value = '';
  ask(text);
};
document.querySelectorAll<HTMLElement>('[data-ask]').forEach((button) => {
  button.onclick = () => (chatUrl ? void window.open(chatUrl, '_blank', 'noopener') : toggle(true, button));
});
launcher.onclick = () => toggle(chat.hidden, launcher);
$('#chat-close').onclick = () => toggle(false);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !chat.hidden) toggle(false); });
