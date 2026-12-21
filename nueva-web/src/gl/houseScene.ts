import * as THREE from 'three';
import { buildHouse } from './house';
import { skyAt } from './palette';
import { clamp, mix, range, smooth, ease } from '../lib/scroll';

/** Escena de la casa: luz según la hora, cámara según el scroll y energía según lo que toca en cada momento. */
export type Frame = { p: number; hour: number; t: number; w: number; h: number; px: number; py: number; tall: boolean };
export type Labels = Record<'panels' | 'inverter' | 'battery' | 'charger', { x: number; y: number; on: number }>;

const CAM: { p: number; pos: [number, number, number]; at: [number, number, number]; fov: number }[] = [
  { p: 0, pos: [15, 13, 25], at: [0.4, 0.6, 1.2], fov: 32 },
  { p: 0.13, pos: [7.5, 13.5, 18], at: [-0.2, 2.4, 1.2], fov: 31 },
  { p: 0.27, pos: [5.4, 12.6, 17], at: [-0.2, 2.5, 1.2], fov: 31 },
  { p: 0.37, pos: [13.4, 5, 16.4], at: [4.5, 1.9, 1], fov: 30 },
  { p: 0.5, pos: [12.4, 3.9, 14.6], at: [4.5, 1.7, 0.8], fov: 30 },
  { p: 0.59, pos: [7.7, 1.95, -1.2], at: [3.2, 1.25, -1.5], fov: 40 },
  { p: 0.71, pos: [7.4, 1.75, -1.75], at: [3.2, 1.25, -1.55], fov: 40 },
  { p: 0.83, pos: [9.5, 8, 25], at: [0.1, 1.9, 1.6], fov: 32 },
  { p: 1, pos: [2.6, 5.6, 26], at: [-0.2, 4.1, 1.8], fov: 32 },
];

