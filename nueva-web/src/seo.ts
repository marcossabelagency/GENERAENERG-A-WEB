import { contentFor } from './content';
import { MARINA_ALTA } from './lib/comarca';
import { SITE } from './lib/site';
import { getLocation } from './lib/router';
import { PAGES, pathFor } from './lib/urls';

/** Lo que leen Google, las IA y WhatsApp de cada página: título, descripción, idioma y datos del negocio. */
export const allPageIds = () => [...PAGES];
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
export function headTags() {
  const { id, lang } = getLocation(), c = contentFor(lang), [title, desc] = c.meta[id], u = SITE.url, url = u + pathFor(id, lang), nf = id === '/404';
  const biz = {
    '@type': 'HomeAndConstructionBusiness', '@id': `${u}/#negocio`, name: 'Genera Energía', url: u + '/', telephone: SITE.tel, email: SITE.mail, image: `${u}/og-image.jpg`, logo: `${u}/marca/genera-logo-horizontal.png`,
    description: c.meta['/'][1], areaServed: [{ '@type': 'AdministrativeArea', name: 'Marina Alta', containedInPlace: { '@type': 'AdministrativeArea', name: 'Alicante' } }, ...MARINA_ALTA.map((name) => ({ '@type': 'City', name }))],
    hasOfferCatalog: { '@type': 'OfferCatalog', name: c.ui.nav['/servicios'], itemListElement: c.services.items.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.title, description: s.head } })) },
  };
  const graph: object[] = [biz, { '@type': 'WebSite', '@id': `${u}/#web`, url: u + '/', name: 'Genera Energía', inLanguage: ['es', 'en'], publisher: { '@id': `${u}/#negocio` } }, ...(nf ? [] : [{ '@type': 'WebPage', '@id': `${url}#pagina`, url, name: title, description: desc, inLanguage: lang, isPartOf: { '@id': `${u}/#web` }, about: { '@id': `${u}/#negocio` } }])];
  if (id === '/servicios') graph.push({ '@type': 'FAQPage', mainEntity: c.services.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  if (id !== '/' && !nf) graph.push({ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Genera Energía', item: u + pathFor('/', lang) }, { '@type': 'ListItem', position: 2, name: c.ui.nav[id] ?? c.footer.legal[id], item: url }] });
  return [
    '<!--seo:start-->', `<title>${esc(title)}</title>`, `<meta name="description" content="${esc(desc)}" />`,
    SITE.indexable && !nf ? '' : '<!-- Demo privada: no indexar -->\n    <meta name="robots" content="noindex, nofollow" />',
    ...(nf ? [] : [`<link rel="canonical" href="${url}" />`, ...(['es', 'en'] as const).map((l) => `<link rel="alternate" hreflang="${l}" href="${u + pathFor(id, l)}" />`), `<link rel="alternate" hreflang="x-default" href="${u + pathFor(id, 'es')}" />`]),
    '<meta property="og:type" content="website" />', '<meta property="og:site_name" content="Genera Energía" />', `<meta property="og:title" content="${esc(title)}" />`, `<meta property="og:description" content="${esc(desc)}" />`, `<meta property="og:url" content="${url}" />`, `<meta property="og:locale" content="${lang === 'es' ? 'es_ES' : 'en_GB'}" />`, `<meta property="og:locale:alternate" content="${lang === 'es' ? 'en_GB' : 'es_ES'}" />`,
    `<meta property="og:image" content="${u}/og-image.jpg" />`, '<meta property="og:image:width" content="1200" />', '<meta property="og:image:height" content="630" />', `<meta property="og:image:alt" content="${esc(c.hero.alt)}" />`, '<meta name="twitter:card" content="summary_large_image" />',
    id === '/' ? '<link rel="preload" as="image" href="/fotos/portada-1600.webp" media="(max-width: 760px)" /><link rel="preload" as="image" href="/fotos/portada-2048.webp" media="(min-width: 761px)" />' : '',
    `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`, '<!--seo:end-->',
  ].filter(Boolean).join('\n    ');
}
