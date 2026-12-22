import { film, forget } from './film';

/** 정산 장면: 청소가 끝남 → 폰에 알림 → 눌러서 완료 → 이번 달 급여. 폰 화면과 오른쪽 그림이 같이 넘어간다. */
export function finish(calm: boolean, stage: HTMLElement) {
  const root = document.querySelector<HTMLElement>('#finish')!;
  const panes = [...root.querySelectorAll<HTMLElement>('[data-pay]')];
  const boxes = [...document.querySelectorAll<HTMLElement>('#pay-art [data-art]')];
  const ARTS = ['clean_work', 'booking', 'booking', 'payroll'];
  let timers: number[] = [], showing: string | null = null;

  const pane = (name: string) => {
    stage.dataset.pane = name;
    panes.forEach((el) => el.classList.toggle('on', el.dataset.pay === name));
  };
  function art(name: string | null) {
    showing = name;
    boxes.forEach(async (box) => {
      const on = box.dataset.art === name;
      if (name) box.classList.toggle('on', on);
      if (!on && !film.ready(box)) return;
      const f = await film(box).catch(() => forget(box));
      if (!f) return;
      if (box.dataset.art !== showing) f.pause();
      else calm ? f.goToAndStop(f.totalFrames - 25, true) : f.play();
    });
  }
  function show(i: number) {
    timers.forEach(clearTimeout);
    timers = [];
    const at = (ms: number, run: () => void) => (calm ? run() : void timers.push(window.setTimeout(run, ms)));
    root.classList.remove('open', 'sheeted', 'press', 'done');
    root.classList.toggle('noti', i > 0);
    art(ARTS[i]);
    if (i === 3) return pane('roll');
    pane('lock');
    if (i !== 2) return;
    at(350, () => root.classList.add('open'));
    at(750, () => { pane('day'); root.classList.add('sheeted'); });
    at(1750, () => root.classList.add('press'));
    at(2050, () => { root.classList.remove('sheeted', 'press'); });
    at(2300, () => root.classList.add('done'));
  }
  return {
    show,
    /** 장면이 다가오면 그림을 미리 받는다. */
    warm: () => boxes.forEach((box) => film(box).catch(() => forget(box))),
    leave: () => { timers.forEach(clearTimeout); art(null); },
  };
}
