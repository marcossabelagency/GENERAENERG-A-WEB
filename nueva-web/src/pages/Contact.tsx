import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useContent } from '../content';
import { BORDE01, COSTA01, enMapa, PUEBLOS, trazo } from '../lib/comarca';
import { useHours } from '../lib/day';
import { olvida, pedido } from '../lib/pedido';
import { SITE, waLink } from '../lib/site';
import { Btn, Link, Phone, Rise, WaIcon, Words } from '../components/ui';

/** Contacto: una frase con huecos que se convierte en el mensaje de WhatsApp o de correo. No se guarda nada. */
export default function Contact() {
  const c = useContent(), t = c.contact, s = t.s;
  const a = useRef<HTMLElement>(null), b = useRef<HTMLElement>(null), nameEl = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(''), [town, setTown] = useState(''), [type, setType] = useState(() => pedido().type ?? 0), [bill, setBill] = useState(''), [opt, setOpt] = useState(() => pedido().opt ?? [true, false, false]), [err, setErr] = useState(false), [sent, setSent] = useState('');
  useEffect(() => olvida, []);
  const nada = !opt.some(Boolean);
  useHours(a, 8.7, 12); useHours(b, 12, 18.9);
  const want = () => { const l = s.opts.filter((_, i) => opt[i]); return !l.length ? s.unsure : l.length === 3 ? s.all : l.join(` ${s.and} `); };
  const msg = () => `${s.hi} ${name.trim()} ${s.have} ${s.type[type]}${town.trim() ? ` ${s.in} ${town.trim()}` : ''}. ${bill ? `${s.pay} ${s.pre}${bill} ${s.eur} ${s.want}` : s.want.replace(/^(y|and) /, '').replace(/^./, (c) => c.toUpperCase())} ${want()}.`;
  const ok = () => { if (name.trim()) return true; setErr(true); nameEl.current!.focus(); return false; };
  const send = (e: FormEvent) => { e.preventDefault(); if (ok()) { window.open(waLink(msg()), '_blank', 'noopener'); setSent(t.sentWa); } };
  return (
    <>
      <section ref={a} className="wrap con">
        <Words as="h1" text={t.h1} className="d1" /><p className="lead">{t.lead}</p>
        <form onSubmit={send} noValidate>
          <p className="mad">
            {s.hi} <span className={`mf ${err ? 'is-err' : ''}`} data-v={name || s.name}><input size={1} ref={nameEl} value={name} onChange={(e) => { setName(e.target.value); setErr(false); }} placeholder={s.name} aria-label={s.name} aria-invalid={err} aria-describedby="mad-err" autoComplete="given-name" maxLength={40} /></span>{' '}
            {s.have} <span className="mf is-sel" data-v={s.type[type]}><select value={type} onChange={(e) => setType(+e.target.value)} aria-label={s.have}>{s.type.map((x, i) => <option key={x} value={i}>{x}</option>)}</select></span>{' '}
            {s.in} <span className="mf" data-v={town || s.town}><input size={1} value={town} onChange={(e) => setTown(e.target.value)} placeholder={s.town} aria-label={s.town} list="pueblos" maxLength={40} autoComplete="address-level2" /></span><datalist id="pueblos">{PUEBLOS.map((p) => <option key={p.n} value={p.n} />)}</datalist>.{' '}
            {s.pay} <span className="nb">{s.pre}<span className="mf is-num" data-v={bill || '120'}><input size={1} value={bill} onChange={(e) => setBill(e.target.value.replace(/\D/g, '').slice(0, 5))} placeholder="120" inputMode="numeric" aria-label={`${s.pay} … ${s.eur}`} /></span>{s.eur.startsWith('€') ? ' €' : ''}</span> {s.eur.replace('€ ', '')}{' '}
            {s.want} {s.opts.map((o, i) => <span key={o}><button type="button" className="mo" aria-pressed={opt[i]} onClick={() => setOpt((v) => v.map((x, n) => (n === i ? !x : x)))}>{o}</button>{i === 0 ? ', ' : i === 1 ? ` ${s.and} ` : '. '}</span>)}
            {s.or} <button type="button" className="mo" aria-pressed={nada} onClick={() => setOpt([false, false, false])}>{s.unsure}</button>.
          </p>
          <p id="mad-err" className="mad-e" role="alert">{err ? t.needName : ''}</p>
          <p className="mad-ok" role="status" hidden={!sent}>{sent}</p>
          <div className="row"><Btn type="submit">{t.send}</Btn><Btn kind="line" onClick={() => { if (ok()) { location.href = `mailto:${SITE.mail}?subject=${encodeURIComponent(t.subject)}&body=${encodeURIComponent(msg())}`; setSent(t.sentMail); } }}>{t.mail}</Btn></div>
          <p className="mad-p">{t.privacy[0]} <Link to="/privacidad">{t.privacy[1]}</Link>. {t.privacy[2]}</p>
        </form>
      </section>
      <section className="wrap con-s"><Words text={t.after.title} className="d2" /><ol>{t.after.items.map(([h, d], i) => <li key={h}><Rise d={i * 90}><h3 className="d3">{h}</h3><p>{d}</p></Rise></li>)}</ol></section>
      <section ref={b} className="wrap con-2">
        <div className="con-z"><Words text={t.zone.title} className="d2" /><p className="lead">{t.zone.text}</p>
          <Rise className="con-d"><h2>{t.direct}</h2><Phone /><a href={`mailto:${SITE.mail}`}>{SITE.mail}</a><a href={waLink(c.ui.waText)} target="_blank" rel="noopener noreferrer"><WaIcon s={22} /> {t.wa}</a></Rise>
          <Rise className="con-h"><h2>{t.help.title}</h2><ul>{t.help.items.map(([h, d]) => <li key={h}><b>{h}</b><span>{d}</span></li>)}</ul></Rise></div>
        <div className="cmap">
          <svg viewBox="0 0 1000 722" aria-hidden="true"><path className="cm-t" d={trazo(BORDE01, 1000, 722, true)} />{[0, 1, 2, 3].map((k) => <path key={k} className="cm-c" style={{ opacity: k ? 0.36 - k * 0.09 : 1, strokeWidth: k ? 2 : 4 }} transform={`translate(${k * 15} ${k * -5})`} d={trazo(COSTA01, 1000, 722)} />)}</svg>
          {PUEBLOS.map((p) => { const [x, y] = enMapa(p.lon, p.lat); return <button key={p.n} type="button" className={`ct is-${p.s}`} style={{ left: `${x * 100}%`, top: `${y * 100}%` }} aria-pressed={town === p.n} onClick={() => { setTown(p.n); }}><i /><span>{p.n}</span></button>; })}
        </div>
      </section>
    </>
  );
}
