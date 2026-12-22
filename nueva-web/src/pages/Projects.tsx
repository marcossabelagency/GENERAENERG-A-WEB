import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { useContent } from '../content';
import { useHours } from '../lib/day';
import { lockScroll } from '../lib/scroll';
import { waLink } from '../lib/site';
import { Btn, Foto, fotoRatio, Words } from '../components/ui';

type Kind = 'teja' | 'plana' | 'otros' | 'equipos';
/** Orden, grupo y tamaño de cada foto en el mosaico (2 = destacada). */
const ITEMS: [string, Kind, 1 | 2][] = [
  ['puerto-denia', 'teja', 2], ['ladera-sol', 'teja', 1], ['terraza-piscina', 'plana', 1], ['casa-blanca', 'teja', 1], ['bateria-garaje', 'equipos', 1], ['teja-pinos', 'teja', 1], ['pergola-mar', 'otros', 2], ['montgo', 'teja', 1], ['nave', 'otros', 1],
  ['piscina', 'teja', 1], ['ladera', 'teja', 1], ['terraza-blanca', 'plana', 1], ['palmera-denia', 'teja', 2], ['bateria-armario', 'equipos', 1], ['villa-arcos', 'teja', 1], ['huerto', 'otros', 1], ['teja-palmeral', 'teja', 1], ['teja-patio', 'teja', 1],
  ['reflejo', 'plana', 2], ['pino-mar', 'teja', 1], ['cuarto-tecnico', 'equipos', 1], ['teja-cielo', 'teja', 1], ['palmera-mar', 'plana', 1], ['valle', 'teja', 1], ['teja-negra', 'teja', 1], ['baterias-dobles', 'equipos', 1], ['adosados', 'otros', 1], ['teja-mar', 'teja', 1], ['inversor', 'equipos', 1], ['inversores-dobles', 'equipos', 1], ['teja-chimenea', 'teja', 1], ['baterias-pared', 'equipos', 1],
];
const spring = { type: 'spring', stiffness: 210, damping: 30, mass: 0.9 } as const;

function Viewer({ ids, id, set }: { ids: string[]; id: string; set: (v: string | null) => void }) {
  const t = useContent().projects;
  const box = useRef<HTMLDivElement>(null);
  const i = ids.indexOf(id), go = useCallback((d: number) => set(ids[(i + d + ids.length) % ids.length]), [i, ids, set]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') set(null); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'Tab') { const f = [...box.current!.querySelectorAll<HTMLElement>('button,a')], a = f.indexOf(document.activeElement as HTMLElement); e.preventDefault(); f[(a + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [go, set]);
  useEffect(() => { const back = document.activeElement as HTMLElement; box.current!.querySelector<HTMLElement>('.vw-x')!.focus(); return () => { back?.focus({ preventScroll: true }); }; }, []);
  const r = fotoRatio(id);
  return (
    <motion.div ref={box} className="vw" role="dialog" aria-modal="true" aria-label={t.items[id]} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, pointerEvents: 'none' }} transition={{ duration: 0.3 }} onClick={(e) => { if (e.target === e.currentTarget) set(null); }}>
      <motion.div key={id} layoutId={`f-${id}`} className="vw-f" style={{ aspectRatio: r, width: `min(92vw, calc((100dvh - 190px) * ${r}))`, borderRadius: 18 }} transition={spring} drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.5} onDragEnd={(_, d) => { if (Math.abs(d.offset.x) > 70) go(d.offset.x < 0 ? 1 : -1); }}><Foto id={id} alt={t.items[id]} eager sizes="92vw" /></motion.div>
      <div className="vw-b"><p aria-live="polite">{t.items[id]} <span>{i + 1} {t.of} {ids.length}</span></p><div className="row"><button type="button" onClick={() => go(-1)} aria-label={t.prev}>←</button><button type="button" onClick={() => go(1)} aria-label={t.next}>→</button><Btn href={waLink(t.likeText(t.items[id]))}>{t.like}</Btn></div></div>
      <button type="button" className="vw-x" onClick={() => set(null)} aria-label={useContent().ui.close}>×</button>
    </motion.div>
  );
}

