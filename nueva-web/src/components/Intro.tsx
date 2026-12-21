import { useRef } from 'react';
import { useContent } from '../content';
import { useHours } from '../lib/day';
import { Arrow, Link, Rise, Words } from './ui';
export function Intro() {
  const t = useContent().intro;
  const ref = useRef<HTMLElement>(null);
  useHours(ref, 11.6, 11.8);
  return (
    <section ref={ref} className="wrap intro">
      <Words text={t.big} className="d1" />
      <Rise className="intro-b"><p className="lead">{t.p1}</p><div><p className="lead">{t.p2}</p><Link className="tlink" to="/servicios">{t.link}<Arrow /></Link></div></Rise>
    </section>
  );
}
