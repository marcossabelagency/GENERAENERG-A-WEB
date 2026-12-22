import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useContent } from '../content';
import { calcula, type Casa } from '../lib/calculo';
import { day, fmtHour, useHours } from '../lib/day';
import { onFrame, range, smooth, useProgress } from '../lib/scroll';
import { useLoc } from '../lib/router';
import { waLink } from '../lib/site';
import { Btn, Rise } from './ui';

/** El amanecer entre la noche de la casa y el día siguiente: solo cielo y una pregunta. */
export function Dawn() {
  const t = useContent().calc;
  const ref = useRef<HTMLElement>(null), h = useRef<HTMLHeadingElement>(null);
  useHours(ref, 0, 0, [[0, 26.5], [0.3, 30.4], [0.6, 31.1], [0.72, 32.2], [1, 32.6]]);
  useProgress(ref, (p) => {
    const k = smooth(p, 0.12, 0.5), out = smooth(p, 0.86, 1);
    h.current!.style.fontVariationSettings = `"wght" ${(240 + k * 390).toFixed(0)}, "wdth" ${(84 + k * 31).toFixed(1)}`;
    h.current!.style.opacity = String(smooth(p, 0.05, 0.26));
    h.current!.style.transform = `translate3d(0,${((1 - k) * 12 - out * 8).toFixed(2)}vh,0)`;
  });
  return <section ref={ref} className="dawn"><div className="dawn-pin wrap"><h2 ref={h} className="d1" id="calculadora" data-offset="0" aria-label={t.title}>{t.title.split(' ').map((w, i) => <Fragment key={i}><span className="dw" data-w={w} aria-hidden="true"><span>{w}</span></span>{' '}</Fragment>)}</h2></div></section>;
}

const W = 1200, H = 360, PT = 26, PB = 34;
const X = (i: number, n: number) => (i / (n - 1)) * W;
const line = (v: number[], y: (k: number) => number) => v.map((k, i) => `${i ? 'L' : 'M'}${X(i, v.length).toFixed(1)} ${y(k).toFixed(1)}`).join('');
const area = (top: number[], bottom: number[] | null, y: (k: number) => number) => `${line(top, y)}${bottom ? bottom.map((_, i) => { const j = bottom.length - 1 - i; return `L${X(j, bottom.length).toFixed(1)} ${y(bottom[j]).toFixed(1)}`; }).join('') : `L${W} ${y(0)}L0 ${y(0)}`}Z`;

