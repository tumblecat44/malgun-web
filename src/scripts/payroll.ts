/** 기사 급여 화면에서 앞에서부터 n명까지 지급한 모습을 만든다. 0이면 지급 전으로 돌아간다. */
export function payroll(pane: HTMLElement) {
  const root = pane.querySelector<HTMLElement>('[data-payroll]')!;
  const marks = [...root.querySelectorAll<HTMLElement>('[data-paid]')], count = root.querySelector<HTMLElement>('.paid-count')!;
  return (n: number) => {
    marks.forEach((el, i) => el.classList.toggle('on', i < n));
    count.classList.toggle('full', n === marks.length);
    count.querySelector('b')!.textContent = String(n);
    root.classList.toggle('all-paid', n === marks.length);
  };
}
