import { useRef } from 'react';
import { useContent } from '../content';
import { useHours } from '../lib/day';
import { ease, pointer, range, smooth, useProgress, view } from '../lib/scroll';
import { Arrow, Foto, Link, Words } from './ui';

/** Un campo solar hecho de fotos: visto desde el suelo al llegar, desde el aire al irte. */
const COLS = [['montgo', 'terraza-piscina', 'teja-palmeral', 'pergola-mar'], ['villa-arcos', 'casa-blanca', 'palmera-denia', 'reflejo'], ['piscina', 'puerto-denia', 'terraza-blanca', 'teja-negra'], ['pino-mar', 'huerto', 'palmera-mar', 'nave'], ['valle', 'teja-chimenea', 'teja-mar', 'adosados']];
export function Gallery() {
  const c = useContent(), t = c.gallery;
  const ref = useRef<HTMLElement>(null), plane = useRef<HTMLDivElement>(null), head = useRef<HTMLDivElement>(null);
  useHours(ref, 39.4, 42.9);
  useProgress(ref, (p) => {
    const k = ease(range(p, 0, 0.62)), q = 1 - k, tall = view.w < 760;
    plane.current!.style.transform = `translate3d(0,${(q * (tall ? (view.h < 720 ? 47 : 34) : 45) - range(p, 0.45, 1) * 8).toFixed(2)}vh,${(-q * 380).toFixed(0)}px) rotateX(${(q * 63).toFixed(2)}deg) rotateZ(${(q * -9 + pointer.sx * 0.5).toFixed(2)}deg)`;
    [...plane.current!.children].forEach((e, i) => { (e as HTMLElement).style.transform = `translate3d(0,${((i % 2 ? -1 : 1) * range(p, 0.3, 1) * 9 - (i % 2 ? 0 : 4)).toFixed(2)}vh,0)`; });
    plane.current!.style.setProperty('--s', (p * 1.9 - 0.3).toFixed(3));
    head.current!.style.opacity = String(1 - smooth(p, 0.05, 0.16)); head.current!.style.transform = `translate3d(0,${(-smooth(p, 0.04, 0.3) * 26).toFixed(2)}vh,0)`; head.current!.style.visibility = p > 0.17 ? 'hidden' : 'visible';
  });
  return (
    <section ref={ref} className="gal">
      <div className="gal-pin">
        <div className="gal-st"><div ref={plane} className="gal-pl">{COLS.map((col, i) => <div key={i}>{col.map((id) => <Link key={id} to="/trabajos" className="gp" tabIndex={-1} aria-hidden="true"><Foto id={id} alt={c.projects.items[id]} sizes="(max-width: 760px) 44vw, 22vw" /></Link>)}</div>)}</div></div>
        <div ref={head} className="wrap gal-h"><Words text={t.title} className="d1" /><p className="lead">{t.lead}</p></div>
      </div>
      <div className="wrap gal-l"><Link className="tlink" to="/trabajos">{t.link}<Arrow /></Link></div>
    </section>
  );
}
