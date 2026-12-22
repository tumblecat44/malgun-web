import { liquid, ease } from './liquid';
import { hero } from './hero';
import { talk } from './talk';
import { finish } from './finish';

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector(s) as T;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const narrow = matchMedia('(max-width:860px)');
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/** 스크롤 위치표. 단위는 화면 높이다. */
const TALK = 1, TALK_STEP = 0.6, FLOW = 3.4, FLOW_END = 4.6, PAY = [4.55, 5.05, 5.55, 6.4], ROUND = 6.9, ROUND_END = 7.3;

const story = $('#story'), stage = $('#stage'), header = $('#header');
const phoneAt = $('#phone-at'), phone = $('#phone');
const parts = { hero: $('#hero'), talk: $('#talk'), pay: $('#pay') };
const heroCopy = parts.hero, sky = liquid($<SVGSVGElement>('#liquid'));
const cases = [...document.querySelectorAll<HTMLElement>('.cases [data-case]')];
const beats = [...document.querySelectorAll<HTMLElement>('[data-beat][aria-current]')];

const intro = hero(calm);
const chat = talk(calm), work = finish(calm, stage);

let W = 0, H = 0, top = 0, bottom = 0, bar = 0, tall = false, moveX = 0, moveY = 0, shiftX = 0;
let p = 0, v = 0, target = 0, last = 0, running = false, drawn = '';
let act = '', caseAt = -1, beatAt = -1;

function measure() {
  W = stage.clientWidth; H = stage.clientHeight; top = story.offsetTop; bottom = top + story.offsetHeight; bar = header.offsetHeight; tall = narrow.matches;
  const title = parts.pay.querySelector<HTMLElement>('.copy')!;
  sky.resize(W, H, tall, tall ? (title.offsetTop - H * 0.03 - 12) / H : 0.42);
  const x = phoneAt.offsetLeft, y = phoneAt.offsetTop;
  stage.style.setProperty('--px', `${x}px`);
  shiftX = tall ? W / 2 - x : 0;                       // 폰에서는 그림이 빠진 자리만큼 가운데로
  moveX = tall ? W / 2 - x : W * 0.21 - x;
  moveY = tall ? bar + 6 + phone.offsetHeight / 2 - y : 0;
  drawn = '';
  chat.layout();
}

function jump(at: number) {
  scrollTo({ top: top + at * H, behavior: calm ? 'auto' : 'smooth' });
}
const mark = (list: HTMLElement[], i: number) => list.forEach((el, n) => el.setAttribute('aria-current', String(n === i)));

function setAct(next: string) {
  if (next === act) return;
  act = next;
  stage.dataset.act = next;
  for (const [name, el] of Object.entries(parts)) el.toggleAttribute('inert', name !== next);
  if (next === 'talk') { caseAt = -1; work.warm(); }
  if (next !== 'pay') { beatAt = -1; work.leave(); }
}

/** 매 프레임 돈다. 크기는 measure()에서 재 둔 값만 쓴다. 여기서 재면 브라우저가 배치를 매번 다시 계산한다. */
function render() {
  const now = scrollY, y = (now - top) / H;
  const s = clamp(y), e = clamp((y - ROUND) / (ROUND_END - ROUND));

  // 첫 화면의 글이 먼저 올라가고, 그 자리에 알림톡이 올라온다
  const out = clamp(s / 0.4), inn = clamp((s - 0.42) / 0.45), leave = clamp(p / 0.2), pay = clamp((p - 0.68) / 0.28);
  heroCopy.style.opacity = String(1 - out);
  heroCopy.style.transform = `translate3d(0,${(-out * H * 0.16).toFixed(1)}px,0)`;
  parts.talk.style.opacity = String(inn * (1 - leave));
  parts.talk.style.transform = tall ? `translate3d(0,${((1 - ease(inn)) * 20 - leave * 50).toFixed(1)}px,0)` : `translate3d(${(-leave * 90).toFixed(1)}px,${((1 - ease(inn)) * 140).toFixed(1)}px,0)`;
  parts.pay.style.opacity = String(pay);
  parts.pay.style.transform = tall ? `translate3d(0,${((1 - ease(pay)) * 70).toFixed(1)}px,0)` : `translate3d(${((1 - ease(pay)) * 90).toFixed(1)}px,0,0)`;

  const go = ease((p - 0.08) / 0.78), a = shiftX * ease(s);
  phoneAt.style.transform = `translate3d(${(a + (moveX - a) * go).toFixed(1)}px,${(moveY * go).toFixed(1)}px,0) rotate(${(-5 * Math.sin(Math.PI * go)).toFixed(2)}deg)`;

  const key = `${s.toFixed(4)}|${p.toFixed(4)}|${v.toFixed(3)}|${e.toFixed(4)}`;
  if (key !== drawn) { sky.draw({ s, p, v, e }); drawn = key; }

  setAct(p > 0.5 ? 'pay' : s > 0.41 ? 'talk' : 'hero');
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
  }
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
  const still = Math.abs(target - p) < 0.0004 && Math.abs(v) < 0.004;
  if (still) { p = target; v = 0; running = false; }
  render();
  if (running) requestAnimationFrame(frame);
}
function wake() {
  target = clamp((scrollY - top) / H / (FLOW_END - FLOW) - FLOW / (FLOW_END - FLOW));
  if (calm) { p = target < 0.5 ? 0 : 1; target = p; }
  if (running) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}

cases.forEach((button, i) => (button.onclick = () => jump(TALK + (i + 0.35) * TALK_STEP)));
beats.forEach((button, i) => (button.onclick = () => { if (i === beatAt) work.show(i); else jump(PAY[i] + 0.15); }));

measure();
wake();
p = target;
render();
story.classList.add('live');
addEventListener('scroll', wake, { passive: true });
new ResizeObserver(() => { measure(); wake(); }).observe(stage);
// 뒤 장면의 앱 화면을 미리 풀어 두어 처음 나타날 때 끊기지 않게 한다
addEventListener('load', () => setTimeout(() => phone.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; img.decode().catch(() => {}); }), 600), { once: true });
document.fonts.ready.then(() => chat.layout());
