/**
 * fotos.mjs — optimiza las fotos de Jorge para la web.
 *   node scripts/fotos.mjs "<carpeta con los JPG de FOTOS-GENERA ya descomprimidos>"
 * Los originales nunca se tocan. Quita los datos de ubicación (EXIF/GPS) y guarda WebP (3 tamaños) y AVIF (4, con uno intermedio para móvil) en public/fotos/,
 * y src/content/fotos.json con el tamaño y un color medio de cada foto (para reservar el hueco mientras carga).
 */
import sharp from 'sharp';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';

const RAW = process.argv[2];
if (!RAW) { console.error('Falta la carpeta con los originales'); process.exit(1); }
const OUT = 'public/fotos';
const FOTOS = {
  'huerto': 'PLACAS-01.JPG', 'terraza-piscina': 'PLACAS-02.JPG', 'teja-mar': 'PLACAS-03.JPG', 'palmera-mar': 'PLACAS-04.JPG',
  'teja-palmeral': 'PLACAS-05.JPG', 'pergola-mar': 'PLACAS-06(1).JPG', 'teja-pinos': 'PLACAS-06.JPG', 'teja-patio': 'PLACAS-07.JPG',
  'ladera-sol': 'PLACAS-08.JPG', 'reflejo': 'PLACAS-09.JPG', 'villa-arcos': 'PLACAS-10.JPG', 'teja-chimenea': 'PLACAS-11.JPG',
  'teja-cielo': 'PLACAS-12.JPG', 'casa-blanca': 'PLACAS-13.JPG', 'montgo': 'PLACAS-14.JPG', 'palmera-denia': 'PLACAS-15.JPG',
  'puerto-denia': 'PLACAS-16.JPG', 'valle': 'PLACAS-17.JPG', 'teja-negra': 'PLACAS-18.JPG', 'adosados': 'PLACAS-19.JPG',
  'piscina': 'PLACAS-20.JPG', 'pino-mar': 'PLACAS-21.JPG', 'nave': 'PLACAS-22.JPG', 'ladera': 'PLACAS-23.JPG', 'terraza-blanca': 'PLACAS-24.JPG',
  'obra-1': 'PROCESO-FOTO-PRICIPIO-01.JPG', 'obra-2': 'PROCESO-FOTO-DURANTE-02.JPG', 'obra-3': 'PROCESO-FOTO-DURANTE-03.JPG', 'obra-4': 'PROCESO-FOTO-FINAL-04.JPG',
  'inversores-dobles': 'INVERSORES-BATERIAS-01.JPG', 'bateria-armario': 'INVERSORES-BATERIAS-02.JPG', 'inversor': 'INVERSORES-BATERIAS-03.JPG',
  'baterias-pared': 'INVERSORES-BATERIAS-04.JPG', 'bateria-garaje': 'INVERSORES-BATERIAS-05.JPG', 'baterias-dobles': 'INVERSORES-BATERIAS-06.JPG', 'cuarto-tecnico': 'INVERSORES-BATERIAS-07.JPG',
};
const WIDTHS = [480, 960, 1800];
await mkdir(OUT, { recursive: true });
const info = {};
await Promise.all(Object.entries(FOTOS).map(async ([slug, file]) => {
  const src = path.join(RAW, file);
  if (!existsSync(src)) throw new Error('No está ' + src);
  const img = sharp(src).rotate();
  const { data, info: i } = await img.clone().toBuffer({ resolveWithObject: true });
  const { dominant } = await sharp(data).stats();
  info[slug] = { w: i.width, h: i.height, c: '#' + [dominant.r, dominant.g, dominant.b].map((v) => v.toString(16).padStart(2, '0')).join('') };
  // en las verticales el ancho máximo es menor: lo que cuenta es el lado largo
  for (const w of WIDTHS) await sharp(data).resize({ width: Math.min(w, i.width), withoutEnlargement: true }).webp({ quality: w === 1800 ? 78 : 76, effort: 5 }).toFile(`${OUT}/${slug}-${w}.webp`);
  // AVIF: los que usa casi todo el mundo; el de 720 es el justo para la mayoría de teléfonos
  for (const w of [480, 720, 960, 1800]) await sharp(data).resize({ width: Math.min(w, i.width), withoutEnlargement: true }).avif({ quality: 54, effort: 5 }).toFile(`${OUT}/${slug}-${w}.avif`);
}));
await writeFile('src/content/fotos.json', JSON.stringify(Object.fromEntries(Object.keys(FOTOS).map((k) => [k, info[k]])), null, 1));
console.log(Object.keys(info).length, 'fotos');
