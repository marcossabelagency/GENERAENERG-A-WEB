import { useRef } from 'react';
import { useContent } from '../content';
import { useHours } from '../lib/day';
import { range, smooth, useProgress, vertical } from '../lib/scroll';
import { Foto, Words } from './ui';

/** Una obra real: cuatro fotos del mismo tejado y una línea de sol que va dejando la siguiente fase a su paso. */
const SLOPE = 16; // inclinación de la línea, en % del ancho
export function Works() {
  const t = useContent().works;
  const ref = useRef<HTMLElement>(null), box = useRef<HTMLDivElement>(null), steps = useRef<HTMLOListElement>(null), beam = useRef<SVGSVGElement>(null);
  useHours(ref, 34.6, 39.4);
  useProgress(ref, (p) => {
    const f = p * 4 - 0.35; // fase continua: 0 → 3
    const imgs = box.current!.querySelectorAll<HTMLElement>('.ob'); let line = -1;
    imgs.forEach((e, i) => {
      if (i) { const k = smooth(f, i - 0.42, i + 0.42), x = k * (100 + SLOPE); if (k > 0 && k < 1) line = x; e.style.clipPath = k >= 1 ? 'none' : `polygon(0 0,${x}% 0,${x - SLOPE}% 100%,0 100%)`; e.style.visibility = k > 0 ? 'visible' : 'hidden'; }
      (e.firstElementChild as HTMLElement).style.transform = `scale(${(1.13 - range(f, i - 0.5, i + 1) * 0.07).toFixed(4)})`;
    });
    beam.current!.style.opacity = line < 0 ? '0' : String(Math.min(1, line / 8, (100 + SLOPE - line) / 8));
    if (line >= 0) beam.current!.querySelectorAll('line').forEach((l) => { l.setAttribute('x1', String(line)); l.setAttribute('x2', String(line - SLOPE)); });
    const uno = vertical(); // en el teléfono los pasos comparten sitio: uno se va del todo antes de que entre el otro
    [...steps.current!.children].forEach((e, i) => { const on = uno ? smooth(f, i - 0.5, i - 0.28) * (i === 3 ? 1 : 1 - smooth(f, i + 0.28, i + 0.5)) : smooth(f, i - 0.62, i - 0.3) * (i === 3 ? 1 : 1 - smooth(f, i + 0.32, i + 0.6)), s = (e as HTMLElement).style; s.setProperty('--on', on.toFixed(3)); s.setProperty('--f', range(f, i - 0.4, i + 0.6).toFixed(3)); });
  });
  return (
    <section ref={ref} className="ob-s">
      <div className="wrap ob-h"><Words text={t.title} className="d1" /></div>
      <div className="ob-run"><div className="ob-pin">
        <div ref={box} className="ob-box">
          {[1, 2, 3, 4].map((n, i) => <div key={n} className="ob"><Foto id={`obra-${n}`} alt={t.alt[i]} sizes="(max-width: 900px) 100vw, 74vw" /></div>)}
          <svg ref={beam} className="beam" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line y1="0" y2="100" className="b1" /><line y1="0" y2="100" className="b2" /></svg>
        </div>
        <div className="wrap ob-in"><ol ref={steps} className="ob-st">{t.steps.map((s) => <li key={s.title}><h3 className="d3">{s.title}</h3><div><p>{s.text}</p></div></li>)}</ol></div>
      </div></div>
    </section>
  );
}
