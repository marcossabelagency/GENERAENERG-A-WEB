import { useSyncExternalStore } from 'react';
import { parsePath, pathFor, type Lang, type PageId } from './urls';
import { scrollToTop, jumpTo } from './scroll';
import { day } from './day';
import { UNICO } from './recurso';
import { traePagina } from '../pages';

/**
 * Enrutado sin recargar la página. Al cambiar de página el cielo (que no se desmonta) viaja en el tiempo hasta la hora de
 * la página nueva: esa es la transición.
 */
type Loc = { id: PageId; lang: Lang };
let loc: Loc = { id: '/', lang: 'es' };
let leaving = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const OUT_MS = 380;

if (UNICO) history.scrollRestoration = 'manual';
else if (typeof window !== 'undefined') {
  loc = parsePath(location.pathname);
  history.scrollRestoration = 'manual';
  addEventListener('popstate', () => go(parsePath(location.pathname), location.hash, false));
}

let timer = 0, vez = 0;
function go(next: Loc, hash: string, push: boolean) {
  const same = next.id === loc.id;
  if (push && !UNICO) history.pushState(null, '', pathFor(next.id, next.lang) + hash);
  if (same && next.lang === loc.lang) { if (hash) jumpTo(hash, true); else scrollToTop(true); return; }
  if (same) { loc = next; document.documentElement.lang = next.lang; emit(); return; } // solo cambia el idioma
  leaving = true; emit();
  day.travel();
  clearTimeout(timer);
  const trae = traePagina(next.id), turno = ++vez;
  timer = window.setTimeout(async () => {
    try { await trae; } catch { location.href = pathFor(next.id, next.lang) + hash; return; } // sin conexión o web recién actualizada: carga normal
    if (turno !== vez) return;
    loc = next; leaving = false;
    document.documentElement.lang = next.lang;
    scrollToTop(false);
    emit();
    if (hash) requestAnimationFrame(() => requestAnimationFrame(() => jumpTo(hash, false)));
    document.getElementById('contenido')?.focus({ preventScroll: true });
  }, OUT_MS);
}

export const navigate = (id: string, lang: Lang = loc.lang, hash = '') => go({ id: id as PageId, lang }, hash, true);
export const setServerLocation = (path: string) => { loc = parsePath(path); };
export const getLocation = () => loc;

const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useLoc = () => useSyncExternalStore(sub, () => loc, () => loc);
export const useLeaving = () => useSyncExternalStore(sub, () => leaving, () => false);
