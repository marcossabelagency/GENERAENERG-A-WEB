import type { ComponentType } from 'react';
import type { PageId } from '../lib/urls';

/** Cada página viaja en su propio archivo: quien entra en la portada no descarga el visor de Trabajos ni el mapa de Nosotros. */
const CARGA: Record<PageId, () => Promise<{ default: ComponentType }>> = {
  '/': () => import('./Home'), '/servicios': () => import('./Services'), '/trabajos': () => import('./Projects'), '/nosotros': () => import('./About'), '/contacto': () => import('./Contact'),
  '/aviso-legal': () => import('./Legal'), '/privacidad': () => import('./Legal'), '/cookies': () => import('./Legal'), '/404': () => import('./NotFound'),
};
const lista: Partial<Record<PageId, ComponentType>> = {};
export const traePagina = async (id: PageId) => { lista[id] ??= (await CARGA[id]()).default; };
export const pagina = (id: PageId) => lista[id]!;
/** Con la primera página ya en marcha, trae las demás en segundo plano: al pulsar en el menú, ya están. */
export const traeElResto = () => { for (const id of Object.keys(CARGA) as PageId[]) traePagina(id).catch(() => { /* se reintenta al entrar */ }); };
