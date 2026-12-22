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
- Con «reducir movimiento» no hay scroll suave y las animaciones CSS se anulan; las escenas ligadas al scroll siguen avanzando con él.
