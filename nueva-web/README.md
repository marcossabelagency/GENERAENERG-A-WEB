# Genera Energía · web oficial

Web oficial desde el 22/12/2026. Todos los cambios se hacen aquí.

Vite + React 19 + TypeScript, CSS propio, framer-motion, three.js (solo la casa 3D, carga diferida) y lenis.

- `npm run dev` → http://localhost:5520 · `npm run build` → `dist/` · `npm run servir` → http://localhost:5530
- `npm run build` compila y escribe 16 páginas ya renderizadas (8 × ES/EN), 404, sitemap, robots, `_redirects` y la huella CSP (`scripts/prerender.mjs`).
- Netlify: carpeta base `nueva-web`, comando `npm run build`, publicar `nueva-web/dist`. Demo con `noindex` (meta, cabecera y robots).

## Cómo está hecho
- `src/lib/day.ts`: el reloj. Cada sección declara sus horas con `useHours`; cielo, luz de la foto, casa y color del texto (`data-tone`) salen de ahí. `day.hold` fija la hora (gráfica de la calculadora).
- `src/lib/scroll.ts`: un único bucle de animación (`onFrame`) y `useProgress` para las secciones fijas.
- `src/gl/Sky.tsx` y `HeroPhoto.tsx`: shaders propios. Sin WebGL hay degradado y foto normal.
- `src/gl/house.ts` (modelo por código) y `houseScene.ts` (cámara, luz y energía según el scroll).
- `src/pages/About.tsx`: 820 placas en canvas 2D con perspectiva propia.
- `src/seo.ts`: títulos, hreflang, datos estructurados. `indexable` en `src/lib/site.ts`.
- `src/pages/index.ts`: cada página es un archivo aparte; `main.tsx` carga la primera antes de hidratar y el resto en segundo plano. `prerender.mjs` usa el manifiesto de Vite para las precargas e incrusta el CSS en cada HTML.
- `Foto` (`ui.tsx`): `<picture>` AVIF (480/720/960/1800) + WebP de respaldo; `picture { display: contents }`. Los selectores van a `img`, no a `:first-child`.
- `HeroPhoto.tsx`: la foto se elige con `innerWidth > 760`, la misma condición que la precarga de `seo.ts`. Si cambia una, cambia la otra.
- `Words`: cada palabra reserva su ancho final con `data-w` para que el titular no cambie de línea al ensancharse.
- `vertical()` (`scroll.ts`) = `(max-width: 639px), (max-aspect-ratio: 9/10)` en CSS: composición de una columna. El móvil en horizontal tiene su bloque `(max-height: 520px)`.
- Sin `tabular-nums`: en Mona Sans tacha los ceros.
- `src/lib/pedido.ts`: lo elegido en Servicios llega a la frase de Contacto.
- Comprobaciones: `comprobar-velocidad`, `comprobar-seo` y `comprobar-seguridad` de las skills, sobre `dist/`.
- Con «reducir movimiento» no hay scroll suave y las animaciones CSS se anulan; las escenas ligadas al scroll siguen avanzando con él.
