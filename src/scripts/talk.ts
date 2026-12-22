/** 알림톡 장면: 왼쪽 입력칸의 글이 폰 속 알림톡에 그대로 들어간다. */
export function talk(calm: boolean) {
  const thread = document.querySelector<HTMLElement>('#thread')!;
  const messages = [...thread.children] as HTMLElement[];
  const leads = [...document.querySelectorAll<HTMLElement>('[data-lead]')];
  const panels = [...document.querySelectorAll<HTMLElement>('[data-fields]')];
  const fields = [
    { name: 'address', panel: 'visit', count: '' },
    { name: 'prep', panel: 'visit', count: '#count' },
    { name: 'note', panel: 'cancel', count: '#count-note' },
  ].map((f) => {
    const input = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#f-${f.name}`)!;
    return { ...f, input, sample: input.defaultValue, counter: f.count ? document.querySelector(f.count) : null, marks: [...thread.querySelectorAll<HTMLElement>(`[data-bind=${f.name}]`)] };
  });
  type Field = (typeof fields)[number];
  let at = 0, timer = 0, typing: Field[] = [];
  const played = new Set<string>();

  function write(field: Field, text: string) {
    field.input.value = text;
    sync(field);
  }
  function sync({ name, input, marks, counter }: Field) {
    marks.forEach((mark) => (mark.textContent = input.value.trim() || (name === 'note' ? '' : '없음')));
    if (counter) counter.textContent = String([...input.value].length);
    layout();
  }
  const light = (field?: Field) => fields.forEach((f) => {
    f.marks.forEach((mark) => mark.classList.toggle('lit', f === field));
    f.input.classList.toggle('typing', f === field && document.activeElement !== f.input);
  });

  /** 새 말풍선이 오면 카톡처럼 앞 말풍선을 위로 밀어 올린다. */
  function layout() {
    const room = thread.parentElement!.clientHeight, li = messages[at];
    const over = Math.max(0, li.offsetTop + li.offsetHeight - messages[0].offsetTop - room);
    thread.style.transform = `translate3d(0,${-Math.min(over, li.offsetTop - messages[0].offsetTop)}px,0)`;
  }
  /** 써지던 글을 끝까지 채우고 멈춘다. */
  function settle() {
    clearTimeout(timer);
    const rest = typing;
    typing = [];
    rest.forEach((f) => write(f, f.sample));
    light();
  }
  /** 입력칸이 처음 나오면 글이 써지는 모습을 한 번 보여 준다. 사용자가 손대면 바로 비켜 준다. */
  function demo(panel: string) {
    if (calm || played.has(panel)) return;
    played.add(panel);
    typing = fields.filter((f) => f.panel === panel && f.input.offsetParent);  // 폰에서는 주소 칸이 없다
    typing.forEach((f) => write(f, ''));
    const queue = typing.flatMap((f) => [...f.sample].map((_, i) => ({ f, text: f.sample.slice(0, i + 1) })));
    const next = () => {
      const step = queue.shift();
      if (!step) return settle();
      light(step.f);
      write(step.f, step.text);
      timer = window.setTimeout(next, step.text === step.f.sample ? 420 : 42);
    };
    timer = window.setTimeout(next, 350);
  }
  function show(i: number) {
    at = i;
    const panel = i === messages.length - 1 ? 'cancel' : 'visit';
    messages.forEach((el, n) => el.classList.toggle('on', n <= i));
    leads.forEach((el, n) => el.classList.toggle('on', n === i));
    if (typing.length && typing[0].panel !== panel) settle();
    panels.forEach((el) => {
      el.classList.toggle('on', el.dataset.fields === panel);
      el.toggleAttribute('inert', el.dataset.fields !== panel);
    });
    demo(panel);
    layout();
  }
  fields.forEach((field) => {
    field.input.addEventListener('focus', () => {
      played.add(field.panel);
      if (typing.length) settle();
      light(field);
    });
    field.input.addEventListener('blur', () => light());
    field.input.addEventListener('input', () => sync(field));
  });
  return { show, layout };
}
