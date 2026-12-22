/** 알림톡 장면: 왼쪽에 적은 준비사항이 폰 속 알림톡에 그대로 들어가고, 청소 완료에서는 보낼 카톡을 고른다. */
export function talk(calm: boolean, stage: HTMLElement) {
  const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
  const thread = $('#thread'), messages = [...thread.children] as HTMLElement[];
  const leads = [...document.querySelectorAll<HTMLElement>('[data-lead]')];
  const panels = [...document.querySelectorAll<HTMLElement>('[data-fields]')];
  const DONE = messages.length - 1, CANCEL = DONE - 1;
  let at = 0;

  /** 새 말풍선이 오면 카톡처럼 앞 말풍선을 위로 밀어 올린다. */
  function layout() {
    const room = thread.parentElement!.clientHeight, li = messages[at];
    const over = Math.max(0, li.offsetTop + li.offsetHeight - messages[0].offsetTop - room);
    thread.style.transform = `translate3d(0,${-Math.min(over, li.offsetTop - messages[0].offsetTop)}px,0)`;
  }

  // ---- 준비사항 ----
  const input = $<HTMLInputElement>('#f-prep'), sample = input.defaultValue, counter = $('#count');
  const marks = [...thread.querySelectorAll<HTMLElement>('[data-bind=prep]')];
  let timer = 0, typing = false, typed = false;
  function sync() {
    marks.forEach((mark) => (mark.textContent = input.value.trim() || '없음'));
    counter.textContent = String([...input.value].length);
    layout();
  }
  const light = (on: boolean) => {
    marks.forEach((mark) => mark.classList.toggle('lit', on));
    input.classList.toggle('typing', on && document.activeElement !== input);
  };
  /** 써지던 글을 끝까지 채우고 멈춘다. */
  function settle() {
    clearTimeout(timer);
    if (typing) { typing = false; input.value = sample; sync(); }
    light(false);
  }
  /** 처음 나오면 글이 써지는 모습을 한 번 보여 준다. 사용자가 손대면 바로 비켜 준다. */
  function type() {
    if (calm || typed) return;
    typed = typing = true;
    let n = 0;
    input.value = '';
    sync();
    const next = () => {
      if (n >= sample.length) return settle();
      light(true);
      input.value = sample.slice(0, ++n);
      sync();
      timer = window.setTimeout(next, n === sample.length ? 420 : 42);
    };
    timer = window.setTimeout(next, 350);
  }
  input.addEventListener('focus', () => { typed = true; settle(); light(true); });
  input.addEventListener('blur', () => light(false));
  input.addEventListener('input', sync);

  // ---- 청소를 마치고 보낼 카톡 고르기 ----
  const choose = $('#choose'), options = [...choose.querySelectorAll<HTMLElement>('[data-pick]')];
  const picked = $('#picked'), pickedName = $('#picked-name'), repick = $<HTMLButtonElement>('#repick');
  let timers: number[] = [], sent = false;
  const later = (ms: number, run: () => void) => void timers.push(window.setTimeout(run, calm ? 0 : ms));
  const stop = () => { timers.forEach(clearTimeout); timers = []; };

  function sheet(open: boolean) {
    choose.classList.toggle('sheeted', open);
    choose.toggleAttribute('inert', !open);
  }
  function open(demo: boolean) {
    stop();
    messages[DONE].classList.remove('on');
    stage.classList.add('choosing');
    later(280, () => sheet(true));
    if (demo && !calm) later(2100, () => pick(0));  // 손대지 않으면 하나를 골라 보여 준다
  }
  function pick(i: number) {
    stop();
    const option = options[i];
    options.forEach((el, n) => el.setAttribute('aria-pressed', String(n === i)));
    picked.textContent = option.dataset.text!;
    pickedName.textContent = option.textContent;
    sent = true;
    const back = choose.contains(document.activeElement);
    later(320, () => sheet(false));
    later(560, () => {
      stage.classList.remove('choosing');
      messages[DONE].classList.add('on');
      layout();
      if (back) repick.focus({ preventScroll: true });
    });
  }
  options.forEach((el, i) => (el.onclick = () => pick(i)));
  choose.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && choose.classList.contains('sheeted') && !sent) stop(); });
  repick.onclick = () => open(false);
  function leave() {
    stop();
    sheet(false);
    stage.classList.remove('choosing');
  }

  function show(i: number) {
    at = i;
    const panel = i === DONE ? 'done' : i === CANCEL ? 'cancel' : 'visit';
    messages.forEach((el, n) => el.classList.toggle('on', n <= i && (n < DONE || sent)));
    leads.forEach((el, n) => el.classList.toggle('on', n === i));
    panels.forEach((el) => {
      el.classList.toggle('on', el.dataset.fields === panel);
      el.toggleAttribute('inert', el.dataset.fields !== panel);
    });
    panel === 'visit' ? type() : settle();
    leave();
    if (i === DONE && !sent) open(true);
    layout();
  }
  return { show, layout, leave };
}
