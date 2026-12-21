/**
 * El color del cielo a cada hora. Todo sale de los verdes del logo (lima #b6cc00 → verde profundo #0c674e): por eso el
 * amanecer de esta web es verde y no naranja. top = arriba, mid = centro, hor = horizonte, glow = halo del sol.
 */
type Key = { h: number; top: string; mid: string; hor: string; glow: string; stars: number };
const KEYS: Key[] = [
  { h: 0, top: '#020b08', mid: '#04170f', hor: '#08291d', glow: '#0c674e', stars: 1 },
  { h: 5.4, top: '#020e0a', mid: '#052019', hor: '#0a3d2f', glow: '#187449', stars: 0.9 },
  { h: 6.6, top: '#03211c', mid: '#0d5142', hor: '#a8a63c', glow: '#ffdf6e', stars: 0.4 },
  { h: 7.5, top: '#0d4f44', mid: '#4c9a6c', hor: '#e2d970', glow: '#fff0a6', stars: 0 },
  { h: 8.5, top: '#6fae98', mid: '#b9d9b0', hor: '#f7f2c9', glow: '#fffbdc', stars: 0 },
  { h: 10, top: '#a9d6c6', mid: '#d8eed6', hor: '#fbfcef', glow: '#ffffff', stars: 0 },
  { h: 13, top: '#bfe2cf', mid: '#e4f3df', hor: '#fcfef6', glow: '#ffffff', stars: 0 },
  { h: 16.5, top: '#c3e2bd', mid: '#ebf3cd', hor: '#fdf9da', glow: '#fff8cf', stars: 0 },
  { h: 18.6, top: '#86bd84', mid: '#cfdb83', hor: '#f8e79a', glow: '#fff0a0', stars: 0 },
  { h: 19.7, top: '#125646', mid: '#4c9450', hor: '#e3cf54', glow: '#ffe680', stars: 0 },
  { h: 20.6, top: '#052a23', mid: '#0f5645', hor: '#94992f', glow: '#e8c84a', stars: 0.4 },
  { h: 21.8, top: '#031510', mid: '#062a20', hor: '#0e4a39', glow: '#187449', stars: 0.9 },
  { h: 24, top: '#020b08', mid: '#04170f', hor: '#08291d', glow: '#0c674e', stars: 1 },
];
export const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const K = KEYS.map((k) => ({ h: k.h, top: rgb(k.top), mid: rgb(k.mid), hor: rgb(k.hor), glow: rgb(k.glow), stars: k.stars }));
const lerp = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);

export function skyAt(hour: number) {
  const h = ((hour % 24) + 24) % 24;
  let i = 0;
  while (i < K.length - 2 && h >= K[i + 1].h) i++;
  const a = K[i], b = K[i + 1], t0 = (h - a.h) / (b.h - a.h), t = t0 * t0 * (3 - 2 * t0);
  return { top: lerp(a.top, b.top, t), mid: lerp(a.mid, b.mid, t), hor: lerp(a.hor, b.hor, t), glow: lerp(a.glow, b.glow, t), stars: a.stars + (b.stars - a.stars) * t };
}
/** Sol en pantalla: x 0–1; alt = altura sobre el horizonte en fracción de pantalla (negativa = puesto) */
export function sunAt(hour: number) {
  const h = ((hour % 24) + 24) % 24, p = (h - 6.55) / 13.95;
  return { x: 0.565 + 0.3 * Math.min(1.1, Math.max(-0.1, p)) , alt: p < -0.12 || p > 1.12 ? -0.3 : Math.sin(Math.PI * p) * 0.86 };
}
