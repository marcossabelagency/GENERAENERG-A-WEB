import { useEffect, useRef } from 'react';
import { useContent } from '../content';
import { BORDE01, COSTA01, dentro, enMapa, MAPA, PUEBLOS } from '../lib/comarca';
import { day, useHours } from '../lib/day';
import { clamp, mix, onFrame, pointer, range, smooth, useProgress, vertical } from '../lib/scroll';
import { recurso } from '../lib/recurso';
import { waLink } from '../lib/site';
import { Btn, Foto, Rise, Words } from '../components/ui';

/** 820 placas que pasan de campo solar a mapa de la comarca y de mapa a la hoja del logo. Lienzo 2D con perspectiva propia. */
const N = 820;
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
type Shape = { p: Float32Array; u: Float32Array; v: Float32Array; c: [number, number, number][] };
const shape = (): Shape => ({ p: new Float32Array(N * 3), u: new Float32Array(N * 3), v: new Float32Array(N * 3), c: [] });

function field() {
  const s = shape(), cols = 41;
  for (let i = 0; i < N; i++) {
    const c = i % cols, r = Math.floor(i / cols), x = (c - cols / 2 + 0.5) * 0.74 + (Math.floor(c / 7) - 2.5) * 0.5, z = 5.6 + r * 1.42, y = -2.85 + Math.sin(x * 0.26 + 0.6) * 0.42 + Math.cos(z * 0.2 + x * 0.1) * 0.55 + r * 0.06;
    s.p.set([x, y, z], i * 3); s.u.set([0.34, Math.cos(x * 0.26 + 0.6) * 0.036, 0], i * 3); s.v.set([0, 0.27, 0.4], i * 3); const k = rnd(i) * 0.5; s.c.push([22 + k * 26, 48 + k * 40, 84 + k * 40]);
  }
  return s;
}
const MH0 = 5.7; // alto del mapa en el espacio
function map() {
  const s = shape(), H = MH0, W = H * MAPA; let i = 0, n = 0;
  while (i < N) {
    n++; let x = rnd(n * 2.13), y = rnd(n * 3.71 + 5);
    if (n % 3) { const t = PUEBLOS[Math.floor(rnd(n * 5.3) * 9.99)], a = rnd(n * 7.7) * 6.283, d = Math.pow(rnd(n * 9.1), 0.7) * 0.085, q = enMapa(t.lon, t.lat); x = q[0] + Math.cos(a) * d; y = q[1] + Math.sin(a) * d; }
    if (!dentro(x, y)) continue;
    s.p.set([(x - 0.5) * W, (0.5 - y) * H, 10], i * 3); s.u.set([0.056, 0, 0], i * 3); s.v.set([0, 0.078, 0], i * 3); const k = rnd(i + 9); s.c.push([mix(12, 91, k), mix(103, 176, k), mix(78, 64, k)]); i++;
  }
  return s;
}
function leaf(img: HTMLImageElement) {
  const s = shape(), S = 200, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0, S, S); const d = g.getImageData(0, 0, S, S).data;
  const at = (x: number, y: number) => (Math.floor(y) * S + Math.floor(x)) * 4; let area = 0; for (let k = 3; k < d.length; k += 4) if (d[k] > 140) area++;
  let step = Math.sqrt(area / N) * 0.99, pts: number[][] = [];
  do { step *= 1.006; pts = [];
  for (let y = step / 2, r = 0; y < S; y += step * 0.98, r++) for (let x = (r % 2) * step * 0.5; x < S; x += step) { const k = at(x, y); if (d[k + 3] > 140) pts.push([x, y, d[k], d[k + 1], d[k + 2]]); }
  } while (pts.length > N);
  for (let i = 0; i < N; i++) { const q = pts[i % pts.length], z = (7.9 / S) * step * 0.94; s.p.set([(q[0] / S - 0.5) * 7.9, (0.5 - q[1] / S) * 7.9, 10], i * 3); s.u.set([z * 0.52, 0, 0], i * 3); s.v.set([0, z * 0.52, 0], i * 3); s.c.push([q[2], q[3], q[4]]); }
  return s;
}

