import { useRef } from 'react';
import { useContent } from '../content';
import { useHours } from '../lib/day';
import { Btn, Words } from '../components/ui';
export default function NotFound() {
  const t = useContent().notFound;
  const ref = useRef<HTMLElement>(null);
  useHours(ref, 23.2, 23.6);
  return <section ref={ref} className="wrap lost"><Words as="h1" className="d1" text={t.h1} /><p className="lead">{t.text}</p><Btn to="/">{t.cta}</Btn></section>;
}
