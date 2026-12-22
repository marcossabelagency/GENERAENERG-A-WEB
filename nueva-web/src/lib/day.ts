import { useEffect, type RefObject } from 'react';
import { clamp, docTop, onFrame, onMeasure, view } from './scroll';

/**
 * La hora de la web. Todo (cielo, luz de las fotos, casa 3D, color del texto) sale de aquí. Cada sección dice entre qué
 * horas transcurre (useHours) y el scroll hace avanzar el reloj.
 */
type Keys = [number, number][];
type Stop = { el: HTMLElement; a: number; b: number; y0: number; y1: number; keys?: Keys };
const stops = new Set<Stop>();
let sorted: Stop[] = [];
let slow = 0;

export const day = {
  /** hora suavizada (puede pasar de 24: es el día siguiente) */
  hour: 6.7,
  target: 6.7,
  /** altura del horizonte del cielo en pantalla: 0 = arriba, 1 = abajo (la portada lo mueve con su foto) */
  horizon: 1,
  horizonOwner: false,
  /** hora fijada a mano, p. ej. al recorrer la gráfica de la calculadora */
  hold: null as number | null,
  travel() { slow = 1.6; },
  jump(h: number) { this.hour = this.target = h; },
};

const measure = () => {
  sorted = [...stops];
  for (const s of sorted) {
    const top = docTop(s.el), bottom = top + s.el.offsetHeight;
    if (s.keys) { s.y0 = top; s.y1 = bottom - view.h; continue; }
    s.y0 = Math.max(0, top - view.h / 2);
    s.y1 = Math.min(view.max, bottom - view.h / 2);
  }
  sorted.sort((p, q) => p.y0 - q.y0);
};

const targetAt = (y: number) => {
  if (!sorted.length) return day.target;
  let cur = sorted[0];
  for (const s of sorted) if (y >= s.y0) cur = s;
  const p = clamp((y - cur.y0) / Math.max(1, cur.y1 - cur.y0));
  const k = cur.keys;
  if (!k) return cur.a + (cur.b - cur.a) * p;
  let i = 0; while (i < k.length - 2 && p > k[i + 1][0]) i++;
  return k[i][1] + (k[i + 1][1] - k[i][1]) * clamp((p - k[i][0]) / (k[i + 1][0] - k[i][0]));
};

let started = false;
let first = true;
export function startDay() {
  if (started) return;
  started = true;
  onMeasure(measure);
  onFrame((_, dt) => {
    if (!sorted.length) return;
    let to = day.hold ?? targetAt(view.y);
    if (first) { day.hour = to; first = false; }
    // al cambiar de página, por el camino corto (hacia delante si se puede)
    while (to - day.hour > 14) day.hour += 24;
    while (day.hour - to > 14) day.hour -= 24;
    day.target = to;
    slow = Math.max(0, slow - dt);
    day.hour += (to - day.hour) * (1 - Math.exp(-dt * (slow > 0 ? 2.6 : 7)));
    if (!day.horizonOwner) day.horizon += (1 - day.horizon) * (1 - Math.exp(-dt * 5));
    const h = ((day.hour % 24) + 24) % 24;
    const tone = h > 7.9 && h < 19.15 ? 'day' : 'night';
    if (document.documentElement.dataset.tone !== tone) { document.documentElement.dataset.tone = tone; document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tone === 'day' ? '#a5d2bd' : '#04150f'); }
  });
}

/** keys: para secciones fijas, qué hora es en cada punto del recorrido ([progreso, hora]) */
export function useHours(ref: RefObject<HTMLElement | null>, a: number, b: number, keys?: Keys) {
  useEffect(() => {
    if (!ref.current) return;
    const s: Stop = { el: ref.current, a, b, y0: 0, y1: 1, keys };
    stops.add(s); measure();
    return () => { stops.delete(s); measure(); };
      // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, a, b]);
}

export const fmtHour = (h: number) => { const m = Math.floor((((h % 24) + 24) % 24) * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
/** Fuerza del sol 0–1 en un día largo de primavera (6:40 a 20:30) */
export const sunPower = (h: number) => { const x = (((h % 24) + 24) % 24 - 6.65) / 13.85; return x <= 0 || x >= 1 ? 0 : Math.pow(Math.sin(Math.PI * x), 1.25); };
