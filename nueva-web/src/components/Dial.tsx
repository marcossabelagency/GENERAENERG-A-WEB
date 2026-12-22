import { useEffect, useRef } from 'react';
import { useContent } from '../content';
import { day, fmtHour, sunPower } from '../lib/day';
import { onFrame } from '../lib/scroll';

/** El reloj de la web: un arco con el sol en su sitio, la hora y cuánta fuerza tiene. */
export function Dial() {
  const t = useContent(), pct = useRef(''); pct.current = t.ui.pct;
  const dot = useRef<SVGCircleElement>(null), arc = useRef<SVGPathElement>(null), time = useRef<HTMLElement>(null), pow = useRef<HTMLElement>(null);
  useEffect(() => {
    let last = '';
    return onFrame(() => {
      const s = fmtHour(day.hour);
      if (s === last) return; last = s;
      const h = ((day.hour % 24) + 24) % 24, p = Math.min(1, Math.max(0, (h - 6.6) / 13.9)), a = Math.PI * (1 - p);
      dot.current!.setAttribute('cx', String(26 + Math.cos(a) * 21)); dot.current!.setAttribute('cy', String(25 - Math.sin(a) * 21));
      arc.current!.style.strokeDashoffset = String(66 * (1 - p));
      time.current!.textContent = s; pow.current!.textContent = `${Math.round(sunPower(h) * 100)}${pct.current}`;
    });
  }, []);
  return (
    <div className="dial" aria-hidden="true" title={t.ui.clock}>
      <svg viewBox="0 0 52 31" width="52" height="31"><path d="M5 25a21 21 0 0 1 42 0" className="dial-bg" /><path ref={arc} d="M5 25a21 21 0 0 1 42 0" className="dial-arc" strokeDasharray="66" strokeDashoffset="66" /><path d="M0 28.500h52" className="dial-bg" /><circle ref={dot} r="4" cx="5" cy="25" /></svg>
      <span><b ref={time}>06:42</b><small>{t.ui.sun} <em ref={pow}>0{t.ui.pct}</em></small></span>
    </div>
  );
}
