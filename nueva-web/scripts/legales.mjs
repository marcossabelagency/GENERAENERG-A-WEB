// Pasa los textos legales de la primera versión (aviso-legal.html y privacidad.html) a src/content/legal.json. Se usó una vez.
import { readFileSync, writeFileSync } from 'node:fs';
const out = {};
for (const [id, f] of [['/aviso-legal', 'aviso-legal'], ['/privacidad', 'privacidad']]) {
  const src = readFileSync(new URL(`../../${f}.html`, import.meta.url), 'utf8'); out[id] = {};
  for (const l of ['es', 'en']) {
    const b = src.slice(src.indexOf(`<div data-lgv="${l}"`)), g = (a, z) => b.slice(b.indexOf(a), b.indexOf(z, b.indexOf(a)));
    const art = g('<article', '</article>');
    out[id][l] = {
      h1: g('<h1', '</h1>').replace(/<[^>]+>/g, ''), lead: g('<p class="lg-lead', '</p>').replace(/<[^>]+>/g, ''),
      html: art.replace(/^<article[^>]*>/, '').replace(/<span class="n">\d+<\/span>/g, '').replace(/<a href="#[^"]*" aria-label="[^"]*">#<\/a>/g, '').replace(/ class="(?!todo)[^"]*"/g, '').replace(/<\/?div( [^>]*)?>/g, (m) => m.startsWith('</') ? '</div>' : '<div>').replace(/href="privacidad\.html"/g, `href="${l === 'es' ? '/privacidad' : '/en/privacy'}"`).replace(/href="aviso-legal\.html"/g, `href="${l === 'es' ? '/aviso-legal' : '/en/legal-notice'}"`).replace(/href="contacto\.html"/g, `href="${l === 'es' ? '/contacto' : '/en/contact'}"`),
    };
  }
}
const ck = { es: '<p>Esta web no usa cookies de análisis ni de publicidad. Lo explicamos en la <a href="/cookies">política de cookies</a>.</p>', en: '<p>This website uses no analytics or advertising cookies. The details are in our <a href="/en/cookies">cookie policy</a>.</p>' };
for (const l of ['es', 'en']) out['/aviso-legal'][l].html = out['/aviso-legal'][l].html.replace(/(<h2>Cookies<\/h2>)<p>.*?<\/p>/, `$1${ck[l]}`);
writeFileSync(new URL('../src/content/legal.json', import.meta.url), JSON.stringify(out, null, 1));
