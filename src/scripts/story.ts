import { liquid, ease } from './liquid';
import { hero } from './hero';
import { talk } from './talk';
import { finish } from './finish';

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector(s) as T;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const narrow = matchMedia('(max-width:860px)');
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** 스크롤 위치표. 단위는 화면 높이다. */
const TALK = 1, TALK_STEP = 0.6, FLOW = 4, FLOW_END = 5.2, PAY = [5.15, 5.65, 6.15, 7], PAID = [7.35, 7.5, 7.65, 7.8], PAID_END = 7.95, ROUND = 8.1, ROUND_END = 8.5;

const WHO = 48;  // 폰 화면에서 폰 위 이름표가 차지하는 높이. global.css의 .who와 같다.

const story = $('#story'), stage = $('#stage'), header = $('#header');
const phoneAt = $('#phone-at'), phone = $('#phone');
const parts = { hero: $('#hero'), talk: $('#talk'), pay: $('#pay') };
const heroCopy = parts.hero, sky = liquid($<SVGSVGElement>('#liquid'));
const prev = $<HTMLButtonElement>('#prev'), next = $<HTMLButtonElement>('#next');
const cases = [...document.querySelectorAll<HTMLElement>('.cases [data-case]')];
const beats = [...document.querySelectorAll<HTMLElement>('[data-beat][aria-current]')];

/** 이전·다음 버튼이 서는 자리. 첫 화면 → 알림톡 다섯 → 정산 넷 → 지급 완료 → 마무리 */
const stops = [0, ...cases.map((_, i) => TALK + (i + 0.35) * TALK_STEP), ...PAY.map((at) => at + 0.15), PAID_END];
const stop = () => (act === 'talk' ? 1 + Math.max(0, caseAt) : act === 'pay' ? 1 + cases.length + Math.max(0, beatAt) + (paidAt === PAID.length ? 1 : 0) : 0);

const intro = hero(calm);
const chat = talk(calm, stage), work = finish(calm, stage);

let W = 0, H = 0, top = 0, bottom = 0, bar = 0, tall = false, x0 = 0, y0 = 0, shiftX = 0, moveX = 0;
// 폰에서만 쓴다. see는 주소창을 뺀, 지금 실제로 보이는 높이이고 seen이 부드럽게 따라간다.
let base = 1, first = 1, talkEnd = 0, payHigh = 0, see = 0, seen = 0;
let p = 0, v = 0, target = 0, last = 0, running = false, drawn = '';
let act = '', caseAt = -1, beatAt = -1, paidAt = -1;

const visible = () => (tall ? clamp(innerHeight, Math.min(560, H), H) : H);

function measure() {
  W = stage.clientWidth; H = stage.clientHeight; top = story.offsetTop; bottom = top + story.offsetHeight; bar = header.offsetHeight; tall = narrow.matches;
  stage.classList.toggle('short', tall && H < 760);     // 작은 폰에서는 제목을 줄여 폰 그림에 자리를 준다
  sky.resize(W, H, tall, 0.42);
  x0 = phoneAt.offsetLeft; y0 = phoneAt.offsetTop;
  stage.style.setProperty('--px', `${x0}px`);
  shiftX = tall ? W / 2 - x0 : 0;                       // 폰에서는 그림이 빠진 자리만큼 가운데로
  moveX = tall ? W / 2 - x0 : W * 0.21 - x0;
  base = phone.offsetHeight;
  const who = heroCopy.querySelector<HTMLElement>('.who')!, talkCopy = parts.talk.querySelector<HTMLElement>('.copy')!;
  first = tall ? (2 * (y0 - who.offsetTop - WHO)) / base : 1;
  talkEnd = talkCopy.offsetTop + talkCopy.offsetHeight + 14;
  payHigh = parts.pay.querySelector<HTMLElement>('.copy')!.offsetHeight + 20;
  see = visible();
  seen ||= see;
  drawn = '';
  chat.layout();
}

