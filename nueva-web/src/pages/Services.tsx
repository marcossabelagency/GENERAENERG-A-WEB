import { useRef, useState, type CSSProperties } from 'react';
import { useContent } from '../content';
import { useHours } from '../lib/day';
import { ease, mix, pointer, range, smooth, useProgress, vertical, view } from '../lib/scroll';
import { pide } from '../lib/pedido';
import { Arrow, Btn, Foto, Link, Rise, Words } from '../components/ui';

/** Portada de servicios: una placa que se abre en sus cinco capas al bajar. */
function Exploded() {
  const t = useContent().services;
  const ref = useRef<HTMLElement>(null), head = useRef<HTMLDivElement>(null), pan = useRef<HTMLDivElement>(null), list = useRef<HTMLOListElement>(null), sub = useRef<HTMLParagraphElement>(null);
  useHours(ref, 0, 0, [[0, 9.6], [0.3, 10.4], [1, 13]]);
  useProgress(ref, (p) => {
    const open = ease(range(p, 0.12, 0.34)) * (1 - ease(range(p, 0.9, 1))), tall = vertical(), f = range(p, 0.3, 0.9) * 5, out = smooth(p, 0.07, 0.2);
    head.current!.style.opacity = String(1 - out); head.current!.style.transform = `translate3d(0,${-out * 14}vh,0)`; head.current!.style.visibility = out > 0.99 ? 'hidden' : 'visible';
    sub.current!.style.opacity = String(smooth(p, 0.22, 0.3) * (1 - smooth(p, 0.95, 1)));
    const el = pan.current!;
    // en vertical la placa empieza justo debajo del texto, mida lo que mida (idioma, teléfono pequeño…)
    const alto = el.offsetHeight, baja = tall ? Math.max(0.27 * alto, head.current!.offsetHeight + alto * 0.44 - view.h * 0.44) : 0;
    el.style.transform = `translate3d(${tall ? 0 : mix(5, 0, open)}%,${tall ? mix(baja, (view.h < 700 ? -0.07 : 0.04) * alto, open).toFixed(1) : 0}px,0) rotateX(${mix(50, 62, open) + pointer.sy * 4}deg) rotateZ(${mix(-26, -42, smooth(p, 0.1, 0.9)) + pointer.sx * 7}deg)`;
    [...el.children].forEach((e, i) => {
      const on = open > 0.6 ? smooth(1 - Math.abs(f - 0.5 - i), 0.35, 0.65) : 1, s = (e as HTMLElement).style;
      s.transform = `translateZ(calc(${((2 - i) * open * 13).toFixed(2)}vmin + ${(2 - i) * 2}px)) translate(${((on - 1) * 0).toFixed(1)}%)`; s.setProperty('--on', mix(1, on, smooth(open, 0.6, 1)).toFixed(3));
    });
    [...list.current!.children].forEach((e, i) => { const on = smooth(f, i + 0.02, i + 0.2) * (i === 4 ? 1 - smooth(p, 0.9, 0.96) : 1 - smooth(f, i + 0.84, i + 0.99)) * smooth(p, 0.28, 0.33), s = (e as HTMLElement).style; s.opacity = String(on); s.visibility = on < 0.01 ? 'hidden' : 'visible'; s.transform = `translate3d(0,${(1 - on) * (f < i + 0.5 ? 30 : -30)}px,0)`; s.setProperty('--w', String(on)); });
  });
  return (
    <section ref={ref} className="exp">
      <div className="exp-pin">
        <div className="exp-3d" aria-hidden="true"><div ref={pan} className="pv">
          <div className="pv-l pv-glass"><b /></div><div className="pv-l pv-eva"><b /></div><div className="pv-l pv-cells"><b>{Array.from({ length: 60 }, (_, i) => <i key={i} style={{ '--i': (i % 6) + Math.floor(i / 6) } as CSSProperties} />)}</b></div><div className="pv-l pv-back"><b /></div><div className="pv-l pv-frame"><b /></div>
        </div></div>
        <div className="wrap exp-in">
          <div ref={head} className="exp-h"><Words as="h1" text={t.h1} className="d1" /><p className="lead">{t.lead}</p></div>
          <p ref={sub} className="exp-s">{t.exploded.title}</p>
          <ol ref={list} className="exp-l">{t.exploded.parts.map((q) => <li key={q.n}><h2 className="d2">{q.n}</h2><p>{q.d}</p></li>)}</ol>
        </div>
      </div>
    </section>
  );
}

