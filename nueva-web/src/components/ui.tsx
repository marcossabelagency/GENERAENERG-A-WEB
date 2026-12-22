import { Fragment, useEffect, useRef, type AnchorHTMLAttributes, type CSSProperties, type ReactNode } from 'react';
import fotos from '../content/fotos.json';
import { useContent } from '../content';
import { navigate, useLoc } from '../lib/router';
import { pathFor } from '../lib/urls';
import { recurso, UNICO } from '../lib/recurso';
import { SITE, waLink } from '../lib/site';

type FotoId = keyof typeof fotos;

/** Foto de Jorge en WebP, con su hueco reservado y el tamaño justo para cada pantalla. */
export function Foto({ id, alt, sizes = '100vw', eager, className, style }: { id: string; alt: string; sizes?: string; eager?: boolean; className?: string; style?: CSSProperties }) {
  const f = fotos[id as FotoId];
  const img = <img className={className} style={{ backgroundColor: f.c, ...style }} alt={alt} width={f.w} height={f.h} sizes={sizes} decoding="async" loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined}
    src={recurso(`/fotos/${id}-960.webp`)} srcSet={UNICO ? undefined : `/fotos/${id}-480.webp 480w, /fotos/${id}-960.webp 960w, /fotos/${id}-1800.webp ${Math.min(1800, f.w)}w`} />;
  if (UNICO) return img;
  return <picture><source type="image/avif" sizes={sizes} srcSet={[480, 720, 960, 1800].map((w) => `/fotos/${id}-${w}.avif ${Math.min(w, f.w)}w`).join(', ')} />{img}</picture>;
}
export const fotoRatio = (id: string) => { const f = fotos[id as FotoId]; return f.w / f.h; };

export function Link({ to, hash = '', children, ...rest }: { to: string; hash?: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const { lang } = useLoc();
  return (
    <a {...rest} href={pathFor(to, lang) + hash} onClick={(e) => {
      rest.onClick?.(e);
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault(); navigate(to, lang, hash);
    }}>{children}</a>
  );
}

export const Arrow = () => <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 10h13M11 4.5l5.5 5.5-5.5 5.5" /></svg>;

/** Botón principal: al pasar por encima se «carga» de izquierda a derecha, como una batería. */
export function Btn({ to, hash, href, children, kind = 'main', onClick, type }: { to?: string; hash?: string; href?: string; children: ReactNode; kind?: 'main' | 'line' | 'sun'; onClick?: () => void; type?: 'submit' | 'button' }) {
  const cls = `btn btn-${kind}`;
  const inner = <><span className="btn-fill" aria-hidden="true" /><span className="btn-t">{children}</span><span className="btn-i"><Arrow /></span></>;
  if (to) return <Link className={cls} to={to} hash={hash} onClick={onClick}>{inner}</Link>;
  if (href) return <a className={cls} href={href} onClick={onClick} {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{inner}</a>;
  return <button className={cls} type={type ?? 'button'} onClick={onClick}>{inner}</button>;
}

/** Marca los elementos cuando entran en pantalla (clase «in»). */
export function useInView<T extends HTMLElement>(margin = '0px 0px -12% 0px') {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { el.classList.add('in'); io.disconnect(); } }), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);
  return ref;
}

/** Titular que sube palabra a palabra, ganando peso como si le diera el sol. Cada palabra reserva su ancho final (data-w): así no cambia de línea mientras crece. */
export function Words({ text, as: Tag = 'h2', className = '' }: { text: string; as?: 'h1' | 'h2' | 'h3' | 'p'; className?: string }) {
  const ref = useInView<HTMLHeadingElement>();
  return (
    <Tag ref={ref} className={`words ${className}`} aria-label={text}>
      {text.split(' ').map((w, i) => <Fragment key={i}><span aria-hidden="true" className="w" data-w={w}><span style={{ '--i': i } as CSSProperties}>{w}</span></span>{' '}</Fragment>)}
    </Tag>
  );
}
export function Rise({ children, className = '', d = 0 }: { children: ReactNode; className?: string; d?: number }) {
  const ref = useInView<HTMLDivElement>();
  return <div ref={ref} className={`rise ${className}`} style={{ '--d': `${d}ms` } as CSSProperties}>{children}</div>;
}

export const WaIcon = ({ s = 25 }: { s?: number }) => <svg viewBox="0 0 24 24" width={s} height={s} fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" /></svg>;
export function WhatsApp() {
  const t = useContent();
  return <a className="wa" href={waLink(t.ui.waText)} target="_blank" rel="noopener noreferrer" aria-label={t.ui.whatsapp}><WaIcon /></a>;
}
export const Phone = ({ className }: { className?: string }) => <a className={className} href={`tel:${SITE.tel}`}>{SITE.phone}</a>;
