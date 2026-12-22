/**
 * Calculadora orientativa. TODO: Jorge tiene que validar estos supuestos antes de publicar (están aquí todos juntos).
 */
export const SUPUESTOS = {
  /** kWh que da al año cada kWp bien orientado en la Marina Alta */
  kwhPorKwp: 1550,
  /** potencia de una placa, en kWp */
  placa: 0.45,
  /** precio medio del kWh con impuestos */
  precio: 0.2,
  /** lo que se paga por el kWh que se vierte a la red */
  excedente: 0.06,
  /** parte fija de la factura (potencia, contador) */
  fijo: 12,
  /** coche: 12.000 km al año a 17 kWh cada 100 km */
  cocheMes: 170,
  /** un día despejado da más que el día medio del año */
  despejado: 1.25,
  /** margen de prudencia sobre el ahorro */
  margen: 0.92,
};
export type Casa = { bill: number; night: boolean; battery: boolean; car: boolean };
export type Hora = { h: number; sun: number; use: number; bat: number; net: number };
const S = SUPUESTOS;
const sol = (h: number) => { const x = (h - 7) / 13; return x <= 0 || x >= 1 ? 0 : Math.pow(Math.sin(Math.PI * x), 1.5); };
const bump = (h: number, c: number, w: number) => { const d = Math.min(Math.abs(h - c), 24 - Math.abs(h - c)); return Math.exp(-(d * d) / (2 * w * w)); };
const N = 96; // un punto cada 15 minutos
const norm = (f: (h: number) => number) => { const a = Array.from({ length: N }, (_, i) => f((i / N) * 24)), t = a.reduce((x, y) => x + y, 0); return a.map((v) => v / t); };
const SOL = norm(sol);
const DIA = norm((h) => 0.32 + bump(h, 8, 1.1) * 0.7 + bump(h, 13.5, 2.6) * 1.15 + bump(h, 21, 1.6) * 0.55);
const NOCHE = norm((h) => 0.3 + bump(h, 7.8, 0.9) * 0.75 + bump(h, 14, 1.4) * 0.4 + bump(h, 21.2, 1.9) * 1.7);
const COCHE_DIA = norm((h) => bump(h, 13.8, 2)), COCHE_NOCHE = norm((h) => bump(h, 1.5, 2));

function simula(prod: number, uso: number, coche: number, c: Casa, cap: number) {
  const base = c.night ? NOCHE : DIA, carga = c.battery || !c.night ? COCHE_DIA : COCHE_NOCHE;
  let stored = cap * 0.35, self = 0, exp = 0;
  let out: { sun: number; use: number; bat: number; net: number }[] = [];
  for (let d = 0; d < 2; d++) { // el segundo día parte de la batería tal como queda el primero
    self = exp = 0; out = [];
    for (let i = 0; i < N; i++) {
      const p = SOL[i] * prod, u = base[i] * uso + carga[i] * coche;
      const directo = Math.min(p, u); let sobra = p - directo, falta = u - directo, b = 0;
      if (cap) { const e = Math.min(sobra, cap - stored); stored += e; sobra -= e; b = Math.min(falta, stored); stored -= b; falta -= b; }
      self += directo + b; exp += sobra; out.push({ sun: p * 4, use: u * 4, bat: b * 4, net: falta * 4 }); // ×4: de kWh por cuarto de hora a kW
    }
  }
  return { self, exp, out };
}

export function calcula(c: Casa) {
  const mes = Math.max(40, (c.bill - S.fijo) / S.precio), coche = c.car ? S.cocheMes : 0;
  const anual = (mes + coche) * 12;
  const panels = Math.max(4, Math.min(60, Math.ceil(anual / S.kwhPorKwp / S.placa)));
  const year = Math.round((panels * S.placa * S.kwhPorKwp) / 100) * 100;
  const cap = c.battery ? Math.max(5, Math.min(30, Math.round(((mes * 12) / 365) * 0.5 / 5) * 5)) : 0;
  const uso = (mes * 12) / 365, uc = (coche * 12) / 365, medio = simula(year / 365, uso, uc, c, cap), claro = simula((year / 365) * S.despejado, uso, uc, c, cap);
  const total = uso + uc, resto = (total - medio.self) * S.precio;
  const dia = (medio.self * S.precio + Math.min(medio.exp * S.excedente, resto)) * S.margen;
  return { panels, year, cap, saving: Math.round((dia * 365) / 12 / 5) * 5, self: Math.round((medio.self / total) * S.margen * 100), hours: claro.out.map((o, i): Hora => ({ h: (i / N) * 24, ...o })) };
}
