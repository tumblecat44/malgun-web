import { film, forget } from './film';

/** 지원하는 기능의 그림: 다가오면 받고, 보이는 동안만 움직인다. */
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const seen = new Set<Element>();
const watch = new IntersectionObserver((entries) => entries.forEach(async ({ target, isIntersecting }) => {
  const box = target as HTMLElement;
  isIntersecting ? seen.add(box) : seen.delete(box);
  if (!isIntersecting && !film.ready(box)) return;
  const f = await film(box).catch(() => forget(box));
  if (!f) return;
  if (!seen.has(box)) f.pause();
  else calm ? f.goToAndStop(f.totalFrames - 25, true) : f.play();
}), { rootMargin: '200px 0px' });
document.querySelectorAll('[data-show]').forEach((box) => watch.observe(box));