function Morph() {
  const c = useContent(), t = c.about;
  const ref = useRef<HTMLElement>(null), cv = useRef<HTMLCanvasElement>(null), list = useRef<HTMLOListElement>(null), head = useRef<HTMLDivElement>(null), note = useRef<HTMLParagraphElement>(null);
  const st = useRef({ p: 0, vis: false });
  useHours(ref, 0, 0, [[0, 16.6], [0.3, 17.7], [0.45, 18.4], [0.62, 18.8], [0.76, 21.4], [1, 22.6]]);
  useProgress(ref, (p, vis) => {
    st.current.p = p; st.current.vis = vis; const o = smooth(p, 0.08, 0.2);
    head.current!.style.opacity = String(1 - o); head.current!.style.transform = `translate3d(0,${-o * 14}vh,0)`; head.current!.style.visibility = o > 0.99 ? 'hidden' : 'visible';
    const B = [[0.21, 0.35], [0.47, 0.64], [0.8, 2]];
    [...list.current!.children].forEach((e, i) => { const on = smooth(p, B[i][0] - 0.04, B[i][0] + 0.02) * (1 - smooth(p, B[i][1], B[i][1] + 0.05)), s = (e as HTMLElement).style; s.opacity = String(on); s.visibility = on < 0.01 ? 'hidden' : 'visible'; s.transform = `translate3d(0,${(1 - on) * (p < B[i][0] ? 36 : -36)}px,0)`; });
    note.current!.style.opacity = String(smooth(p, 0.46, 0.5) * (1 - smooth(p, 0.64, 0.68)));
  });
  useEffect(() => {
    const el = cv.current!, g = el.getContext('2d')!; let W = 0, H = 0, dead = false;
    const A = field(), B = map(); let L: Shape | null = null; const img = new Image(); img.onload = () => { if (!dead) L = leaf(img); }; img.src = recurso('/marca/genera-simbolo.png');
    // la hoja se rellena de lado a lado para que el vuelo se cruce poco
    const seed = Float32Array.from({ length: N }, (_, i) => rnd(i * 3.3)), Q = new Float32Array(8), order = Array.from({ length: N }, (_, i) => i).sort((a, b) => A.p[b * 3 + 2] - A.p[a * 3 + 2]);
    const off = onFrame((time) => {
      if (!st.current.vis) return;
      const w = el.clientWidth, h = el.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2); if (w !== W || h !== H) { W = w; H = h; el.width = w * dpr; el.height = h * dpr; } g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      const p = st.current.p, tall = vertical(), m1 = range(p, 0.33, 0.5), m2 = L ? range(p, 0.63, 0.82) : 0, flat = smooth(m1, 0.2, 1), hr = ((day.hour % 24) + 24) % 24, night = smooth(hr, 18.9, 20.6);
      const F0 = Math.min(h, w * (tall ? 1.15 : 0.62)) * 1.32, KM = Math.min(1, (w * 0.585) / ((MH0 / 10) * F0 * MAPA)); // en ordenador el mapa cabe entero entre el texto y el borde
      const F = F0 * mix(1, mix(tall ? 0.74 : KM, 1, smooth(m2)), flat), cx = w * mix(0.5, tall ? 0.5 : mix(0.975 - Math.min(0.585, ((MH0 / 10) * F0 * KM * MAPA) / w) / 2, 0.69, smooth(m2)), flat), cy = mix(Math.min(0.72 * h, Math.max(h * (tall ? 0.53 : 0.5), (head.current?.offsetHeight ?? 0) + 2)), h * (tall ? 0.38 : 0.5), flat); // el campo empieza debajo del texto
      const born = smooth(p, 0, 0.001) || 1, fwd = p * 3.2 * (1 - m1);
      // mapa: tierra y costa debajo de las placas
      const mp = smooth(m1, 0.65, 1) * (1 - smooth(m2, 0, 0.25)); const MH = (MH0 / 10) * F, MW = MH * MAPA, mx = (v: number) => cx + (v - 0.5) * MW, my = (v: number) => cy + (v - 0.5) * MH;
      if (mp > 0.01) {
        const path = (q: [number, number][]) => { g.beginPath(); q.forEach(([x, y], i) => { const z = q[i + 1]; if (!i) g.moveTo(mx(x), my(y)); else if (z) g.quadraticCurveTo(mx(x), my(y), mx((x + z[0]) / 2), my((y + z[1]) / 2)); else g.lineTo(mx(x), my(y)); }); };
        g.globalAlpha = mp * 0.4; path(BORDE01); g.closePath(); g.fillStyle = '#f4f8dc'; g.fill(); g.globalAlpha = mp; path(COSTA01); g.lineJoin = 'round'; g.lineWidth = 2.5; g.strokeStyle = '#0c674e'; g.stroke();
        for (let k = 1; k < 4; k++) { g.globalAlpha = mp * (0.34 - k * 0.09); g.lineWidth = 1.2; g.save(); g.translate(k * 9, -k * 3); path(COSTA01); g.stroke(); g.restore(); }
      }
      g.globalAlpha = 1; g.lineWidth = 0.7;
      const rot = Math.sin(time * 0.5) * 0.32 * smooth(m2, 0.8, 1) + pointer.sx * 0.12 * flat, co = Math.cos(rot), si = Math.sin(rot);
      for (let n = 0; n < N; n++) {
        const i = order[n], d = seed[i] * 0.45, a = smooth(m1, d, d + 0.55), b = m2 ? smooth(m2, d, d + 0.55) : 0, fly = Math.sin(a * Math.PI) + Math.sin(b * Math.PI), j = i * 3, S3 = L;
        const v3 = (x: Float32Array, y: Float32Array, z: Float32Array | null, o: number) => { const r = mix(x[j + o], y[j + o], a); return z ? mix(r, z[j + o], b) : r; };
        let px = v3(A.p, B.p, S3 ? S3.p : null, 0) + Math.sin(i * 1.7 + time) * fly * 0.9, py = v3(A.p, B.p, S3 ? S3.p : null, 1) + fly * (0.6 + seed[i]) + Math.sin(time * 1.1 + i) * 0.012 * flat, pz = v3(A.p, B.p, S3 ? S3.p : null, 2) - fly * 1.6 * seed[i];
        if (a < 1) pz -= fwd * (1 - a);
        if (pz < 1.2) continue;
        let ux = v3(A.u, B.u, S3 ? S3.u : null, 0), uy = v3(A.u, B.u, S3 ? S3.u : null, 1), uz = 0, vx = 0, vy = v3(A.v, B.v, S3 ? S3.v : null, 1), vz = v3(A.v, B.v, S3 ? S3.v : null, 2);
        if (fly > 0.02) { const r = fly * 2.4 * (seed[i] - 0.5), cr = Math.cos(r), sr = Math.sin(r); uz = ux * sr; ux *= cr; vx = vy * sr * 0.5; }
        if (flat > 0) { const x = px, z = pz - 10; px = x * co + z * si; pz = 10 - x * si + z * co; uz -= ux * si; ux *= co; }
        for (let k = 0; k < 4; k++) { const e = k === 0 || k === 3 ? -1 : 1, f = k < 2 ? -1 : 1, z = pz + uz * e + vz * f; Q[k * 2] = cx + ((px + ux * e + vx * f) / z) * F; Q[k * 2 + 1] = cy - ((py + uy * e + vy * f) / z) * F; }
        const CA = A.c[i], CB = B.c[i], CL = S3 ? S3.c[i] : CB, gl = Math.max(0, Math.sin(px * 0.5 + pz * 0.35 - time * 0.9)) ** 14 * (1 - a) * 150, fog = clamp((pz - 12) / 26) * (1 - a), cc = (o: number) => { const q = mix(mix(CA[o], CB[o], a), CL[o], b); return Math.round(mix(q + gl, [205, 224, 178][o], fog * 0.85) + night * 14); };
        g.fillStyle = `rgb(${cc(0)},${cc(1)},${cc(2)})`; g.beginPath(); g.moveTo(Q[0], Q[1]); g.lineTo(Q[2], Q[3]); g.lineTo(Q[4], Q[5]); g.lineTo(Q[6], Q[7]); g.closePath(); g.fill();
        if (a < 0.95) { g.strokeStyle = `rgba(240,248,232,${(0.8 * (1 - a) * (1 - fog)).toFixed(2)})`; g.stroke(); if (pz < 11) { g.strokeStyle = `rgba(190,215,235,${(0.32 * (1 - a)).toFixed(2)})`; g.beginPath(); g.moveTo((Q[0] + Q[2]) / 2, (Q[1] + Q[3]) / 2); g.lineTo((Q[4] + Q[6]) / 2, (Q[5] + Q[7]) / 2); g.moveTo((Q[0] + Q[6]) / 2, (Q[1] + Q[7]) / 2); g.lineTo((Q[2] + Q[4]) / 2, (Q[3] + Q[5]) / 2); g.stroke(); } }
      }
      if (mp > 0.3) { g.globalAlpha = (mp - 0.3) / 0.7 * born; g.font = `600 ${tall ? 12 : 15}px "Mona Sans", sans-serif`; g.fillStyle = '#06180f'; g.strokeStyle = 'rgba(248,250,226,.92)'; g.lineWidth = 4; g.textBaseline = 'middle'; PUEBLOS.forEach((q, i) => { if ((tall || w < 1000) && i > 6 && i !== 13) return; const [x, y] = enMapa(q.lon, q.lat), X = mx(x), Y = my(y), s = q.s; g.textAlign = s === 'l' ? 'right' : s === 'r' ? 'left' : 'center'; const X2 = X + (s === 'l' ? -12 : s === 'r' ? 12 : 0), Y2 = Y + (s === 't' ? -16 : s === 'b' ? 16 : 0); g.strokeText(q.n, X2, Y2); g.fillText(q.n, X2, Y2); }); g.globalAlpha = 1; }
    });
    return () => { dead = true; off(); };
  }, []);
  return (
    <section ref={ref} className="mor"><div className="mor-pin">
      <canvas ref={cv} className="mor-cv" aria-hidden="true" />
      <div className="wrap mor-in">
        <div ref={head} className="mor-h"><Words as="h1" text={t.h1} className="d1" /><p className="lead">{t.lead}</p></div>
        <ol ref={list} className="mor-l">{t.morph.map((m) => <li key={m.title}><h2 className="d2">{m.title}</h2><p>{m.text}</p></li>)}</ol>
        <p ref={note} className="mor-n">{t.note}</p>
      </div>
    </div></section>
  );
}

