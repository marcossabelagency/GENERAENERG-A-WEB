// npm run html → preview/GENERA-WEB-V1.html: toda la web en un archivo que se abre con doble clic (sin internet ni servidor).
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
const R = new URL('../', import.meta.url), at = (p) => new URL(p, R);
let html = await readFile(at('.unico/index.html'), 'utf8');
const files = await readdir(at('.unico/assets/')), js = files.filter((f) => f.endsWith('.js')), css = files.filter((f) => f.endsWith('.css'));
if (js.length !== 1) throw new Error('Se esperaba un solo .js y hay ' + js.length);
const res = {};
const fotos = (await readdir(at('public/fotos/'))).filter((f) => /-960\.webp$|portada-2048|portada-zonas/.test(f));
for (const [dir, list] of [['fotos', fotos], ['marca', await readdir(at('public/marca/'))]]) for (const f of list) res[`/${dir}/${f}`] = `data:image/${f.endsWith('png') ? 'png' : 'webp'};base64,${(await readFile(at(`public/${dir}/${f}`))).toString('base64')}`;
const code = (await readFile(at('.unico/assets/' + js[0]), 'utf8')).replace(/<\/script/g, '<\\/script'), style = (await Promise.all(css.map((f) => readFile(at('.unico/assets/' + f), 'utf8')))).join('\n');
html = html.replace(/<script type="module"[^>]*><\/script>/, '').replace(/<link rel="stylesheet"[^>]*>/, '').replace(/<link rel="(icon|apple-touch-icon)"[^>]*>/g, (m, r) => (r === 'icon' ? `<link rel="icon" href="${res['/marca/genera-simbolo.png']}" />` : ''))
  .replace('</head>', () => `<style>${style}</style></head>`).replace('</body>', () => `<script>window.__R=${JSON.stringify(res)}</script><script type="module">${code}</script></body>`);
await mkdir(at('preview/'), { recursive: true }); await writeFile(at('preview/GENERA-WEB-V1.html'), html); await rm(at('.unico/'), { recursive: true, force: true });
console.log('preview/GENERA-WEB-V1.html', (html.length / 1048576).toFixed(1), 'MB');
