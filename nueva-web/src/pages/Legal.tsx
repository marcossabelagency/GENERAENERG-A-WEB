import { useRef } from 'react';
import legal from '../content/legal.json';
import { useContent } from '../content';
import { useHours } from '../lib/day';
import { useLoc } from '../lib/router';
import { Link } from '../components/ui';

/** Textos legales. Los datos entre corchetes los tiene que dar Genera y revisarlos un profesional. */
const COOKIES = {
  es: { h1: 'Política de cookies', lead: 'La versión corta: esta web no te sigue.', html: '<section><h2>Qué cookies usamos</h2><p>Ninguna de análisis, de publicidad ni de redes sociales. Por eso no te hemos enseñado un aviso de cookies al entrar.</p></section><section><h2>Qué se guarda en tu dispositivo</h2><p>Nada que te identifique. El navegador guarda una copia temporal de las fotos y del código para que la web cargue más rápido la próxima vez. Puedes borrarla desde sus ajustes.</p></section><section><h2>Servicios de terceros</h2><p>Si pulsas en WhatsApp, saldrás de esta web y se aplicarán las condiciones y cookies de WhatsApp (Meta).</p></section><section><h2>Si esto cambia</h2><p>Si algún día añadimos una herramienta que use cookies, te pediremos permiso antes y lo explicaremos aquí.</p></section>' },
  en: { h1: 'Cookie policy', lead: 'The short version: this website does not follow you.', html: '<section><h2>Which cookies we use</h2><p>None for analytics, advertising or social media. That is why you did not see a cookie banner when you arrived.</p></section><section><h2>What is stored on your device</h2><p>Nothing that identifies you. Your browser keeps a temporary copy of the photos and code so the site loads faster next time. You can clear it in your browser settings.</p></section><section><h2>Third-party services</h2><p>If you tap WhatsApp you leave this website, and the terms and cookies of WhatsApp (Meta) apply.</p></section><section><h2>If this changes</h2><p>If we ever add a tool that uses cookies, we will ask for your permission first and explain it here.</p></section>' },
};
export default function Legal() {
  const { id, lang } = useLoc(), c = useContent(), ref = useRef<HTMLElement>(null);
  useHours(ref, 9.4, 18.6);
  const d = id === '/cookies' ? COOKIES[lang] : (legal as unknown as Record<string, typeof COOKIES>)[id]?.[lang];
  if (!d) return null;
  return (
    <section ref={ref} className="wrap leg"><h1 className="d1">{d.h1}</h1><p className="lead">{d.lead}</p><p className="leg-f">{c.footer.updated}</p>
      <div className="leg-g"><nav aria-label={c.footer.legal[id]}>{Object.entries(c.footer.legal).map(([k, n]) => <Link key={k} to={k} aria-current={k === id ? 'page' : undefined}>{n}</Link>)}</nav><article dangerouslySetInnerHTML={{ __html: d.html }} /></div>
    </section>
  );
}
