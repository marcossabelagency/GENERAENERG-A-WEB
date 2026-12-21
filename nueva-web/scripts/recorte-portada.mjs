/**
 * recorte-portada.mjs — prepara la foto de la portada (placas con el puerto de Dénia) para que el sol pase por detrás.
 *   node scripts/recorte-portada.mjs "<carpeta>/PLACAS-16.JPG"
 * Crea en public/fotos/: portada-<ancho>.webp (la foto sin cielo, con transparencia) y portada-zonas.webp
 * (rojo = mar, verde = edificios que se encienden de noche, azul = palmera y casa cercanas).
 */
import sharp from 'sharp';
const src = process.argv[2];
const W = 2048, H = 1536;
const { data } = await sharp(src).rotate().resize(W, H).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const px = (x, y) => { const i = (y * W + x) * 3; return [data[i], data[i + 1], data[i + 2]]; };

// 1 · Modelo del cielo: superficie de color suave ajustada con puntos que seguro que son cielo
const basis = (x, y) => { const u = x / W, v = y / H; return [1, u, v, u * u, v * v, u * v, v * v * v, u * v * v]; };
const N = 8;
const horizon = Math.round(H * 0.3715);
const M = Array.from({ length: N }, () => Array(N).fill(0)), B = [0, 1, 2].map(() => Array(N).fill(0));
for (let y = 4; y < horizon - 8; y += 6) for (let x = 4; x < W * (y > H * 0.2 ? 0.86 : 0.97); x += 6) {
  if (y > H * 0.34 && x < W * 0.25) continue;
  const b = basis(x, y), p = px(x, y);
  for (let i = 0; i < N; i++) { for (let j = 0; j < N; j++) M[i][j] += b[i] * b[j]; for (let c = 0; c < 3; c++) B[c][i] += b[i] * p[c]; }
}
const solve = (A0, b0) => { const A = A0.map((r) => [...r]), b = [...b0]; for (let i = 0; i < N; i++) { let p = i; for (let r = i; r < N; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]]; for (let r = 0; r < N; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c < N; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; } } return b.map((v, i) => v / A[i][i]); };
const K = B.map((b) => solve(M, b));
const sky = (x, y) => { const b = basis(x, y); return K.map((k) => k.reduce((s, v, i) => s + v * b[i], 0)); };
const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const out = Buffer.alloc(W * H * 4), zones = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const p = px(x, y), o = (y * W + x) * 4, z = (y * W + x) * 3;
  let a = 1, c = p;
  const palm = x > W * 0.885;
  const limit = palm ? H * 0.47 : horizon + 2;
  if (y < limit) {
    const s = sky(x, Math.min(y, horizon));
    const d = Math.hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]);
    a = ss(palm ? 32 : 19, palm ? 66 : 40, d);
    if (y > horizon - 5 && !palm) a = Math.max(a, ss(horizon - 4, horizon + 1, y));
    if (!palm && x > W * 0.28 && y < horizon - 44) a = 0;             // cielo limpio
    if (y < H * 0.2) a = 0;
    if (palm && y > horizon) { const seaLike = p[2] > p[0] + 25 && p[2] > p[1] + 8; a = seaLike ? Math.max(a, 1) : 1; }
    if (a > 0 && a < 1) c = p.map((v, i) => Math.min(255, Math.max(0, (v - (1 - a) * s[i]) / a)));  // quita el azul del borde
    if (palm && a > 0 && y < horizon) { const m = Math.min(c[1], c[2]); c = [c[0], c[1], Math.min(c[2], (c[0] + c[1]) / 2 + 6)]; }
  }
  out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = Math.round(a * 255);
  const v = y / H, u = x / W;
  const isSea = v > 0.372 && v < 0.465 && u > 0.2 && u < 0.9 && p[2] > p[0] + 34 && p[2] >= p[1] - 2 && p[2] > 90;
  const lum = (p[0] + p[1] + p[2]) / 3;
  const town = v > 0.365 && v < 0.5 && !isSea && lum > 135 && !(p[1] > p[0] + 8) && u < 0.93;
  zones[z] = isSea ? 255 : 0; zones[z + 1] = town ? 255 : 0; zones[z + 2] = palm && v < 0.56 ? 255 : 0;
}
const img = () => sharp(out, { raw: { width: W, height: H, channels: 4 } });
// se corta el cielo vacío de arriba (20 %) y se guarda el resto
const top = Math.round(H * 0.2), crop = { left: 0, top, width: W, height: H - top };
await Promise.all([
  ...[2048, 1280].map((w) => img().extract(crop).toBuffer({ resolveWithObject: true }).then(({ data: d, info }) => sharp(d, { raw: { width: info.width, height: info.height, channels: 4 } }).resize(w).webp({ quality: w === 2048 ? 80 : 74, alphaQuality: 88, effort: 6 }).toFile(`public/fotos/portada-${w}.webp`))),
  sharp(zones, { raw: { width: W, height: H, channels: 3 } }).extract(crop).toBuffer({ resolveWithObject: true }).then(({ data: d, info }) => sharp(d, { raw: { width: info.width, height: info.height, channels: 3 } }).blur(1.2).resize(1024).webp({ quality: 70 }).toFile('public/fotos/portada-zonas.webp')),
]);
