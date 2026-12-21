import { useEffect, useRef } from 'react';
import { useContent } from '../content';
import { HeroPhoto } from '../gl/HeroPhoto';
import { useHours } from '../lib/day';
import { clamp, ease, mix, onFrame, range, smooth, useProgress } from '../lib/scroll';
import { Btn } from './ui';

export function Hero() {
  const t = useContent().hero;
  const ref = useRef<HTMLElement>(null), head = useRef<HTMLDivElement>(null), h1 = useRef<HTMLHeadingElement>(null), beat = useRef<HTMLDivElement>(null), hint = useRef<HTMLDivElement>(null);
  const prog = useRef(0), born = useRef(0);
  useHours(ref, 6.72, 11.6);
  useProgress(ref, (p) => {
    prog.current = p;
    const out = smooth(p, 0.1, 0.3);
    head.current!.style.transform = `translate3d(0,${-out * 16}vh,0)`;
    head.current!.style.opacity = String(1 - out);
    head.current!.style.visibility = out > 0.99 ? 'hidden' : 'visible';
    hint.current!.style.opacity = String(1 - range(p, 0.01, 0.08));
    // segundo tiempo: la frase se escribe con luz, palabra a palabra
    beat.current!.style.setProperty('--p', String(range(p, 0.36, 0.74)));
    beat.current!.style.visibility = p > 0.33 ? 'visible' : 'hidden';
    beat.current!.style.transform = `translate3d(0,${mix(6, 0, ease(range(p, 0.34, 0.6)))}vh,0)`;
  });
  // el titular gana peso y anchura con la primera luz
  useEffect(() => {
    const el = h1.current!;
    return onFrame((_, dt) => {
      if (born.current >= 1) return;
      born.current = clamp(born.current + dt / 1.9);
      const k = ease(born.current);
      el.style.fontVariationSettings = `"wght" ${mix(250, 640, k).toFixed(0)}, "wdth" ${mix(92, 116, k).toFixed(1)}`;
    });
  }, []);
  const words = t.beat.split(' ');
  return (
    <section ref={ref} className="hero">
      <div className="hero-pin">
        <HeroPhoto progress={prog} alt={t.alt} />
        <div ref={head} className="wrap hero-head">
          <h1 ref={h1} className="hero-h1"><span>{t.h1[0]}</span> <span>{t.h1[1]}</span></h1>
          <div className="hero-sub"><p>{t.sub}</p><div className="row"><Btn kind="sun" to="/contacto">{t.cta}</Btn><Btn kind="line" to="/" hash="#calculadora">{t.cta2}</Btn></div></div>
        </div>
        <div ref={beat} className="wrap hero-beat">
          <p className="lit">{words.map((w, i) => <span key={i} style={{ '--i': i / words.length } as React.CSSProperties}>{w} </span>)}</p>
          <p className="lit lit-2"><span style={{ '--i': 1.0 } as React.CSSProperties}>{t.beat2}</span></p>
        </div>
        <div ref={hint} className="hint"><span>{t.hint}</span><i /></div>
      </div>
    </section>
  );
}
