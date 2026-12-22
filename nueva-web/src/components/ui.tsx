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

export const WaIcon = ({ s = 26 }: { s?: number }) => <svg viewBox="0 0 24 24" width={s} height={s} fill="currentColor" aria-hidden="true"><path d="M12 2a9.9 9.9 0 0 0-8.5 15l-1.3 4.8 4.9-1.3A9.9 9.9 0 1 0 12 2Zm0 1.8a8.1 8.1 0 1 1-4.1 15.1l-.3-.2-2.9.8.8-2.8-.2-.3A8.1 8.1 0 0 1 12 3.8Zm-3.3 4c-.2 0-.5 0-.7.3-.3.3-1 .9-1 2.3s1 2.7 1.2 2.9c.1.2 2 3.1 4.9 4.3 2.4 1 2.9.8 3.4.7.5 0 1.7-.7 1.9-1.3.2-.7.2-1.2.2-1.3l-.6-.3-1.7-.8c-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-.3-.1-1.1-.4-2-1.2-.8-.7-1.3-1.5-1.4-1.8-.2-.2 0-.4.1-.5l.4-.4.2-.4v-.5l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.6Z" /></svg>;
export function WhatsApp() {
  const t = useContent();
  return <a className="wa" href={waLink(t.ui.waText)} target="_blank" rel="noopener noreferrer" aria-label={t.ui.whatsapp}><WaIcon /></a>;
}
export const Phone = ({ className }: { className?: string }) => <a className={className} href={`tel:${SITE.tel}`}>{SITE.phone}</a>;
