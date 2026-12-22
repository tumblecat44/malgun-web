/**
 * 파란 영역 한 덩어리. 첫 화면에서는 오른쪽 위가 둥글고, 정산으로 갈 때 액체처럼 왼쪽으로 흐르고, 끝에서 오른쪽 아래가 둥글어진다.
 * 넓은 화면은 가로로, 폰은 세로로 흐른다. main은 흐르는 방향, cross는 그 직각 방향이다.
 */
export interface Flow { s: number; p: number; v: number; e: number }

const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const ease = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };
const bump = (c: number, mid: number, width: number) => Math.exp(-(((c - mid) / width) ** 2));
const N = 44;
type Point = [number, number];
const at = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** 점과 점 사이를 곡선으로 잇는다. 각이 보이지 않게 가운데 점을 지난다. */
function curve(points: Point[]) {
  let d = at(points[0]);
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b] = [points[i], points[i + 1]];
    d += `Q${at(a)} ${at([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])}`;
  }
  return `${d}L${at(points[points.length - 1])}`;
}

export function liquid(svg: SVGSVGElement) {
  const [haloL, black, haloR, blue] = svg.querySelectorAll('path');
  let W = 0, H = 0, tall = false, end = 0.42;

  /** stop: 다 흘러간 뒤 파란 면이 끝나는 자리 (0~1) */
  function resize(w: number, h: number, isTall: boolean, stop: number) {
    [W, H, tall, end] = [w, h, isTall, stop];
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  }

  /** 주소창이 접혀 보이는 높이가 달라지면 끝나는 자리만 옮긴다. */
  const stopAt = (stop: number) => { end = stop; };

  /** 가장자리 한 줄. 가운데(mid)가 먼저 움직이고 양끝이 따라와서 늘어진다. */
  function edge(from: number, to: number, f: Flow, delay: number, lag: number, mid: number, round: (c: number) => number) {
    const M = tall ? H : W, C = tall ? W : H;
    const span = 1 - delay - lag, wobble = Math.max(-1, Math.min(1, f.v * 0.45)) * 0.028;
    const points: Point[] = [];
    for (let i = 0; i <= N; i++) {
      const c = (1 - Math.cos((Math.PI * i) / N)) / 2;  // 둥근 끝은 촘촘하게
      const t = ease((f.p - delay - lag * (1 - bump(c, mid, 0.34))) / span);
      const m = (from + (to - from) * t - wobble * Math.sin(Math.PI * c)) * M + round(c * C);
      points.push(tall ? [c * C, m] : [m, c * C]);
    }
    return points;
  }
  const arc = (x: number) => 1 - Math.sqrt(1 - clamp(x) ** 2);

  function draw(f: Flow) {
    const M = tall ? H : W, C = tall ? W : H;
    // 위쪽 모서리: 스크롤한 만큼(s) 위로 밀려 올라가 사라진다
    const top = (rm: number, rc: number) => (c: number) => tall
      ? rm * M * (1 - f.s) * arc(Math.abs(c / C - 0.5) * 2)
      : rm * M * arc(1 - (c + f.s * H) / (rc * C));
    // 아래쪽 모서리: 끝(e)에서 올라온다
    const bottom = (rm: number, rc: number) => (c: number) => tall
      ? -rm * M * f.e * arc(Math.abs(c / C - 0.5) * 2)
      : -rm * M * arc(1 - (C - c + (1 - f.e) * rc * C) / (rc * C));

    const L = edge(tall ? 0.54 : 0.63, -0.04, f, 0.06, 0.26, 0.58, tall ? top(0.046, 1) : top(0.1776, 0.22));
    const haloLeft = edge(tall ? 0.5 : 0.575, -0.2, f, 0, 0.24, 0.58, tall ? top(0.05, 1) : top(0.102, 0.15));
    const R = edge(1.12, end, f, 0.34, 0.22, 0.4, tall ? bottom(0.05, 1) : bottom(0.15, 0.24));
    const haloRight = edge(1.2, end + (tall ? 0.03 : 0.045), f, 0.38, 0.24, 0.46, tall ? bottom(0.045, 1) : bottom(0.1, 0.17));

    const far = tall ? `L${C} ${M}L0 ${M}Z` : `L${M} ${C}L${M} 0Z`;
    const band = (a: Point[], b: Point[]) => `M${curve(a)}L${curve([...b].reverse())}Z`;
    haloL.setAttribute('d', `M${curve(haloLeft)}${far}`);
    // 검정은 R보다 안쪽에서 시작해 파란 면 밑에 숨는다
    black.setAttribute('d', f.p > 0.3 ? `M${curve(R)}${far}` : '');
    haloR.setAttribute('d', f.p > 0.3 ? band(L, haloRight) : '');
    blue.setAttribute('d', band(L, R));
  }
  return { resize, stopAt, draw };
}
