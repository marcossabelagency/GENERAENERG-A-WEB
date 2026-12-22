import { recurso } from '../lib/recurso';
import { useEffect, useRef, useState } from 'react';
import { useContent } from '../content';
import { navigate, useLoc } from '../lib/router';
import { pathFor, type Lang } from '../lib/urls';
import { lockScroll, onFrame, view } from '../lib/scroll';
import { Btn, Link, Phone } from './ui';

export function Logo() {
  return (
    <span className="logo" aria-hidden="true">
      <img className="logo-dark" src={recurso('/marca/genera-logo-horizontal.webp')} width="367" height="235" alt="" />
      <img className="logo-light" src={recurso('/marca/genera-logo-horizontal-negativo.webp')} width="367" height="235" alt="" />
    </span>
  );
}

function Lang() {
  const { id, lang } = useLoc();
  const t = useContent();
  return (
    <div className="lang" role="group" aria-label={t.ui.lang}>
      {(['es', 'en'] as Lang[]).map((l) => (
        <a key={l} href={pathFor(id === '/404' ? '/' : id, l)} hrefLang={l} lang={l} aria-current={l === lang ? 'true' : undefined} aria-label={l === 'es' ? 'Español' : 'English'}
          onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); navigate(id === '/404' ? '/' : id, l); }}>{l.toUpperCase()}</a>
      ))}
    </div>
  );
}

export function Header() {
  const t = useContent();
  const { id } = useLoc();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    let hidden = false, glass = false, acc = 0;
    return onFrame(() => {
      const d = view.v; acc = Math.sign(d) === Math.sign(acc) ? acc + d : d;
      const h = view.y > 200 && acc > 30 ? true : acc < -30 || view.y < 200 ? false : hidden;
      const g = view.y > 60;
      if (h !== hidden) ref.current?.classList.toggle('is-hidden', (hidden = h));
      if (g !== glass) ref.current?.classList.toggle('is-glass', (glass = g));
    });
  }, []);
  useEffect(() => { setOpen(false); }, [id]);
  useEffect(() => {
    lockScroll(open);
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [open]);
  const links = Object.entries(t.ui.nav);
  return (
    <header ref={ref} className={`top ${open ? 'is-open' : ''}`}>
      <Link to="/" className="top-logo" aria-label={t.ui.home}><Logo /></Link>
      <nav className="top-nav" aria-label={t.ui.menu}>
        {links.map(([to, label]) => <Link key={to} to={to} aria-current={id === to ? 'page' : undefined}>{label}</Link>)}
      </nav>
      <div className="top-side">
        <Lang />
        <span className="top-cta"><Btn to="/contacto">{t.ui.cta}</Btn></span>
        <button className="burger" aria-expanded={open} aria-controls="menu" aria-label={open ? t.ui.close : t.ui.menu} onClick={() => setOpen(!open)}><i /><i /></button>
      </div>
      <div className="sheet" id="menu" inert={!open}>
        <nav aria-label={t.ui.menu}>{links.map(([to, label], i) => <Link key={to} to={to} style={{ transitionDelay: `${open ? 80 + i * 45 : 0}ms` }}>{label}</Link>)}</nav>
        <div className="sheet-foot"><Btn to="/contacto">{t.ui.cta}</Btn><Phone /></div>
      </div>
    </header>
  );
}
