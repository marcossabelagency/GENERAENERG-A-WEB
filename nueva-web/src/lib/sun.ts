/** Posición real del sol en Dénia, calculada en el navegador (sin pedir datos a nadie). */
const LAT = 38.84, LON = 0.107, R = Math.PI / 180;

export function solar(date: Date) {
  const d = date.getTime() / 86400000 + 2440587.5 - 2451545;
  const g = (357.529 + 0.98560028 * d) * R, q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R, e = 23.439 * R;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
  const lst = (((18.697374558 + 24.06570982441908 * d) % 24) * 15 + LON) * R;
  const ha = lst - ra;
  const alt = Math.asin(Math.sin(LAT * R) * Math.sin(dec) + Math.cos(LAT * R) * Math.cos(dec) * Math.cos(ha));
  return { alt: alt / R, dec };
}

/** Amanecer y atardecer de hoy (busca el cruce de −0,83°). */
export function sunTimes(date: Date) {
  const start = new Date(date); start.setHours(0, 0, 0, 0);
  let rise: Date | null = null, set: Date | null = null, prev = solar(start).alt;
  for (let m = 2; m <= 1440; m += 2) {
    const t = new Date(start.getTime() + m * 60000), a = solar(t).alt;
    if (prev < -0.83 && a >= -0.83) rise = t;
    if (prev >= -0.83 && a < -0.83) set = t;
    prev = a;
  }
  return { rise: rise!, set: set! };
}
export const clockMadrid = (d: Date) => new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' }).format(d);
