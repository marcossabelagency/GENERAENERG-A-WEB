import { useEffect, type RefObject } from 'react';
import type Lenis from 'lenis';

/** Un solo bucle de animación para toda la web. Cada pieza se apunta con onFrame y se da de baja al desmontarse. */
type Frame = (t: number, dt: number) => void;
const frames = new Set<Frame>();
let lenis: Lenis | null = null;
let last = 0;
let running = false;

export const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const view = { y: 0, h: 800, w: 1280, max: 1, v: 0 };
export const pointer = { x: 0, y: 0, sx: 0, sy: 0 };

const loop = (now: number) => {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  lenis?.raf(now);
  const y = window.scrollY;
  view.v = y - view.y;
  view.y = y;
  pointer.sx += (pointer.x - pointer.sx) * (1 - Math.exp(-dt * 4));
  pointer.sy += (pointer.y - pointer.sy) * (1 - Math.exp(-dt * 4));
  frames.forEach((f) => f(now / 1000, dt));
  requestAnimationFrame(loop);
};

export function onFrame(f: Frame) { frames.add(f); return () => { frames.delete(f); }; }

const measures = new Set<() => void>();
const measureAll = () => {
  view.h = window.innerHeight; view.w = document.documentElement.clientWidth;
  view.max = Math.max(1, document.documentElement.scrollHeight - view.h);
  measures.forEach((m) => m());
};
export function onMeasure(f: () => void) { measures.add(f); f(); return () => { measures.delete(f); }; }

export async function startScroll() {
  if (running) return;
  running = true;
  measureAll();
  view.y = scrollY;
  addEventListener('resize', measureAll);
  new ResizeObserver(measureAll).observe(document.body);
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { pointer.x = (e.clientX / view.w) * 2 - 1; pointer.y = (e.clientY / view.h) * 2 - 1; } }, { passive: true });
  requestAnimationFrame(loop);
  if (!reduced() && matchMedia('(hover: hover)').matches) {
    const { default: L } = await import('lenis');
    lenis = new L({ lerp: 0.11, wheelMultiplier: 1, anchors: false });
  }
}

export function scrollToTop(smooth: boolean) {
  if (lenis && smooth) lenis.scrollTo(0, { duration: 1.2 });
  else { lenis?.scrollTo(0, { immediate: true, force: true }); window.scrollTo(0, 0); }
}
export function jumpTo(hash: string, smooth: boolean) {
  const el = document.querySelector<HTMLElement>(hash);
  if (!el) return;
  const y = el.getBoundingClientRect().top + scrollY - (el.dataset.offset ? +el.dataset.offset : 0);
  if (lenis && smooth) lenis.scrollTo(y, { duration: 1.4 });
  else { lenis?.scrollTo(y, { immediate: true, force: true }); window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior }); }
}
export const lockScroll = (on: boolean) => { if (on) lenis?.stop(); else lenis?.start(); document.documentElement.style.overflow = on ? 'hidden' : ''; };

/** Distancia real de un elemento al principio del documento (sin contar transformaciones ni «sticky»). */
export function docTop(el: HTMLElement) { let y = 0; let n: HTMLElement | null = el; while (n) { y += n.offsetTop; n = n.offsetParent as HTMLElement | null; } return y; }

/**
 * Progreso de una sección según el scroll, sin volver a pintar React. mode «pin»: 0 al fijarse y 1 al soltarse (secciones
 * altas con interior «sticky»). mode «pass»: 0 cuando asoma por abajo y 1 cuando sale por arriba.
 */
export function useProgress(ref: RefObject<HTMLElement | null>, cb: (p: number, visible: boolean, dt: number, t: number) => void, mode: 'pin' | 'pass' = 'pin') {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let top = 0, h = 1, prev = NaN, prevVis = false;
    const offM = onMeasure(() => { top = docTop(el); h = el.offsetHeight; prev = NaN; });
    const offF = onFrame((t, dt) => {
      const p = mode === 'pin' ? (view.y - top) / Math.max(1, h - view.h) : (view.y + view.h - top) / (h + view.h);
      const vis = view.y + view.h > top - 80 && view.y < top + h + 80;
      if (!vis && !prevVis && p === prev) return;
      prev = p; prevVis = vis;
      cb(Math.min(1, Math.max(0, p)), vis, dt, t);
    });
    return () => { offM(); offF(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** Pantalla estrecha o en vertical: la composición de una sola columna (misma condición que en los estilos). */
export const vertical = () => view.w < 640 || view.w / view.h <= 0.9;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const range = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
export const smooth = (v: number, a = 0, b = 1) => { const t = range(v, a, b); return t * t * (3 - 2 * t); };
export const ease = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