function jump(at: number) {
  scrollTo({ top: top + at * H, behavior: calm ? 'auto' : 'smooth' });
}
const mark = (list: HTMLElement[], i: number) => list.forEach((el, n) => el.setAttribute('aria-current', String(n === i)));

function setAct(name: string) {
  if (name === act) return;
  act = name;
  stage.dataset.act = name;
  for (const [key, el] of Object.entries(parts)) el.toggleAttribute('inert', key !== name);
  if (name === 'talk') { caseAt = -1; work.warm(); }
  if (next !== 'talk') chat.leave();
  if (next !== 'pay') { beatAt = -1; work.leave(); }
}

/** 매 프레임 돈다. 크기는 measure()에서 재 둔 값만 쓴다. 여기서 재면 브라우저가 배치를 매번 다시 계산한다. */
function render() {
  const now = scrollY, y = (now - top) / H;
  const s = clamp(y), e = clamp((y - ROUND) / (ROUND_END - ROUND));

  setAct(p > 0.5 ? 'pay' : s > 0.41 ? 'talk' : 'hero');
  // 첫 화면의 글이 먼저 올라가고, 그 자리에 알림톡이 올라온다
  const out = clamp(s / 0.4), inn = clamp((s - 0.42) / 0.45), leave = clamp(p / 0.2), pay = clamp((p - 0.68) / 0.28);
  heroCopy.style.opacity = String(1 - out);
  heroCopy.style.transform = `translate3d(0,${(-out * H * 0.16).toFixed(1)}px,0)`;
  parts.talk.style.opacity = String(inn * (1 - leave));
  parts.talk.style.transform = tall ? `translate3d(0,${((1 - ease(inn)) * 20 - leave * 50).toFixed(1)}px,0)` : `translate3d(${(-leave * 90).toFixed(1)}px,${((1 - ease(inn)) * 140).toFixed(1)}px,0)`;
  parts.pay.style.opacity = String(pay);
  parts.pay.style.transform = tall ? `translate3d(0,${((1 - ease(pay)) * 70 + seen - H).toFixed(1)}px,0)` : `translate3d(${((1 - ease(pay)) * 90).toFixed(1)}px,0,0)`;

  const go = ease((p - 0.08) / 0.78), a = shiftX * ease(s);
  let y1 = 0, size = 1;
  if (tall) {
    // 장면마다 글을 뺀 나머지 자리를 폰이 꽉 채운다
    const roof = bar + 6, floor = seen - payHigh - 14, talkSize = clamp((seen - 10 - talkEnd) / base, 0.4), paySize = clamp((floor - roof) / base, 0.4);
    const talkY = talkEnd + (seen - 10 - talkEnd) / 2 - y0, payY = (roof + floor) / 2 - y0, k = ease(s);
    size = first + (talkSize - first) * k; size += (paySize - size) * go;
    y1 = talkY * k; y1 += (payY - y1) * go;
    sky.stopAt((floor + 2 - H * 0.03) / H);
    const side = act === 'hero' ? '' : `translate3d(0,${(y0 + y1 - 24).toFixed(1)}px,0)`;
    prev.style.transform = next.style.transform = side;
  }
  phoneAt.style.transform = `translate3d(${(a + (moveX - a) * go).toFixed(1)}px,${y1.toFixed(1)}px,0) rotate(${(-5 * Math.sin(Math.PI * go)).toFixed(2)}deg) scale(${size.toFixed(4)})`;

  const key = `${s.toFixed(4)}|${p.toFixed(4)}|${v.toFixed(3)}|${e.toFixed(4)}|${seen.toFixed(1)}`;
  if (key !== drawn) { sky.draw({ s, p, v, e }); drawn = key; }

  intro.hold('away', s > 0.25);
  if (act === 'talk') {
    const i = clamp(Math.floor((y - TALK) / TALK_STEP), 0, cases.length - 1);
    if (i !== caseAt) { caseAt = i; stage.dataset.case = String(i); mark(cases, i); chat.show(i); }
  }
  if (act === 'pay') {
    const i = Math.max(0, PAY.findLastIndex((start) => y >= start));
    if (i !== beatAt) {
      beatAt = i;
      parts.pay.classList.toggle('roll-on', i === beats.length - 1);
      mark(beats, i);
      beats.forEach((el, n) => el.classList.toggle('passed', n < i));
      work.show(i);
    }
    const n = PAID.filter((start) => y >= start).length;
    if (n !== paidAt) { paidAt = n; work.paid(n); }
  }
  const i = stop();
  prev.disabled = i === 0;
  next.setAttribute('aria-label', i === stops.length - 1 ? '마무리로 가기' : '다음 장면');
  header.classList.toggle('light', p > 0.72);
  header.classList.toggle('cta', s > 0.35);
  header.classList.toggle('solid', now > bottom - H + 4);
  document.body.classList.toggle('past', now > bottom - H * 0.6);
}

