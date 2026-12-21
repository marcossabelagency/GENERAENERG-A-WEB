import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * La casa: maqueta de una casa mediterránea (muros encalados, teja, naya con arcos, piscina y pinos) hecha por código, sin
 * modelos descargados. Devuelve la escena y los «mandos» que mueve HouseScene según la hora.
 */
const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export type House = ReturnType<typeof buildHouse>;

export function buildHouse(low: boolean) {
  const g = new THREE.Group();
  const mats = {
    wall: new THREE.MeshStandardMaterial({ color: '#f3f1ea', roughness: 0.92 }),
    trim: new THREE.MeshStandardMaterial({ color: '#e6dfcf', roughness: 0.9 }),
    tile: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82, side: THREE.DoubleSide }),
    under: new THREE.MeshStandardMaterial({ color: '#8e5239', roughness: 1 }),
    glass: new THREE.MeshStandardMaterial({ color: '#16302b', roughness: 0.12, metalness: 0.2, emissive: '#ffcf7a', emissiveIntensity: 0 }),
    shutter: new THREE.MeshStandardMaterial({ color: '#1c6b4d', roughness: 0.7 }),
    wood: new THREE.MeshStandardMaterial({ color: '#8a5a38', roughness: 0.8 }),
    stone: new THREE.MeshStandardMaterial({ color: '#c9bfa8', roughness: 1 }),
    lawn: new THREE.MeshStandardMaterial({ color: '#7d8f58', roughness: 1 }),
    base: new THREE.MeshStandardMaterial({ color: '#eef1e2', roughness: 0.85 }),
    gravel: new THREE.MeshStandardMaterial({ color: '#d8cdb4', roughness: 1 }),
    white: new THREE.MeshStandardMaterial({ color: '#fbfbf8', roughness: 0.35 }),
    dark: new THREE.MeshStandardMaterial({ color: '#1b2422', roughness: 0.5 }),
    pine: new THREE.MeshStandardMaterial({ color: '#456a3c', roughness: 1, flatShading: false }),
    palm: new THREE.MeshStandardMaterial({ color: '#5f8240', roughness: 0.85, side: THREE.DoubleSide }),
    trunk: new THREE.MeshStandardMaterial({ color: '#8b6f55', roughness: 1 }),
    metal: new THREE.MeshStandardMaterial({ color: '#cfd6d3', roughness: 0.35, metalness: 0.75 }),
  };
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; g.add(o); return o; };
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, r = 0.05) => add(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z);

  // ── Peana ──
  const plate = (r: number, h: number, bev: number) => { const s = new THREE.Shape(); const n = 5; const w = r * 1.18, d = r * 0.86; for (let i = 0; i <= 96; i++) { const a = (i / 96) * Math.PI * 2, c = Math.cos(a), k = Math.sin(a); const x = Math.sign(c) * Math.pow(Math.abs(c), 2 / n * 1.25) * w, y = Math.sign(k) * Math.pow(Math.abs(k), 2 / n * 1.25) * d; if (i) s.lineTo(x, y); else s.moveTo(x, y); } const e = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 4, curveSegments: 12 }); e.rotateX(-Math.PI / 2); return e; };
  add(plate(12.6, 0.5, 0.12), mats.base, 0, -0.86, 0);
  add(plate(12.25, 0.1, 0.06), mats.lawn, 0, -0.16, 0, false);

  // terraza, camino y bordes
  box(12.6, 0.1, 4.6, mats.gravel, -0.6, 0, 5.1, 0.03);
  box(6.6, 0.06, 13, mats.stone, 6.1, 0, 3.4, 0.02);
  for (let i = 0; i < 5; i++) box(1.05, 0.07, 0.62, mats.stone, -9.2 + i * 0.12, 0, 7.4 - i * 1.05, 0.04);

  // ── Piscina ──
  const pool = new THREE.Group(); pool.position.set(-3.4, 0, 8.35); g.add(pool);
  const rim = new THREE.Shape(); rim.absellipse; const rr = (s: THREE.Shape | THREE.Path, w: number, h: number, r: number) => { s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); };
  rr(rim, 3.6, 1.75, 0.5); const hole = new THREE.Path(); rr(hole, 3.2, 1.35, 0.35); rim.holes.push(hole);
  const rimG = new THREE.ExtrudeGeometry(rim, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }); rimG.rotateX(-Math.PI / 2);
  const rimM = new THREE.Mesh(rimG, mats.white); rimM.receiveShadow = true; pool.add(rimM);
  const water = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, day: { value: 1 }, sky: { value: new THREE.Color('#cfeee0') } },
    vertexShader: 'varying vec2 u;void main(){u=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform float t,day;uniform vec3 sky;
      float w(vec2 p){float s=0.;for(int i=0;i<5;i++){float a=float(i)*1.9;p+=.35*vec2(sin(p.y*1.7+t*.7+a),cos(p.x*1.5-t*.6+a));s+=1./max(.08,abs(sin(p.x*1.6+a)+cos(p.y*1.8-a)));}return s*.055;}
      void main(){float c=w(u*1.5);vec3 d=mix(vec3(.02,.16,.17),vec3(.10,.62,.66),day);vec3 k=d+c*mix(vec3(.10,.22,.16),vec3(.30,.42,.36),day)*.55;k=mix(k,sky,.12);
      // focos de la piscina de noche
      k+=(1.-day)*vec3(.12,.62,.52)*(exp(-length(u-vec2(-2.6,0.))*.8)+exp(-length(u-vec2(2.6,0.))*.8))*(.8+c*.4);
      gl_FragColor=vec4(k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
  });
  const wg = new THREE.PlaneGeometry(6.6, 2.9); wg.rotateX(-Math.PI / 2); const wm = new THREE.Mesh(wg, water); wm.position.y = 0.05; pool.add(wm);
  // dos tumbonas
  for (const x of [1.9, 3.1]) { const l = new THREE.Group(); l.position.set(x + 0.4, 0.1, 5.9); l.rotation.y = 0.12; const a = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.09, 1.3, 2, 0.04), mats.white); a.position.y = 0.26; const b = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.09, 0.72, 2, 0.04), mats.white); b.position.set(0, 0.44, -0.86); b.rotation.x = 0.62; a.castShadow = b.castShadow = true; l.add(a, b); g.add(l); }

  // ── Volúmenes ──
  const H = 3.25, W = 9.4, D = 6.4, cx = -1.6;
  box(W, H, D, mats.wall, cx, 0.02, 0, 0.07);
  box(W + 0.06, 0.34, D + 0.06, mats.trim, cx, 0.02, 0, 0.02);
  const ao = (w: number, d: number, x: number, z: number, k: number, y = 0.115) => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d')!; q.filter = 'blur(11px)'; q.fillStyle = `rgba(20,34,22,${k})`; q.fillRect(26, 26, 76, 76); const t = new THREE.CanvasTexture(c); const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.68, d * 1.68), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1; g.add(m); };
  ao(W, D + 2, cx, 0.9, 0.62); ao(5, 6, cx + W / 2 + 2.4, 0.2, 0.3); ao(2, 4.3, cx + W / 2 + 2.95, 1.75, 0.75, 0.12);
  const slope = 0.33, over = 0.55, half = D / 2 + over, rise = half * Math.tan(slope), len = half / Math.cos(slope);
  // hastiales
  const tri = new THREE.Shape(); tri.moveTo(-D / 2, 0); tri.lineTo(D / 2, 0); tri.lineTo(0, (D / 2) * Math.tan(slope)); tri.closePath();
  for (const s of [-1, 1]) { const e = new THREE.ExtrudeGeometry(tri, { depth: 0.24, bevelEnabled: false }); e.rotateY(Math.PI / 2); add(e, mats.wall, cx + s * (W / 2 - 0.12) - 0.12, H, 0); }

  // ── Teja: media caña con la boca más ancha, repetida pieza a pieza ──
  const tileGeo = (L: number, r1: number, r2: number) => { const c = new THREE.CylinderGeometry(r1, r2, L, low ? 5 : 7, 1, true, -Math.PI / 2, Math.PI); c.rotateX(Math.PI / 2); return c; };
  const roof = (w: number, slopeLen: number, ang: number, origin: THREE.Vector3, ry: number) => {
    const grp = new THREE.Group(); grp.position.copy(origin); grp.rotation.y = ry; g.add(grp);
    const inc = new THREE.Group(); inc.rotation.x = ang; grp.add(inc);
    const step = 0.235, L = 0.52, vis = 0.42, cols = Math.floor(w / step), rows = Math.ceil(slopeLen / vis);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, slopeLen), mats.under); slab.position.set(0, -0.09, slopeLen / 2); slab.castShadow = slab.receiveShadow = true; inc.add(slab);
    const im = new THREE.InstancedMesh(tileGeo(L, 0.088, 0.118), mats.tile, cols * rows * 2); im.castShadow = im.receiveShadow = true;
    const d = new THREE.Object3D(), c = new THREE.Color(); let n = 0;
    const tones = ['#c9764f', '#d58a5f', '#bd6a47', '#dba277', '#b8613f', '#cf8158'];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) for (let k = 0; k < 2; k++) {
      const x = -w / 2 + step * (i + 0.5) + (k ? step / 2 : 0); if (k && i === cols - 1) continue;
      d.position.set(x + (rnd() - 0.5) * 0.008, k ? -0.005 : 0.03 + 0.012, Math.min(slopeLen - 0.2, vis * j + 0.24)); d.rotation.set(0.045, (rnd() - 0.5) * 0.02, k ? Math.PI : 0); d.scale.setScalar(k ? 0.98 : 1); d.updateMatrix();
      im.setMatrixAt(n, d.matrix); c.set(tones[Math.floor(rnd() * tones.length)]).multiplyScalar(k ? 0.6 : 0.93 + rnd() * 0.12); im.setColorAt(n, c); n++;
    }
    im.count = n; inc.add(im);
    return inc;
  };
  const ridgeY = H + rise + 0.06;
  const south = roof(W + 0.7, len, slope, V(cx, ridgeY, 0), 0);
  roof(W + 0.7, len, slope, V(cx, ridgeY, 0), Math.PI);
  const ridge = new THREE.InstancedMesh(tileGeo(0.5, 0.15, 0.18), mats.tile, 24); { const d = new THREE.Object3D(), c = new THREE.Color(); for (let i = 0; i < 24; i++) { d.position.set(cx - W / 2 - 0.12 + i * 0.42, ridgeY + 0.04, 0); d.rotation.set(0, Math.PI / 2, 0); d.updateMatrix(); ridge.setMatrixAt(i, d.matrix); ridge.setColorAt(i, c.set('#c9764f').multiplyScalar(0.92 + rnd() * 0.16)); } } ridge.castShadow = true; g.add(ridge);

  // chimenea
  box(0.8, 1.5, 0.62, mats.wall, cx - 3.2, ridgeY - 0.75, -1.2, 0.03); box(1, 0.1, 0.82, mats.trim, cx - 3.2, ridgeY + 0.75, -1.2, 0.02);
  for (const x of [-0.27, 0, 0.27]) box(0.12, 0.24, 0.5, mats.under, cx - 3.2 + x, ridgeY + 0.85, -1.2, 0); box(0.92, 0.09, 0.74, mats.under, cx - 3.2, ridgeY + 1.09, -1.2, 0.02);

  // ── Naya con arcos (porche) ──
  const nW = 5.4, nD = 2.1, nH = 2.75, nx = cx - 1.7, nz = D / 2 + nD;
  const arc = new THREE.Shape(); arc.moveTo(-nW / 2, 0); arc.lineTo(nW / 2, 0); arc.lineTo(nW / 2, nH); arc.lineTo(-nW / 2, nH); arc.closePath();
  for (let i = 0; i < 3; i++) { const p = new THREE.Path(), a = 0.68, x = -nW / 2 + 0.92 + i * 1.78; p.moveTo(x - a, 0); p.lineTo(x - a, 1.45); p.absarc(x, 1.45, a, Math.PI, 0, true); p.lineTo(x + a, 0); p.closePath(); arc.holes.push(p); }
  const ag = new THREE.ExtrudeGeometry(arc, { depth: 0.26, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 20 }); add(ag, mats.wall, nx, 0.1, nz - 0.26);
  for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(nD, 0); sh.lineTo(nD, nH); sh.lineTo(0, nH); sh.closePath(); const p = new THREE.Path(); p.moveTo(0.35, 0); p.lineTo(0.35, 1.45); p.absarc(1, 1.45, 0.65, Math.PI, 0, true); p.lineTo(1.65, 0); p.closePath(); sh.holes.push(p); const e = new THREE.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: false, curveSegments: 16 }); e.rotateY(-Math.PI / 2); add(e, mats.wall, nx + s * (nW / 2 - 0.12) + 0.12, 0.1, D / 2); }
  const nSl = 0.2; roof(nW + 0.5, (nD + 0.42) / Math.cos(nSl), nSl, V(nx, nH + 0.1 + (nD + 0.05) * Math.tan(nSl), D / 2 - 0.02), 0);
  // ventanas y puerta del porche
  const windows: THREE.Mesh[] = [];
  const win = (w: number, h: number, x: number, y: number, z: number, ry = 0, shut = true) => {
    const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; g.add(q);
    const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.08), mats.trim); f.receiveShadow = true;
    const gl = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), mats.glass); gl.position.z = 0.035; windows.push(gl);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.06), mats.white), b2 = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.06), mats.white); b1.position.z = b2.position.z = 0.05; q.add(f, gl, b1, b2);
    if (shut) for (const s of [-1, 1]) { const p = new THREE.Mesh(new RoundedBoxGeometry(w / 2 + 0.04, h + 0.1, 0.06, 1, 0.015), mats.shutter); p.position.set(s * (w * 0.75 + 0.14), 0, 0.05); p.rotation.y = -s * 0.1; p.castShadow = true; q.add(p); for (let i = 0; i < 6; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(w / 2 - 0.08, 0.025, 0.02), mats.dark); l.position.set(0, -h / 2 + (i + 0.7) * (h / 6.4), 0.035); p.add(l); } }
  };
  win(1.5, 2.1, nx - 1.3, 1.2, D / 2 + 0.03, 0, false); win(1.5, 2.1, nx + 1.2, 1.2, D / 2 + 0.03, 0, false);
  win(1.05, 1.25, cx + 2.35, 1.75, D / 2 + 0.03); win(0.9, 1.1, cx - W / 2 - 0.03, 1.75, -0.6, -Math.PI / 2); win(1, 1.2, cx - 2.4, 1.8, -D / 2 - 0.03, Math.PI); win(1, 1.2, cx + 1.4, 1.8, -D / 2 - 0.03, Math.PI);

  // ── Garaje abierto con cubierta plana: aquí viven inversor, batería y cargador ──
  const gx = cx + W / 2, gW = 5.2, gD = 6.2, gz = 0.1;
  box(gW, 0.26, gD, mats.wall, gx + gW / 2 - 0.05, 2.72, gz, 0.05); box(gW + 0.06, 0.1, gD + 0.06, mats.trim, gx + gW / 2 - 0.05, 2.97, gz, 0.03);
  for (const z of [-2.75, 2.75]) box(0.32, 2.72, 0.32, mats.wall, gx + gW - 0.32, 0.02, gz + z, 0.04);
  box(gW - 0.3, 2.7, 0.2, mats.wall, gx + gW / 2 - 0.1, 0.02, gz - gD / 2 + 0.2, 0.03);
  const wx = gx + 0.02; // pared técnica (mira a +x)
  const inverter = box(0.2, 0.62, 0.66, mats.white, wx + 0.12, 1.5, -1.05, 0.09); void inverter;
  const led = (y: number, z: number, w: number, h: number, x: number) => { const m = new THREE.MeshStandardMaterial({ color: '#0d2019', emissive: '#c7dc20', emissiveIntensity: 1.5, roughness: 0.4 }); const o = new THREE.Mesh(new RoundedBoxGeometry(0.02, h, w, 1, 0.008), m); o.position.set(x, y, z); g.add(o); return m; };
  const invLed = led(1.84, -1.05, 0.22, 0.05, wx + 0.225);
  const batt = new THREE.Group(); batt.position.set(wx + 0.24, 0.08, -2.05); g.add(batt);
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new RoundedBoxGeometry(0.42, i === 3 ? 0.3 : 0.44, 0.86, 2, 0.05), mats.white); m.position.y = 0.22 + i * 0.45 - (i === 3 ? 0.07 : 0); m.castShadow = m.receiveShadow = true; batt.add(m); }
  const cells: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 9; i++) cells.push(led(0.2 + i * 0.14, -2.05, 0.5, 0.085, wx + 0.455));
  // cargador
  const chg = box(0.16, 0.5, 0.34, mats.dark, wx + 0.1, 1.2, 1.85, 0.06); void chg;
  const chgLed = led(1.56, 1.85, 0.16, 0.03, wx + 0.185);

  // ── Coche ──
  const car = new THREE.Group(); car.position.set(gx + 2.95, 0.06, 1.75); car.rotation.y = Math.PI / 2; g.add(car);
  const bodyM = new THREE.MeshPhysicalMaterial({ color: '#0f5f49', roughness: 0.3, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1 });
  const ext = (sh: THREE.Shape, depth: number, bev: number, m: THREE.Material, y = 0) => { const e = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev * 1.3, bevelSegments: 6, curveSegments: 24 }); e.translate(0, y, -depth / 2); const o = new THREE.Mesh(e, m); o.castShadow = o.receiveShadow = true; car.add(o); return o; };
  const lower = new THREE.Shape(); lower.moveTo(-2.02, 0.34); lower.bezierCurveTo(-2.16, 0.5, -2.14, 0.72, -2, 0.78); lower.bezierCurveTo(-1.6, 0.92, -1.2, 0.93, -0.9, 0.94); lower.lineTo(1.5, 0.98); lower.bezierCurveTo(1.9, 0.98, 2.08, 0.92, 2.1, 0.8); lower.bezierCurveTo(2.14, 0.6, 2.1, 0.44, 2.02, 0.34); lower.lineTo(1.74, 0.3); lower.absarc(1.32, 0.32, 0.42, 0, Math.PI, false); lower.lineTo(-0.9, 0.24); lower.absarc(-1.32, 0.32, 0.42, 0, Math.PI, false); lower.closePath(); ext(lower, 1.42, 0.11, bodyM);
  const carGlassM = new THREE.MeshPhysicalMaterial({ color: '#0b1413', roughness: 0.06, metalness: 0.2, clearcoat: 1 });
  const cab = new THREE.Shape(); cab.moveTo(-1.02, 0.95); cab.bezierCurveTo(-0.6, 1.24, -0.3, 1.42, 0.2, 1.43); cab.bezierCurveTo(0.85, 1.43, 1.25, 1.25, 1.74, 1.0); cab.closePath(); ext(cab, 1.12, 0.1, carGlassM);
  const top2 = new THREE.Shape(); top2.moveTo(-0.34, 1.37); top2.bezierCurveTo(-0.1, 1.46, 0.1, 1.475, 0.3, 1.475); top2.bezierCurveTo(0.8, 1.47, 1.2, 1.33, 1.72, 1.06); top2.lineTo(1.7, 1.02); top2.bezierCurveTo(1.2, 1.28, 0.8, 1.42, 0.3, 1.43); top2.bezierCurveTo(0.1, 1.43, -0.1, 1.42, -0.32, 1.34); top2.closePath(); ext(top2, 1.0, 0.09, bodyM, 0.03);
  for (const x of [-1.3, 1.32]) for (const z of [-0.78, 0.78]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 28), mats.dark); w.rotation.x = Math.PI / 2; w.position.set(x, 0.34, z); w.castShadow = true; const h = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.26, 10), mats.metal); h.rotation.x = Math.PI / 2; h.position.copy(w.position); car.add(w, h); }
  const lampM = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff3c4', emissiveIntensity: 0.2 }); for (const z of [-0.58, 0.58]) { const l = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.07, 0.42, 2, 0.02), lampM); l.position.set(-2.13, 0.7, z); car.add(l); }

  // ── Placas: 2 filas × 6 sobre el faldón sur ──
  const cellTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 448; const x = c.getContext('2d')!; const gr = x.createLinearGradient(0, 0, 256, 448); gr.addColorStop(0, '#101a44'); gr.addColorStop(1, '#0a1130'); x.fillStyle = gr; x.fillRect(0, 0, 256, 448); x.strokeStyle = 'rgba(205,220,240,.62)'; x.lineWidth = 1.6; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo((i * 256) / 6, 0); x.lineTo((i * 256) / 6, 448); x.stroke(); } for (let i = 1; i < 12; i++) { x.beginPath(); x.moveTo(0, (i * 448) / 12); x.lineTo(256, (i * 448) / 12); x.stroke(); } x.strokeStyle = 'rgba(205,220,240,.16)'; x.lineWidth = 0.8; for (let i = 0; i < 30; i++) { x.beginPath(); x.moveTo((i * 256) / 30, 0); x.lineTo((i * 256) / 30, 448); x.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
  const panels: { o: THREE.Group; m: THREE.MeshPhysicalMaterial; y: number }[] = [];
  const pw = 1.06, pl = 1.62;
  for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) {
    const m = new THREE.MeshPhysicalMaterial({ map: cellTex, roughness: 0.16, metalness: 0.15, clearcoat: 0.6, clearcoatRoughness: 0.08, emissive: '#b6cc00', emissiveMap: cellTex, emissiveIntensity: 0, envMapIntensity: 0.75 });
    const o = new THREE.Group(); const f = new THREE.Mesh(new RoundedBoxGeometry(pw, 0.05, pl, 1, 0.012), mats.metal); f.castShadow = f.receiveShadow = true; const p = new THREE.Mesh(new THREE.PlaneGeometry(pw - 0.06, pl - 0.06), m); p.rotation.x = -Math.PI / 2; p.position.y = 0.0275; p.receiveShadow = true; o.add(f, p);
    o.position.set((i - 3) * (pw + 0.035) + 0.35, 0.24, 0.42 + pl / 2 + r * (pl + 0.04)); south.add(o); panels.push({ o, m, y: 0.24 });
  }
  for (let r = 0; r < 4; r++) { const rail = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.05, 0.05), mats.metal); rail.position.set(0.35, 0.185, 0.8 + r * 0.86); south.add(rail); }

  // ── Vegetación ──
  const blob = (n: number, r: number) => { const gs: THREE.BufferGeometry[] = []; for (let i = 0; i < n; i++) { const a = rnd() * 6.28, d = Math.sqrt(rnd()) * r, s = r * (0.34 + rnd() * 0.28); let b: THREE.BufferGeometry = new THREE.IcosahedronGeometry(s, low ? 2 : 3); b.deleteAttribute('uv'); b.deleteAttribute('normal'); b = mergeVertices(b, 1e-3); const p = b.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), q = 1 + 0.07 * Math.sin((x / s) * 5 + i) * Math.cos((z / s) * 6 + i) + 0.05 * Math.sin((y / s) * 9 + i * 2) * Math.sin((x / s) * 8); p.setXYZ(k, x * q, y * q, z * q); } b.computeVertexNormals(); b.scale(1, 0.68, 1); b.translate(Math.cos(a) * d, (r - d) * 0.34 + rnd() * 0.12, Math.sin(a) * d); gs.push(b); } return mergeGeometries(gs)!; };
  const pine = (x: number, z: number, h: number, r: number) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.17, h, 7), mats.trunk); t.position.set(x, h / 2, z); t.rotation.z = (rnd() - 0.5) * 0.14; t.castShadow = true; g.add(t); const c = add(blob(15, r), mats.pine, x, h - 0.15, z); c.rotation.y = rnd() * 6; };
  pine(-9.6, -5.2, 4.7, 2.1); pine(-11.9, -0.6, 3.6, 1.6); pine(4.2, -7.3, 4.2, 1.9); pine(11.8, -5.6, 3.7, 1.7);
  const cyp = (x: number, z: number, h: number) => { const c = new THREE.ConeGeometry(0.5, h, 18, 16); const p = c.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h + 0.5, k = 1 + 0.05 * Math.sin(i * 7.3), b = Math.sin(Math.min(1, y * 1.5 + 0.25) * Math.PI * 0.62); p.setX(i, p.getX(i) * k * (0.55 + b * 0.6)); p.setZ(i, p.getZ(i) * k * (0.55 + b * 0.6)); } c.computeVertexNormals(); add(c, mats.pine, x, h / 2, z); };
  cyp(-7.7, 3.5, 3.5); cyp(-3.9, -7, 3.7); cyp(-2.5, -7.3, 3.2);
  const palm = (x: number, z: number, h: number) => {
    const p = new THREE.Group(); p.position.set(x, 0, z); g.add(p); const cv = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.12, h * 0.4, 0.05), V(0.05, h * 0.75, 0.12), V(0.18, h, 0.1)]); const t = new THREE.Mesh(new THREE.TubeGeometry(cv, 14, 0.17, 8), mats.trunk); t.castShadow = true; p.add(t);
    const leaf = new THREE.PlaneGeometry(0.62, 2.3, 6, 12); const a = leaf.attributes.position; for (let i = 0; i < a.count; i++) { const lx = a.getX(i), u = (a.getY(i) + 1.15) / 2.3; const wv = Math.sin(Math.min(1, u * 1.15 + 0.06) * Math.PI) * (0.78 + 0.22 * Math.sin(u * 60)); a.setXYZ(i, lx * wv, 0.72 * Math.sin(u * 2.3) - u * u * 1.35 - Math.abs(lx * wv) * 0.6, u * 2.05); } leaf.computeVertexNormals();
    const im = new THREE.InstancedMesh(leaf, mats.palm, 26); im.castShadow = true; const d = new THREE.Object3D(); for (let i = 0; i < 26; i++) { d.position.set(0.18, h, 0.1); d.rotation.set(-0.5 + (i % 3) * 0.42 + rnd() * 0.2, (i / 26) * Math.PI * 2 * 3 + rnd() * 0.3, 0, 'YXZ'); d.scale.setScalar(0.85 + rnd() * 0.35); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } p.add(im); return im;
  };
  const palms = [palm(-10.6, 6.6, 5), palm(-6.9, -4.3, 6.4), palm(9.6, -6.2, 6.9)];
  const bush = (x: number, z: number, r: number) => add(blob(6, r), mats.pine, x, r * 0.25, z);
  [[2.9, 3.9, 0.5], [-7, 4.6, 0.45], [-6.9, 1.8, 0.55], [-6.8, -1.8, 0.5], [5, 8.8, 0.6], [6, 9.3, 0.45], [12.9, 1.6, 0.6], [13, 3.1, 0.5], [-11.8, 4.4, 0.7], [1.6, -5, 0.55], [-11, 6.6, 0.5]].forEach(([x, z, r]) => bush(x, z, r));

  // ── Recorridos de la energía ──
  const flowMat = (color: string) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.NormalBlending, uniforms: { t: { value: 0 }, on: { value: 0 }, c: { value: new THREE.Color(color) }, len: { value: 1 }, glow: { value: 0 } },
    vertexShader: 'varying float u;varying vec3 n,v;void main(){u=uv.x;n=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);v=-m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: `varying float u;varying vec3 n,v;uniform float t,on,len,glow;uniform vec3 c;void main(){float d=u*len;float p=fract(d*.55-t*.9);float k=smoothstep(.0,.55,p)*smoothstep(1.,.86,p);float e=smoothstep(0.,.04,u)*smoothstep(1.,.96,u);
      float f=glow>.5?pow(max(0.,dot(normalize(n),normalize(v))),3.)*.3:1.;float a=on*e*(.28+k)*f;if(a<.01)discard;gl_FragColor=vec4(mix(c,vec3(1.,1.,.8),glow>.5?0.:k*.55),min(1.,a));}`,
  });
  const flow = (pts: THREE.Vector3[], color = '#c4dc12') => { const cv = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.12); const m = flowMat(color), hl = flowMat(color); hl.uniforms.glow.value = 1; hl.uniforms.len.value = m.uniforms.len.value = cv.getLength(); const a = new THREE.Mesh(new THREE.TubeGeometry(cv, 90, 0.035, 6), m), b = new THREE.Mesh(new THREE.TubeGeometry(cv, 90, 0.17, 8), hl); a.renderOrder = 5; b.renderOrder = 4; g.add(a, b); return (on: number, t: number) => { a.visible = b.visible = on > 0.01; m.uniforms.on.value = hl.uniforms.on.value = on; m.uniforms.t.value = hl.uniforms.t.value = t; }; };
  const eave = V(cx + 4.55, H + 0.25, 2.2), X = wx + 0.3;
  const flows = {
    roof: flow([V(cx - 3.2, H + rise * 0.62 + 0.25, 1.45), V(cx + 0.2, H + rise * 0.62 + 0.25, 1.45), V(cx + 4.4, H + rise * 0.62 + 0.2, 1.45), V(gx + 0.25, 3.3, 1.45), V(X + 0.05, 2.6, 0.2), V(X, 2.3, -0.95), V(X, 1.95, -1.05)]),
    batt: flow([V(X, 1.5, -1.05), V(X, 1.2, -1.08), V(X + 0.05, 1.0, -1.3), V(X + 0.16, 1.0, -1.75)]),
    car: flow([V(X, 1.5, -1), V(X, 0.95, -0.7), V(X, 0.8, 0.9), V(X, 1.2, 1.7), V(X + 0.12, 1.42, 1.8), V(X + 0.4, 0.7, 2), V(gx + 1.5, 0.5, 2.4), V(gx + 2.06, 0.88, 2.9)]),
    home: flow([V(X, 1.95, -1.05), V(X + 0.02, 2.4, -0.4), V(X, 2.45, 1.6), V(gx + 0.2, 2.45, 3.3), V(cx + 3.5, 2.62, 3.42), V(cx + 2.4, 2.6, 3.42), V(cx + 2.35, 2.35, 3.42)], '#ffd36b'),
    out: flow([V(X, 1.95, -1), V(X, 2.45, 0.6), V(gx + 0.2, 2.5, 3.32), V(cx + 3.4, 2.55, 3.42), V(cx + 2.35, 2.4, 3.42)]),
  };
  void eave;

  // luces de la noche
  const night = [new THREE.PointLight('#ffc477', 0, 9, 1.6), new THREE.PointLight('#ffc477', 0, 8, 1.6), new THREE.PointLight('#ffdca0', 0, 7, 1.7)];
  night[0].position.set(nx, 2, D / 2 + 1.05); night[1].position.set(gx + 2.4, 2.4, 0.6); night[2].position.set(cx + 2.35, 1.7, D / 2 + 1.1); night.forEach((l) => g.add(l));
  const poolL = new THREE.PointLight('#4fe0c0', 0, 7, 1.8); poolL.position.set(-3.4, 0.6, 8.35); g.add(poolL);

  return {
    group: g, mats, panels, cells, invLed, chgLed, lampM, water, flows, night, poolL, palms,
    anchors: { panels: V(cx + 1.6, ridgeY + 0.15, 1.2), inverter: V(wx + 0.25, 2.15, -1.05), battery: V(wx + 0.45, 1.75, -2.05), charger: V(wx + 0.2, 1.75, 1.85) },
  };
}
