import { film, forget } from './film';
import { payroll } from './payroll';

/** 첫 화면: 5초마다 폰 화면과 그림이 함께 넘어간다. */
export function hero(calm: boolean) {
  const root = document.querySelector<HTMLElement>('#hero')!;
  const phone = document.querySelector<HTMLElement>('#phone')!;
  const note = root.querySelector('.paused span')!;
  const buttons = [...root.querySelectorAll<HTMLElement>('[data-go]')];
  const panes = [...document.querySelectorAll<HTMLElement>('.stage [data-step]')];
  const boxes = [...root.querySelectorAll<HTMLElement>('[data-art]')];
  const holds = new Set<string>();
  const PAY = 3, paid = payroll(panes.find((el) => el.closest('.phone') && Number(el.dataset.step) === PAY)!);
  let at = 0, ready = false, timers: number[] = [];

  // 정산 차례가 되면 기사 네 명에게 차례로 지급한다. 다른 단계로 가면 지급 전으로 돌려 둔다.
  function payday() {
    timers.forEach(clearTimeout);
    timers = [];
    if (at === PAY && calm) return paid(4);
    if (at === PAY) { paid(0); timers = [1, 2, 3, 4].map((n) => window.setTimeout(paid, 600 + n * 500, n)); }
    else timers = [window.setTimeout(paid, 300, 0)];  // 사라지는 동안에는 그대로 둔다
  }

  // 그림은 첫 화면이 다 그려진 뒤에 받는다. 다음 그림은 앞 그림이 도는 동안 미리 받는다.
  function play() {
    if (!ready) return;
    boxes.forEach(async (box, i) => {
      if (i !== at && !film.ready(box)) return;
      const f = await film(box).catch(() => forget(box));  // 못 받으면 다음 차례에 다시 받는다
      if (!f) return;
      if (i !== at || holds.has('away') || holds.has('tab')) f.pause();
      else if (calm) f.goToAndStop(f.totalFrames - 25, true);
      else f.play();
      if (i === at) film(boxes[(at + 1) % boxes.length]).catch(() => forget(boxes[(at + 1) % boxes.length]));
    });
  }
  function go(next: number) {
    at = (next + boxes.length) % boxes.length;
    panes.forEach((el) => el.classList.toggle('on', Number(el.dataset.step) === at));
    buttons.forEach((b) => b.setAttribute('aria-current', String(Number(b.dataset.go) === at)));
    buttons.forEach((b) => b.classList.toggle('passed', Number(b.dataset.go) < at));  // 지나온 줄은 파랗게 이어 둔다
    payday();
    film.ready(boxes[at])?.then((f) => f.goToAndStop(0, true)).catch(() => {});
    play();
  }
  function hold(why: string, on: boolean) {
    if (holds.has(why) === on) return;
    on ? holds.add(why) : holds.delete(why);
    root.classList.toggle('hold', holds.size > 0);
    root.classList.toggle('peek', !calm && !holds.has('away') && (holds.has('mouse') || holds.has('press')));
    if (why === 'away' || why === 'tab') play();
  }

  // 5초 막대가 다 차면 다음 단계로 간다. 멈춤은 막대를 멈추는 것으로 끝난다.
  root.addEventListener('animationend', (e) => { if ((e.target as Element).matches('.bar')) go(at + 1); });
  buttons.forEach((b) => (b.onclick = () => go(Number(b.dataset.go))));

  // 마우스는 올리면, 손가락은 누르고 있으면, 키보드는 단계에 머무르면 멈춘다. 옆으로 밀면 단계가 넘어간다.
  let from: number | null = null;
  phone.onpointerenter = (e) => { if (e.pointerType === 'mouse') { note.textContent = '멈춤 · 커서를 떼면 이어져요'; hold('mouse', true); } };
  phone.onpointerleave = () => hold('mouse', false);
  phone.onpointerdown = (e) => {
    if (holds.has('away')) return;
    from = e.clientX;
    if (e.pointerType !== 'mouse') { note.textContent = '멈춤 · 손을 떼면 이어져요'; hold('press', true); }
  };
  addEventListener('pointerup', (e) => {
    hold('press', false);
    if (from === null) return;
    const moved = e.clientX - from;
    from = null;
    if (Math.abs(moved) > 40) go(at + (moved < 0 ? 1 : -1));
  });
  addEventListener('pointercancel', () => { from = null; hold('press', false); });
  root.addEventListener('focusin', (e) => hold('focus', (e.target as Element).matches('[data-go]:focus-visible')));
  root.addEventListener('focusout', () => hold('focus', false));
  document.addEventListener('visibilitychange', () => hold('tab', document.hidden));
  addEventListener('chat', (e) => hold('chat', (e as CustomEvent<boolean>).detail));

  root.classList.toggle('auto', !calm);
  const start = () => { ready = true; play(); };
  document.readyState === 'complete' ? start() : addEventListener('load', start, { once: true });
  return { hold };
}