/** 스크롤 값을 용수철로 따라가 출렁이게 한다. 멈추면 루프도 끝난다. */
function frame(now: number) {
  // 프레임이 늦게 와도 움직이는 속도는 같게, 잘게 나눠 계산한다
  const dt = Math.min(0.12, Math.max(0, now - last) / 1000), n = Math.max(1, Math.ceil(dt * 240));
  last = now;
  for (let i = 0; i < n; i++) {
    v += ((target - p) * 190 - v * 21) * (dt / n);
    p += v * (dt / n);
  }
  seen += (see - seen) * (1 - Math.exp(-dt * 14));
  const still = Math.abs(target - p) < 0.0004 && Math.abs(v) < 0.004 && Math.abs(see - seen) < 0.4;
  if (still) { p = target; v = 0; seen = see; running = false; }
  render();
  if (running) requestAnimationFrame(frame);
}
function wake() {
  target = clamp((scrollY - top) / H / (FLOW_END - FLOW) - FLOW / (FLOW_END - FLOW));
  if (calm) { p = target < 0.5 ? 0 : 1; target = p; seen = see; }
  if (running) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}

let goal = -1, settled = 0;
function step(by: number) {
  // 움직이는 중에 연달아 누르면 누른 만큼 더 간다
  goal = clamp((goal < 0 ? stop() : goal) + by, 0, stops.length);
  clearTimeout(settled);
  settled = window.setTimeout(() => (goal = -1), 900);
  if (goal === stops.length) $('.final').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  else jump(stops[goal]);
}
prev.onclick = () => step(-1);
next.onclick = () => step(1);
for (const name of ['wheel', 'touchmove']) addEventListener(name, () => (goal = -1), { passive: true });

cases.forEach((button, i) => (button.onclick = () => jump(TALK + (i + 0.35) * TALK_STEP)));
beats.forEach((button, i) => (button.onclick = () => { if (i === beatAt) work.show(i); else jump(PAY[i] + 0.15); }));

measure();
wake();
p = target;
render();
story.classList.add('live');
addEventListener('scroll', wake, { passive: true });
// 폰 브라우저의 주소창이 접히고 펴질 때
addEventListener('resize', () => { measure(); wake(); });
// 다른 도입 버튼이 보이는 동안에는 상단 바에 메뉴를 둔다
const asks = new Set<Element>();
const near = new IntersectionObserver((list) => {
  list.forEach(({ target, isIntersecting }) => (isIntersecting ? asks.add(target) : asks.delete(target)));
  header.classList.toggle('near', asks.size > 0);
});
document.querySelectorAll('.final [data-ask]').forEach((el) => near.observe(el));
new ResizeObserver(() => { measure(); wake(); }).observe(stage);
// 뒤 장면의 앱 화면을 미리 풀어 두어 처음 나타날 때 끊기지 않게 한다
addEventListener('load', () => setTimeout(() => phone.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; img.decode().catch(() => {}); }), 600), { once: true });
document.fonts.ready.then(() => { measure(); wake(); });