function Jorge() {
  const t = useContent().about.jorge, ref = useRef<HTMLElement>(null), q = useRef<HTMLParagraphElement>(null);
  useHours(ref, 0, 0, [[0, 28], [0.16, 30.7], [0.32, 32.3], [1, 33.4]]);
  useProgress(ref, (p) => q.current!.style.setProperty('--p', String(range(p, 0.12, 0.62))));
  const w = t.quote.split(' ');
  return (
    <section ref={ref} className="jor"><div className="jor-pin wrap">
      <p ref={q} className="lit jor-q">{w.map((x, i) => <span key={i} style={{ '--i': i / w.length } as React.CSSProperties}>{x} </span>)}</p>
      <Rise className="jor-b"><div><b>{t.name}</b><span>{t.role}</span></div><p>{t.text}</p><Btn href={waLink(t.waText)}>{t.cta}</Btn></Rise>
    </div></section>
  );
}

function Values() {
  const t = useContent().about.values, ref = useRef<HTMLElement>(null), pic = useRef<HTMLDivElement>(null);
  const P = ['casa-blanca', 'inversores-dobles', 'terraza-blanca', 'puerto-denia', 'baterias-dobles', 'montgo'];
  useHours(ref, 33.4, 41);
  useEffect(() => { let x = 0, y = 0, on = 0; return onFrame((_, dt) => { const e = pic.current!; if (!e.offsetParent) return; const i = e.dataset.i, b = ref.current!.getBoundingClientRect(), k = 1 - Math.exp(-dt * 9); on += ((i ? 1 : 0) - on) * k; const tx = (pointer.x * 0.5 + 0.5) * innerWidth - b.left, ty = (pointer.y * 0.5 + 0.5) * innerHeight - b.top, dx = tx - x; x += dx * k; y += (ty - y) * k; e.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-56%) scale(${0.6 + on * 0.4}) rotate(${clamp(dx * 0.05, -9, 9)}deg)`; e.style.opacity = String(on); }); }, []);
  return (
    <section ref={ref} className="val"><div className="wrap"><Words text={t.title} className="d2" />
      <dl>{t.items.map(([h, d], i) => <Rise key={h} className="val-i"><div onPointerEnter={() => { pic.current!.dataset.i = String(i); [...pic.current!.children].forEach((c, n) => c.classList.toggle('is-on', n === i)); }} onPointerLeave={() => { pic.current!.dataset.i = ''; }}><dt className="d2">{h}</dt><dd>{d}</dd></div></Rise>)}</dl></div>
      <div ref={pic} className="val-p" aria-hidden="true" data-i="">{P.map((p) => <Foto key={p} id={p} alt="" sizes="320px" />)}</div>
    </section>
  );
}
export default function About() { return <><Morph /><Jorge /><Values /></>; }
