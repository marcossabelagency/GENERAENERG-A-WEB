import { useEffect, useRef } from 'react';
import { useContent } from '../content';
import { day, useHours } from '../lib/day';
import { clamp, onFrame, pointer, range, smooth, useProgress, vertical, view } from '../lib/scroll';
import type { createHouseScene, Labels } from '../gl/houseScene';

const STEPS = [[0.13, 0.29], [0.37, 0.52], [0.59, 0.73], [0.82, 0.955]];

/** El corazón de la portada: una casa 3D que pasa el día (13:00 → 23:00) mientras bajas. */
export function System() {
  const c = useContent();
  const t = c.system;
  const ref = useRef<HTMLElement>(null), cv = useRef<HTMLCanvasElement>(null), lab = useRef<HTMLDivElement>(null), steps = useRef<HTMLOListElement>(null), met = useRef<HTMLDivElement>(null), again = useRef<HTMLParagraphElement>(null);
  const st = useRef({ p: 0, vis: false }), pct = useRef(''); pct.current = c.ui.pct;
  useHours(ref, 0, 0, [[0, 11.8], [0.12, 13], [0.27, 13.3], [0.37, 16.4], [0.5, 16.8], [0.59, 18.6], [0.71, 19.1], [0.83, 22.2], [0.95, 22.8], [1, 23.4]]);
  useProgress(ref, (p, vis) => {
    st.current.p = p; st.current.vis = vis;
    [...steps.current!.children].forEach((el, i) => {
      const [a, b] = STEPS[i], on = smooth(p, a - 0.045, a) * (1 - smooth(p, b, b + 0.04)), e = el as HTMLElement;
      e.style.opacity = String(on); e.style.transform = `translate3d(0,${(1 - on) * (p < a ? 46 : -46)}px,0)`; e.style.visibility = on < 0.01 ? 'hidden' : 'visible';
      e.style.setProperty('--w', String(on));
    });
    const m = met.current!.children as unknown as HTMLElement[];
    const vals = [smooth(p, 0.12, 0.18) * (1 - smooth(p, 0.62, 0.78)), range(p, 0.35, 0.54), clamp(0.1 + smooth(p, 0.56, 0.71) * 0.9 - smooth(p, 0.8, 1) * 0.42)];
    vals.forEach((v, i) => { m[i].style.setProperty('--v', v.toFixed(3)); (m[i].querySelector('b') as HTMLElement).textContent = `${Math.round(v * 100)}${pct.current}`; });
    met.current!.style.opacity = String(smooth(p, 0.09, 0.14) * (1 - smooth(p, 0.925, 0.955)));
    cv.current!.style.setProperty('--veil', String(smooth(p, 0.05, 0.13) * (1 - smooth(p, 0.955, 0.99))));
    cv.current!.style.setProperty('--fin', smooth(p, 0.93, 1).toFixed(3)); // la escena se funde por abajo antes de soltarse: sin corte
    again.current!.style.opacity = String(smooth(p, 0.965, 0.995));
  });
  useEffect(() => {
    let scene: Awaited<ReturnType<typeof createHouseScene>> | null = null, dead = false, asked = false, born = 0;
    const el = cv.current!;
    const start = async () => {
      asked = true;
      const { createHouseScene } = await import('../gl/houseScene');
      if (dead) return;
      const s = await createHouseScene(el, view.w < 760 || (navigator.hardwareConcurrency || 8) <= 4);
      if (dead) { s.destroy(); return; }
      await s.compile(); if (dead) { s.destroy(); return; }
      s.frame({ p: 0, hour: 12, t: 0, w: el.clientWidth, h: el.clientHeight, px: 0, py: 0, tall: false });
      scene = s; el.style.opacity = '1';
    };
    // se prepara antes de llegar: en cuanto alguien empieza a bajar o, si se queda mirando, a los 4 segundos
    const idle = setTimeout(() => { if (!asked) start().catch(() => { /* sin 3D: quedan los textos */ }); }, 4000);
    const off = onFrame((time, dt) => {
      if (!asked && view.y > 24) start().catch(() => {});
      if (!scene || !st.current.vis) return;
      born = Math.min(1, born + dt);
      const L: Labels = scene.frame({ p: st.current.p, hour: ((day.hour % 24) + 24) % 24, t: time, w: el.clientWidth, h: el.clientHeight, px: pointer.sx, py: pointer.sy, tall: el.clientWidth / el.clientHeight < 0.9 });
      [...lab.current!.children].forEach((n) => { const e = n as HTMLElement, q = L[e.dataset.k as keyof Labels]; e.style.opacity = String(vertical() && q.y < 245 ? 0 : q.on); e.style.transform = `translate3d(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px,0)`; });
    });
    return () => { dead = true; clearTimeout(idle); off(); scene?.destroy(); };
  }, []);
  return (
    <section ref={ref} className="sys" aria-label={t.label}>
      <div className="sys-pin">
        <canvas ref={cv} className="sys-cv" aria-hidden="true" />
        <div ref={lab} className="sys-lab" aria-hidden="true">{(Object.keys(t.labels) as (keyof typeof t.labels)[]).map((k) => <span key={k} data-k={k}><i /><b>{t.labels[k]}</b></span>)}</div>
        <div className="wrap sys-in">
          <ol ref={steps} className="sys-steps">{t.steps.map((s) => <li key={s.t}><span className="sys-t">{s.t}</span><h2 className="d2">{s.title}</h2><p>{s.text}</p></li>)}</ol>
        </div>
        <div ref={met} className="sys-met" aria-hidden="true">{Object.values(t.meters).map((m) => <div key={m}><span>{m}</span><b>0{c.ui.pct}</b><i /></div>)}</div>
        <p ref={again} className="d1 sys-again">{t.again}</p>
      </div>
    </section>
  );
}