/** Los tres servicios, unidos por el mismo cable: la energía baja contigo de las placas a la batería y de ahí al coche. */
function Items() {
  const c = useContent(), t = c.services;
  const ref = useRef<HTMLDivElement>(null), cab = useRef<SVGSVGElement>(null);
  useHours(ref, 13, 16.8);
  useProgress(ref, (p) => {
    const k = range(p, 0.12, 0.8); cab.current!.style.clipPath = `inset(0 -40px ${((1 - k) * 100).toFixed(2)}% -40px)`;
    ref.current!.querySelectorAll<HTMLElement>('.srv-f img').forEach((e, i) => { const q = p * 3.4 - i - 0.2; e.style.transform = `translate3d(0,${(Math.max(-0.5, Math.min(1.5, q)) * -9 + 4).toFixed(2)}%,0) scale(1.14)`; });
  }, 'pass');
  const D = 'M60 0C60 5 30 3 30 10L30 27C30 37 74 30 74 40L74 60C74 70 30 63 30 73L30 84';
  return (
    <div ref={ref} className="srv">
      <svg className="cable" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={D} className="bg-c" /></svg>
      <svg ref={cab} className="cable" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={D} className="g-c" /><path d={D} className="m-c" /></svg>
      {t.items.map((s, i) => (
        <section key={s.id} id={s.id} className={`wrap srv-i ${i % 2 ? 'is-r' : ''}`}>
          <div className="srv-f"><Foto id={s.img} alt={s.alt} sizes="(max-width: 639px) 80vw, (max-aspect-ratio: 9/10) 100vw, 56vw" /></div>
          <div className="srv-t"><Words text={s.title} className="d2" /><Rise><p className="srv-h">{s.head}</p><p>{s.text}</p><ul>{s.list.map((l) => <li key={l}>{l}</li>)}</ul><Link className="tlink" to="/contacto">{c.ui.cta}<Arrow /></Link></Rise></div>
        </section>
      ))}
    </div>
  );
}

/** Las tres piezas juntas y para quién: cada enlace deja la frase de Contacto ya empezada. */
function Who() {
  const t = useContent().services;
  const ref = useRef<HTMLElement>(null);
  useHours(ref, 16.8, 17.4);
  return (
    <section ref={ref} className="wrap who">
      <div className="who-a"><Words text={t.all.title} className="d2" /><Rise><p className="lead">{t.all.text}</p><Btn to="/contacto" onClick={() => pide({ opt: [true, true, true] })}>{t.all.cta}</Btn></Rise></div>
      <Words text={t.who.title} className="d2 who-h" />
      <ul className="who-l">{t.who.items.map(([h, d, a], i) => <li key={h}><Rise d={i * 90}><h3 className="d3">{h}</h3><p>{d}</p><Link className="tlink" to="/contacto" onClick={() => pide({ type: i })}>{a}<Arrow /></Link></Rise></li>)}</ul>
    </section>
  );
}

/** El papeleo: seis hojas que salen volando una a una. */
function Paper() {
  const t = useContent().services.paper;
  const ref = useRef<HTMLElement>(null), pile = useRef<HTMLOListElement>(null), end = useRef<HTMLDivElement>(null);
  useHours(ref, 17.4, 18.2);
  useProgress(ref, (p) => {
    const n = t.steps.length, f = range(p, 0.06, 0.96) * n;
    [...pile.current!.children].forEach((e, i) => {
      const k = i < n - 1 ? range(f, i + 0.45, i + 1.15) : 0, q = k * k * (3 - 2 * k), depth = Math.max(0, i - Math.max(0, f - 0.6)), s = (e as HTMLElement).style, side = i % 2 ? 0.9 : 1.1;
      s.transform = `translate3d(${(q * side * 58).toFixed(2)}vw,${(depth * 13 - q * (vertical() ? -30 : i % 2 ? 260 : 90)).toFixed(2)}px,${(-depth * 46 + q * 320).toFixed(1)}px) rotate(${(((i * 37) % 7) - 3) * 0.7 * Math.min(1, depth) + q * side * 38}deg) rotateY(${q * side * -58}deg) rotateX(${q * 26}deg)`;
      s.opacity = String(1 - smooth(k, 0.72, 1)); s.visibility = k >= 1 ? 'hidden' : 'visible'; s.setProperty('--st', smooth(f, i + 0.12, i + 0.34).toFixed(3)); s.setProperty('--sh', String(Math.min(1, depth)));
    });
    end.current!.style.transform = `translate3d(0,${(p - 0.5) * -26}px,0)`;
  });
  return (
    <section ref={ref} className="pap"><div className="pap-pin wrap">
      <div ref={end} className="pap-t"><Words text={t.title} className="d1" /><Rise><p className="lead">{t.text}</p></Rise></div>
      <ol ref={pile} className="pile">{t.steps.map(([h, d], i) => <li key={h} style={{ zIndex: 10 - i }}><span className="pg">{i + 1}/{t.steps.length}</span><h3>{h}</h3><p>{d}</p><i className="ln" aria-hidden="true" /><svg className="stamp" viewBox="0 0 120 120" aria-hidden="true"><path d="M60 8c26 0 46 14 52 30 4 26-10 62-52 74C18 100 4 64 8 38 14 22 34 8 60 8Z" fill="none" stroke="currentColor" strokeWidth="6" /><path d="M36 60l17 17 33-36" fill="none" stroke="currentColor" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" /></svg></li>)}</ol>
    </div></section>
  );
}

function Faq() {
  const t = useContent().services;
  const [open, set] = useState(0);
  const ref = useRef<HTMLElement>(null);
  useHours(ref, 18.2, 18.9);
  return (
    <section ref={ref} className="wrap faq"><Words text={t.faqTitle} className="d2" />
      <div>{t.faq.map(([q, a], i) => <div key={q} className={`fq ${open === i ? 'is-on' : ''}`}><h3><button type="button" aria-expanded={open === i} aria-controls={`fq-${i}`} onClick={() => set(open === i ? -1 : i)}>{q}<i aria-hidden="true" /></button></h3><div id={`fq-${i}`} className="fq-a" inert={open !== i}><p>{a}</p></div></div>)}</div>
    </section>
  );
}
export default function Services() { return <><Exploded /><Items /><Who /><Paper /><Faq /></>; }