export function Calculator() {
  const c = useContent(), t = c.calc, { lang } = useLoc();
  const fmt = useRef((v: number) => String(v)); fmt.current = (v) => String(v).replace(/(\d)(\d{3})$/, `$1${lang === 'es' ? '.' : ','}$2`);
  const ref = useRef<HTMLElement>(null), svg = useRef<SVGSVGElement>(null), tip = useRef<HTMLDivElement>(null), cur = useRef<SVGGElement>(null), save = useRef<HTMLSpanElement>(null), kwh = useRef<HTMLSpanElement>(null), selfE = useRef<HTMLSpanElement>(null), pan = useRef<HTMLSpanElement>(null);
  const [casa, set] = useState<Casa>({ bill: 120, night: true, battery: true, car: false });
  const r = useMemo(() => calcula(casa), [casa]);
  const goal = useRef(r); goal.current = r;
  useHours(ref, 32.6, 34.6);
  // la gráfica y las cifras no saltan: van hasta su nuevo valor
  useEffect(() => {
    const n = r.hours.length, sun = new Array(n).fill(0), use = new Array(n).fill(0), bat = new Array(n).fill(0), net = new Array(n).fill(0), num = [0, 0, 0, 0]; let top = 4, seen = false, still = 0;
    const io = new IntersectionObserver((e) => { seen = seen || e[0].isIntersecting; }, { rootMargin: '0px 0px -20% 0px' }); io.observe(svg.current!);
    const q = (s: string) => svg.current!.querySelector(s)!;
    const pSun = q('.c-sun'), pSunL = q('.c-sun-l'), pUse = q('.c-use'), pBat = q('.c-bat'), pNet = q('.c-net'), grid = [...svg.current!.querySelectorAll<SVGGElement>('.c-grid')];
    let last = goal.current;
    const off = onFrame((_, dt) => {
      if (!seen) return;
      const g = goal.current; if (g !== last) { last = g; still = 0; } if (still > 1.6) return; still += dt;
      const k = 1 - Math.exp(-dt * 6), end = still > 1.5 ? 1 : k;
      let m = 0; for (const o of g.hours) m = Math.max(m, o.sun, o.use);
      top += (m * 1.08 - top) * end;
      for (let i = 0; i < n; i++) { const o = g.hours[i]; sun[i] += (o.sun - sun[i]) * end; use[i] += (o.use - use[i]) * end; bat[i] += (o.bat - bat[i]) * end; net[i] += (o.net - net[i]) * end; }
      const y = (v: number) => H - PB - (v / top) * (H - PT - PB);
      pSun.setAttribute('d', area(sun, null, y)); pSunL.setAttribute('d', line(sun, y)); pUse.setAttribute('d', line(use, y));
      pBat.setAttribute('d', area(use, use.map((u, i) => u - bat[i]), y));
      pNet.setAttribute('d', area(use.map((u, i) => u - bat[i]), use.map((u, i) => u - bat[i] - net[i]), y)); // lo que falta cuando no hay sol y la batería se ha gastado
      const step = top > 9 ? 4 : top > 4.5 ? 2 : 1; grid.forEach((e, i) => { const v = (i + 1) * step; e.style.opacity = v < top ? '1' : '0'; e.setAttribute('transform', `translate(0 ${y(v).toFixed(1)})`); e.querySelector('text')!.textContent = `${v} kW`; });
      svg.current!.dataset.top = String(top);
      [g.saving, g.panels, g.year, g.self].forEach((v, i) => { num[i] += (v - num[i]) * end; });
      save.current!.textContent = String(Math.round(num[0])); pan.current!.textContent = String(Math.round(num[1])); kwh.current!.textContent = fmt.current(Math.round(num[2] / 100) * 100); selfE.current!.textContent = String(Math.round(num[3]));
    });
    return () => { io.disconnect(); off(); day.hold = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // al recorrer la gráfica, el cielo de toda la web se pone a esa hora
  const point = (clientX: number) => {
    const b = svg.current!.getBoundingClientRect(), x = Math.min(0.999, Math.max(0, (clientX - b.left) / b.width)), i = Math.round(x * (r.hours.length - 1)), o = r.hours[i];
    day.hold = 24 + x * 24;
    cur.current!.style.opacity = tip.current!.style.opacity = '1'; cur.current!.setAttribute('transform', `translate(${X(i, r.hours.length)} 0)`);
    const top = +(svg.current!.dataset.top || 4), y = (v: number) => H - PB - (v / top) * (H - PT - PB), d = cur.current!.querySelectorAll('circle'); d[0].setAttribute('cy', String(y(o.sun))); d[1].setAttribute('cy', String(y(o.use)));
    tip.current!.style.left = `${x * 100}%`; tip.current!.style.setProperty('--tx', x > 0.7 ? '-104%' : '4%');
    const f = (v: number) => `${v.toFixed(1).replace('.', lang === 'es' ? ',' : '.')} kW`;
    const b2 = tip.current!.querySelectorAll('b'); b2[0].textContent = fmtHour(o.h); b2[1].textContent = f(o.sun); b2[2].textContent = f(o.use); b2[3].textContent = f(o.bat); b2[4].textContent = f(o.net);
  };
  const leave = () => { day.hold = null; cur.current!.style.opacity = tip.current!.style.opacity = '0'; };
  const Sw = ({ k, label }: { k: 'battery' | 'car'; label: string }) => <button type="button" role="switch" aria-checked={casa[k]} className="sw" onClick={() => set((s) => ({ ...s, [k]: !s[k] }))}><i aria-hidden="true" /><span>{label}</span></button>;
  const pct = range(casa.bill, 40, 400);
  return (
    <section ref={ref} className="calc wrap" aria-label={t.title}>
      <div className="calc-top">
        <Rise className="calc-in">
          <p className="lead">{t.lead}</p>
          <label className="rng" style={{ '--v': pct } as CSSProperties}><span>{t.bill}<output>{lang === 'es' ? `${casa.bill} €` : `€${casa.bill}`}</output></span><input type="range" min={40} max={400} step={5} value={casa.bill} onChange={(e) => set((s) => ({ ...s, bill: +e.target.value }))} /></label>
          <fieldset className="seg"><legend>{t.when}</legend>{[false, true].map((n) => <label key={String(n)}><input type="radio" name="cuando" checked={casa.night === n} onChange={() => set((s) => ({ ...s, night: n }))} /><span>{n ? t.night : t.day}</span></label>)}</fieldset>
          <div className="sws"><Sw k="battery" label={t.battery} /><Sw k="car" label={t.car} /></div>
        </Rise>
        <Rise className="calc-out" d={120}>
          <div className="tray-b"><div className="tray" aria-hidden="true" style={{ '--n': Math.ceil(Math.sqrt(r.panels * 1.5)) } as CSSProperties}>{Array.from({ length: 60 }, (_, i) => i < r.panels && <i key={i} style={{ '--i': i % 12 } as CSSProperties} />)}</div></div>
          <div><p className="calc-l">{t.result}</p>
          <p className="calc-n">{lang === 'en' && '€'}<span ref={save}>{r.saving}</span>{lang === 'es' && <small> €</small>}</p>
          <p className="calc-l2">{t.months}</p></div>
          <ul className="calc-f"><li><b ref={pan}>{r.panels}</b> {t.panels}</li><li><b ref={kwh}>{fmt.current(r.year)}</b> {t.year}</li><li><b><span ref={selfE}>{r.self}</span>{c.ui.pct}</b> {t.self}</li></ul>
        </Rise>
      </div>
      <figure className="chart">
        <figcaption><b>{t.chart}</b><span className="lg"><i className="k-sun" />{t.legend.sun}</span><span className="lg"><i className="k-use" />{t.legend.use}</span><span className="lg" style={{ opacity: casa.battery ? 1 : 0.35 }}><i className="k-bat" />{t.legend.bat}</span><span className="lg"><i className="k-net" />{t.legend.net}</span></figcaption>
        <div className="chart-b" onPointerMove={(e) => point(e.clientX)} onPointerDown={(e) => point(e.clientX)} onPointerLeave={leave} onPointerCancel={leave}>
          <svg ref={svg} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`${t.chart}: ${t.legend.sun}, ${t.legend.use}, ${t.legend.bat}, ${t.legend.net}`}>
            <defs><linearGradient id="gSun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c9dc1c" stopOpacity=".85" /><stop offset="1" stopColor="#c9dc1c" stopOpacity=".08" /></linearGradient></defs>
            {[0, 1, 2, 3].map((i) => <g key={i} className="c-grid"><line x2={W} /><text>0</text></g>)}
            <path className="c-sun" fill="url(#gSun)" /><path className="c-net" /><path className="c-bat" /><path className="c-sun-l" /><path className="c-use" />
            <line className="c-base" x2={W} y1={H - PB} y2={H - PB} />
            <g ref={cur} className="c-cur"><line y1={PT - 10} y2={H - PB} /><circle r="5" className="d-sun" /><circle r="5" className="d-use" /></g>
          </svg>
          <div className="c-x" aria-hidden="true">{[0, 4, 8, 12, 16, 20, 24].map((h) => <span key={h} style={{ left: `${(h / 24) * 100}%` }}>{h === 24 ? '24:00' : fmtHour(h)}</span>)}</div>
          <div ref={tip} className="tip" aria-hidden="true"><b /><span><i className="k-sun" />{t.legend.sun}<b /></span><span><i className="k-use" />{t.legend.use}<b /></span><span><i className="k-bat" />{t.legend.bat}<b /></span><span><i className="k-net" />{t.legend.net}<b /></span></div>
        </div>
      </figure>
      <div className="calc-end">
        <Btn href={waLink(t.waText(casa.bill, r.panels, casa.battery, casa.car))}>{t.cta}</Btn>
        <div><p>{t.note}</p>
          <details><summary>{t.tableTitle}</summary><div className="tbl"><table><thead><tr><th>{t.hour}</th><th>{t.legend.sun} (kW)</th><th>{t.legend.use} (kW)</th><th>{t.legend.bat} (kW)</th><th>{t.legend.net} (kW)</th></tr></thead><tbody>{r.hours.filter((_, i) => i % 8 === 0).map((o) => <tr key={o.h}><th scope="row">{fmtHour(o.h)}</th><td>{o.sun.toFixed(1)}</td><td>{o.use.toFixed(1)}</td><td>{o.bat.toFixed(1)}</td><td>{o.net.toFixed(1)}</td></tr>)}</tbody></table></div></details></div>
      </div>
    </section>
  );
}
