import type { AnimationItem } from 'lottie-web';

const films = new Map<HTMLElement, Promise<AnimationItem>>();

/** data-art 상자에 그림을 한 번만 받아 넣는다. */
export function film(box: HTMLElement) {
  if (!films.has(box)) films.set(box, (async () => {
    const [{ default: lottie }, data] = await Promise.all([
      import('lottie-web/build/player/lottie_light'),
      fetch(`/art/${box.dataset.art}.json`).then((r) => r.json()),
    ]);
    return lottie.loadAnimation({ container: box, renderer: 'svg', loop: true, autoplay: false, animationData: data });
  })());
  return films.get(box)!;
}
film.ready = (box: HTMLElement) => films.get(box);
/** 못 받은 그림은 지워 두어 다음 차례에 다시 받는다. */
export const forget = (box: HTMLElement) => { films.delete(box); };