const pausa = () => new Promise<void>((ok) => setTimeout(ok, 24)); // deja respirar al navegador entre trozo y trozo
export async function createHouseScene(canvas: HTMLCanvasElement, low: boolean) {
  const T0 = performance.now(), mark = (n: string) => { if (import.meta.env.DEV) console.debug('[casa]', n, Math.round(performance.now() - T0)); };
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.02;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.5, 90);
  mark('r'); await pausa(); const H = buildHouse(low); scene.add(H.group); mark('casa'); await pausa();

  // entorno: cielo verde pálido arriba y suelo cálido, para los reflejos de placas, coche y cristales
  const envS = new THREE.Scene(); envS.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float y=p.y;vec3 c=mix(vec3(.95,.97,.86),vec3(.42,.68,.62),smoothstep(.02,.8,y));c=mix(vec3(.46,.44,.30),c,smoothstep(-.12,.04,y));c+=vec3(3.2,3.,2.3)*smoothstep(.93,.985,dot(p,normalize(vec3(.7,.55,.5))));c+=vec3(1.1)*smoothstep(.9,.96,dot(p,normalize(vec3(-.75,.5,-.4))));gl_FragColor=vec4(c,1.);}' })));
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(envS, 0.02).texture; pm.dispose(); mark('env'); await pausa();

  const sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.setScalar(low ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 14, bottom: -14, near: 1, far: 60 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; sun.shadow.radius = 2.2;
  const hemi = new THREE.HemisphereLight('#fff', '#8e9a62', 1); scene.add(sun, sun.target, hemi);
  const fill = new THREE.DirectionalLight('#cfe6dc', 0.35); fill.position.set(-10, 6, 12); scene.add(fill);

  const A = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3(), T = new THREE.Vector3(), col = new THREE.Color(), col2 = new THREE.Color();
  const noon = new THREE.Color('#fffaf0'), gold = new THREE.Color('#ffbe6b'), moon = new THREE.Color('#b9c4cf');
  let W = 0, HH = 0, lastSh = NaN, curP = -1;
  const L: Labels = { panels: { x: 0, y: 0, on: 0 }, inverter: { x: 0, y: 0, on: 0 }, battery: { x: 0, y: 0, on: 0 }, charger: { x: 0, y: 0, on: 0 } };

  function frame(f: Frame) {
    if (f.w !== W || f.h !== HH) { W = f.w; HH = f.h; r.setPixelRatio(Math.min(devicePixelRatio || 1, low ? 1.5 : W > 1700 ? 1.25 : 1.75)); r.setSize(W, HH, false); cam.aspect = W / HH; }
    const p = f.p, h = f.hour;
    // ── cámara ──
    let i = 0; while (i < CAM.length - 2 && p > CAM[i + 1].p) i++;
    const a = CAM[i], b = CAM[i + 1], k = smooth(p, a.p, b.p);
    P.fromArray(a.pos).lerp(A.fromArray(b.pos), k); T.fromArray(a.at).lerp(B.fromArray(b.at), k);
    // en móvil la cámara se aleja para que quepa a lo ancho
    const back = f.tall ? mix(1.95, 1.5, smooth(p, 0.28, 0.4) * (1 - smooth(p, 0.7, 0.82))) : 1;
    P.sub(T).multiplyScalar(back); P.applyAxisAngle(A.set(0, 1, 0), -f.px * 0.05 + Math.sin(f.t * 0.12) * 0.012); P.y += f.py * -0.35; P.add(T);
    cam.position.copy(P); cam.fov = mix(a.fov, b.fov, k); cam.lookAt(T);
    // el texto va a la izquierda (o abajo en móvil): la casa se aparta
    if (f.tall) cam.setViewOffset(W, HH, 0, HH * mix(0.15, 0.06, smooth(p, 0.52, 0.6) * (1 - smooth(p, 0.72, 0.8))), W, HH); else cam.setViewOffset(W, HH, -W * mix(0.21, 0, smooth(p, 0.92, 0.99)), 0, W, HH);
    cam.updateProjectionMatrix();

    // ── luz ──
    const day = smooth(h, 6.8, 8.6) * (1 - smooth(h, 18.3, 20.4)), dusk = smooth(h, 16.8, 19.2), late = range(h, 12.5, 20);
    const s = skyAt(h);
    const elev = mix(1.02, 0.09, Math.pow(late, 1.15)), az = mix(0.32, 1.12, late);
    if (day > 0.03) { sun.position.set(Math.sin(az) * Math.cos(elev), Math.sin(elev), Math.cos(az) * Math.cos(elev)).multiplyScalar(30); sun.color.copy(noon).lerp(gold, dusk); sun.intensity = mix(0, 3.4, smooth(day, 0.03, 0.8)); }
    else { sun.position.set(-11, 17, 14); sun.color.copy(moon); sun.intensity = 0.36 * smooth(h, 20.4, 21.6); }
    hemi.color.setRGB(s.mid[0], s.mid[1], s.mid[2], THREE.SRGBColorSpace).lerp(col.set('#ffffff'), mix(0.12, 0.35, day)).lerp(col.set('#8f9a94'), (1 - day) * 0.5); hemi.groundColor.set('#8d8a78'); hemi.intensity = mix(0.45, 0.62, day);
    fill.intensity = mix(0.1, 0.22, day); scene.environmentIntensity = mix(0.08, 0.34, day);
    const shKey = Math.round(sun.position.x * 14) + Math.round(sun.position.y * 14) * 1000 + (p < 0.16 ? p * 1e6 : 0);
    if (shKey !== lastSh) { lastSh = shKey; r.shadowMap.needsUpdate = true; }

    // ── placas: se posan una a una y luego producen ──
    if (p !== curP || p < 0.2) H.panels.forEach((q, n) => { const t0 = 0.012 + n * 0.0072, e = ease(range(p, t0, t0 + 0.035)); q.o.position.y = q.y + (1 - e) * 3.4; q.o.rotation.x = (1 - e) * -0.35; q.o.scale.setScalar(Math.max(0.001, smooth(e, 0, 0.3))); });
    const making = day * smooth(p, 0.12, 0.17);
    const glare = mix(0.75, 0.16, smooth(p, 0.28, 0.36) * (1 - smooth(p, 0.74, 0.8))); H.panels.forEach((q, n) => { q.m.envMapIntensity = glare; q.m.specularIntensity = q.m.clearcoat = glare * 0.8; q.m.emissiveIntensity = making * (0.1 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(f.t * 1.3 - (n % 7) * 0.75 - Math.floor(n / 7) * 0.5), 6)); });
    curP = p;

    // ── energía ──
    const toCar = smooth(p, 0.33, 0.39) * (1 - smooth(p, 0.54, 0.58)), toBatt = smooth(p, 0.54, 0.6) * (1 - smooth(p, 0.72, 0.76)), night = smooth(p, 0.75, 0.82);
    H.flows.roof(making * smooth(p, 0.14, 0.2), f.t); H.flows.out(smooth(p, 0.17, 0.22) * (1 - smooth(p, 0.55, 0.6)), f.t); H.flows.car(toCar, f.t); H.flows.batt(toBatt, f.t); H.flows.home(night, f.t);
    const charge = mix(0.12, 1, smooth(p, 0.56, 0.71)) - smooth(p, 0.8, 1) * 0.42;
    H.cells.forEach((m, n) => { const lit = clamp(charge * 9 - n); m.emissiveIntensity = lit * (1.35 + (toBatt > 0.5 && lit > 0.02 && lit < 0.99 ? Math.sin(f.t * 6) * 0.5 : 0)); });
    H.invLed.emissiveIntensity = 1 + 0.5 * Math.sin(f.t * 2.4); H.chgLed.emissiveIntensity = toCar > 0.1 ? 1.4 + Math.sin(f.t * 4) : 0.5; H.chgLed.emissive.copy(col.set('#c7dc20')).lerp(col2.set('#ffffff'), 1 - toCar);
    const lamps = smooth(h, 19.1, 20.5);
    H.mats.glass.emissiveIntensity = lamps * 1.25; H.night[0].intensity = lamps * 22; H.night[1].intensity = lamps * 9; H.night[2].intensity = lamps * 6; H.poolL.intensity = lamps * 2.2; H.lampM.emissiveIntensity = 0.15 + lamps * 0.4;
    H.water.uniforms.t.value = f.t; H.water.uniforms.day.value = Math.max(0.05, day); (H.water.uniforms.sky.value as THREE.Color).setRGB(s.hor[0], s.hor[1], s.hor[2]);
    H.palms.forEach((q, n) => { q.rotation.z = Math.sin(f.t * 0.7 + n) * 0.018; });
    r.render(scene, cam);

    // ── etiquetas ──
    const show: Record<keyof Labels, number> = { panels: smooth(p, 0.15, 0.18) * (1 - smooth(p, 0.27, 0.3)), inverter: smooth(p, 0.57, 0.6) * (1 - smooth(p, 0.71, 0.74)), battery: smooth(p, 0.58, 0.61) * (1 - smooth(p, 0.71, 0.74)), charger: smooth(p, 0.38, 0.41) * (1 - smooth(p, 0.5, 0.53)) };
    (Object.keys(L) as (keyof Labels)[]).forEach((n) => { A.copy(H.anchors[n]).project(cam); L[n].x = (A.x * 0.5 + 0.5) * W; L[n].y = (-A.y * 0.5 + 0.5) * HH; L[n].on = show[n]; });
    return L;
  }
  return {
    frame, compile: () => r.compileAsync(scene, cam),
    destroy() { scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); const mm = m.material as THREE.Material | THREE.Material[] | undefined; (Array.isArray(mm) ? mm : mm ? [mm] : []).forEach((x) => x.dispose()); }); scene.environment?.dispose(); r.dispose(); },
  };
}