function Compare() {
  const t = useContent().projects;
  const [v, set] = useState(48);
  const ref = useRef<HTMLElement>(null);
  useHours(ref, 15.4, 18.4);
  const S = 10, x = v * (1 + S / 100);
  return (
    <section ref={ref} className="wrap cmp"><div className="cmp-h"><Words text={t.before} className="d2" /><p className="lead">{t.beforeText}</p></div>
      <div className="cmp-b"><div className="cmp-w"><Foto id="obra-3" alt={t.beforeB} sizes="92vw" /></div><div className="cmp-a" style={{ clipPath: `polygon(0 0,${x}% 0,${x - S}% 100%,0 100%)` }}><div className="cmp-w is-a"><Foto id="obra-1" alt={t.beforeA} sizes="92vw" /></div></div>
        <svg className="beam" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1={x} y1="0" x2={x - S} y2="100" className="b1" /><line x1={x} y1="0" x2={x - S} y2="100" className="b2" /></svg>
        <span className="cmp-l">{t.beforeA}</span><span className="cmp-l is-b">{t.beforeB}</span><i className="cmp-k" style={{ left: `${x - S / 2}%` }} aria-hidden="true">↔</i>
        <input type="range" min={0} max={100} step={0.5} value={v} onChange={(e) => set(+e.target.value)} aria-label={t.before} /></div>
    </section>
  );
}

export default function Projects() {
  const t = useContent().projects;
  const [kind, setKind] = useState<string>('all'), [id, set] = useState<string | null>(null), [ready, go] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useHours(ref, 10.2, 15.4);
  useEffect(() => go(true), []);
  useEffect(() => { if (!id) return; lockScroll(true); return () => lockScroll(false); }, [id]);
  const list = ITEMS.filter((i) => kind === 'all' || i[1] === kind);
  return (
    <MotionConfig reducedMotion="user">
      <div ref={ref} className="wrap prj">
        <Words as="h1" text={t.h1} className="d1" /><p className="lead">{t.lead}</p>
        <div className="flt" role="group">{Object.entries(t.filters).map(([k, n]) => <button key={k} type="button" aria-pressed={kind === k} onClick={(e) => { setKind(k); const b = e.currentTarget, f = b.parentElement!; f.scrollTo({ left: b.offsetLeft - (f.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }}>{kind === k && <motion.i layoutId="flt" transition={spring} />}<span>{n}</span><small>{k === 'all' ? ITEMS.length : ITEMS.filter((i) => i[1] === k).length}</small></button>)}</div>
        <ul className="mos">
          <AnimatePresence mode="popLayout" initial={false}>
            {list.map(([f, , big], n) => (
              <motion.li key={f} layout={ready} initial={{ opacity: 0, scale: 0.86 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.86 }} transition={spring} className={`${big === 2 ? 'is-2' : ''} ${fotoRatio(f) < 1 ? 'is-v' : ''}`}>
                <button type="button" onClick={() => set(f)} aria-label={`${t.open}: ${t.items[f]}`}><motion.span layoutId={`f-${f}`} className="mos-f" style={{ borderRadius: 14 }} transition={spring}><Foto id={f} alt={t.items[f]} eager={!n} sizes={big === 2 ? '(max-width: 760px) 80vw, 50vw' : '(max-width: 760px) 46vw, 25vw'} /></motion.span><span className="mos-c">{t.items[f]}</span></button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
      <Compare />
      {ready && createPortal(<AnimatePresence>{id && <Viewer key="v" ids={list.map((i) => i[0])} id={id} set={set} />}</AnimatePresence>, document.body)}
    </MotionConfig>
  );
}
