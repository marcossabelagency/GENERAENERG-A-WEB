import { useEffect, useRef, useState } from 'react';
import { useContent } from '../content';
import { LETRAS, LOGO_BOX, RAYO } from '../content/logo';
import { useHours } from '../lib/day';
import { clockMadrid, solar, sunTimes } from '../lib/sun';
import { SITE, waLink } from '../lib/site';
import { useProgress, view } from '../lib/scroll';
import { useLoc } from '../lib/router';
import { Btn, Link, Phone, Rise, Words } from './ui';

/** Dónde está el sol de verdad, ahora mismo, en Dénia. */
function RealSun() {
  const t = useContent().footer;
  const [d, setD] = useState<Date | null>(null);
  useEffect(() => { setD(new Date()); const i = setInterval(() => setD(new Date()), 30000); return () => clearInterval(i); }, []);
  if (!d) return <div className="now" />;
  const { rise, set } = sunTimes(d), alt = solar(d).alt;
  const p = (d.getTime() - rise.getTime()) / (set.getTime() - rise.getTime()), up = p > 0 && p < 1;
  const a = Math.PI * (1 - Math.min(1, Math.max(0, p)));
  const next = sunTimes(new Date(d.getTime() + 86400000)).rise;
  return (
    <div className="now">
      <svg viewBox="0 0 320 120" aria-hidden="true">
        <defs><linearGradient id="nowg" x1="0" x2="1"><stop offset="0" stopColor="#0c674e" /><stop offset=".5" stopColor="#b6cc00" /><stop offset="1" stopColor="#0c674e" /></linearGradient></defs>
        <path d="M20 100a140 88 0 0 1 280 0" fill="none" stroke="url(#nowg)" strokeWidth="1.5" strokeDasharray="2 5" strokeLinecap="round" />
        <path d="M0 100h320" stroke="currentColor" strokeOpacity=".25" />
        {up && <><circle cx={160 + Math.cos(a) * 140} cy={100 - Math.sin(a) * 88} r="18" fill="#b6cc00" opacity=".22" /><circle cx={160 + Math.cos(a) * 140} cy={100 - Math.sin(a) * 88} r="7" fill="#dbe85a" /></>}
      </svg>
      <div className="now-t"><span>{t.rise} {clockMadrid(rise)}</span><span>{t.set} {clockMadrid(set)}</span></div>
      <p><b>{t.now}, {clockMadrid(d)}.</b> {up ? t.up(String(Math.round(alt)), clockMadrid(set)) : p >= 1 ? t.down(clockMadrid(next)) : t.before(clockMadrid(rise))}</p>
    </div>
  );
}

export function Footer() {
  const t = useContent();
  const { id } = useLoc();
  const ref = useRef<HTMLElement>(null), word = useRef<SVGSVGElement>(null);
  const plain = id === '/contacto' || id === '/aviso-legal' || id === '/privacidad' || id === '/cookies' || id === '/404';
  useHours(ref, plain ? 20.2 : 18.9, 22.6);
  // el nombre se enciende al llegar abajo y queda completo justo al final de la página
  useProgress(ref, (p) => { const h = ref.current!.offsetHeight, q = (p * (h + view.h)) / h, from = 1 - (130 + Math.min(view.w, 1640) * 0.32) / h; word.current?.style.setProperty('--p', Math.min(1, Math.max(0, (q - from) / (0.985 - from))).toFixed(3)); }, 'pass');
  return (
    <footer ref={ref} className={`foot ${plain ? 'foot-plain' : ''}`}>
      {!plain && (
        <div className="wrap foot-cta">
          <Words text={t.cta.title} className="d1" />
          <Rise className="foot-cta-b" d={250}><p>{t.cta.text}</p><div className="row"><Btn to="/contacto">{t.hero.cta}</Btn><Btn kind="line" href={`tel:${SITE.tel}`}>{t.cta.call}</Btn></div></Rise>
        </div>
      )}
      <div className="wrap foot-grid">
        <RealSun />
        <nav aria-label={t.ui.menu}>{Object.entries(t.ui.nav).map(([to, l]) => <Link key={to} to={to}>{l}</Link>)}</nav>
        <div className="foot-c"><Phone /><a href={`mailto:${SITE.mail}`}>{SITE.mail}</a><a href={waLink(t.ui.waText)} target="_blank" rel="noopener noreferrer">WhatsApp</a></div>
      </div>
      <svg ref={word} className="wordmark" viewBox={LOGO_BOX} role="img" aria-label="Genera">
        <defs><linearGradient id="ray" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#b6cc00" /><stop offset=".55" stopColor="#5bb040" /><stop offset="1" stopColor="#187449" /></linearGradient></defs>
        {Object.entries(LETRAS).map(([k, d], i) => <path key={k} d={d} fillRule="evenodd" className="wm-l" style={{ '--i': i } as React.CSSProperties} />)}
        <path d={RAYO} fill="url(#ray)" className="wm-r" />
      </svg>
      <div className="wrap foot-legal">
        <span suppressHydrationWarning>© {new Date().getFullYear()} Genera Energía · {t.footer.line}</span>
        <span className="foot-links">{Object.entries(t.footer.legal).map(([to, l]) => <Link key={to} to={to}>{l}</Link>)}</span>
        {/* Firma de Web y Punto (cláusula del contrato). TODO: convertir en enlace cuando la agencia tenga dominio */}
        <div className="wyp-firma"><span className="wyp-firma__in"><span className="wyp-firma__bola" aria-hidden="true" /><span className="wyp-firma__reposo">{t.footer.firma[0]}</span><span className="wyp-firma__abierto">{t.footer.firma[1]} <em>{t.footer.firma[2]}</em> {t.footer.firma[3]}</span></span></div>
      </div>
    </footer>
  );
}
