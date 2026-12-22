/** Costa y pueblos de la Marina Alta (aproximado, para dibujar). Coordenadas en longitud y latitud. */
const COSTA: [number, number][] = [[-0.03, 38.892], [0.02, 38.872], [0.06, 38.856], [0.1, 38.846], [0.128, 38.838], [0.142, 38.828], [0.165, 38.815], [0.197, 38.804], [0.192, 38.797], [0.184, 38.79], [0.187, 38.776], [0.2, 38.768], [0.222, 38.757], [0.214, 38.747], [0.234, 38.735], [0.222, 38.727], [0.2, 38.727], [0.196, 38.712], [0.178, 38.7], [0.165, 38.683], [0.142, 38.687], [0.13, 38.68], [0.108, 38.668], [0.09, 38.656], [0.074, 38.648], [0.08, 38.634], [0.072, 38.632], [0.064, 38.643], [0.044, 38.638], [0.022, 38.628], [0.006, 38.63]];
const INTERIOR: [number, number][] = [[-0.012, 38.655], [-0.03, 38.68], [-0.06, 38.7], [-0.11, 38.712], [-0.16, 38.735], [-0.215, 38.76], [-0.235, 38.8], [-0.21, 38.832], [-0.17, 38.85], [-0.13, 38.872], [-0.08, 38.885]];
export const PUEBLOS: { n: string; lon: number; lat: number; s: 'l' | 'r' | 't' | 'b' }[] = [
  { n: 'Dénia', lon: 0.106, lat: 38.838, s: 't' }, { n: 'Xàbia', lon: 0.163, lat: 38.787, s: 'l' }, { n: 'Calp', lon: 0.045, lat: 38.646, s: 'l' }, { n: 'Moraira', lon: 0.134, lat: 38.69, s: 'r' },
  { n: 'Teulada', lon: 0.102, lat: 38.728, s: 'l' }, { n: 'Benissa', lon: 0.048, lat: 38.713, s: 'b' }, { n: 'El Poble Nou', lon: 0.143, lat: 38.734, s: 't' }, { n: 'Gata', lon: 0.085, lat: 38.773, s: 'b' },
  { n: 'Pedreguer', lon: 0.033, lat: 38.794, s: 'l' }, { n: 'Ondara', lon: 0.018, lat: 38.828, s: 'r' }, { n: 'El Verger', lon: 0.006, lat: 38.848, s: 'l' }, { n: 'Orba', lon: -0.066, lat: 38.78, s: 'b' },
  { n: 'Xaló', lon: -0.011, lat: 38.742, s: 'b' }, { n: 'Pego', lon: -0.118, lat: 38.843, s: 'b' }, { n: 'Parcent', lon: -0.066, lat: 38.745, s: 'l' }, { n: 'La Vall de Laguar', lon: -0.12, lat: 38.782, s: 'l' },
];
/** Los 32 municipios, para los datos que leen Google y las IA (zona de trabajo) */
export const MARINA_ALTA = ['Alcalalí', 'Beniarbeig', 'Benidoleig', 'Benigembla', 'Benimeli', 'Benissa', 'Calp', 'Castell de Castells', 'Dénia', 'Gata de Gorgos', 'Llíber', 'Murla', 'Ondara', 'Orba', 'Parcent', 'Pedreguer', 'Pego', 'El Poble Nou de Benitatxell', 'Els Poblets', "El Ràfol d'Almúnia", 'Sagra', 'Sanet i els Negrals', 'Senija', 'Teulada-Moraira', 'Tormos', "La Vall d'Alcalà", "La Vall d'Ebo", 'La Vall de Gallinera', 'La Vall de Laguar', 'El Verger', 'Xàbia', 'Xaló'];
const X0 = -0.235, X1 = 0.234, Y0 = 38.628, Y1 = 38.892, K = Math.cos((38.76 * Math.PI) / 180);
/** proporción ancho/alto del mapa */
export const MAPA = ((X1 - X0) * K) / (Y1 - Y0);
export const enMapa = (lon: number, lat: number): [number, number] => [(lon - X0) / (X1 - X0), 1 - (lat - Y0) / (Y1 - Y0)];
export const COSTA01 = COSTA.map((p) => enMapa(...p));
export const BORDE01 = [...COSTA, ...INTERIOR].map((p) => enMapa(...p));
export const dentro = (x: number, y: number) => { let r = false; for (let i = 0, j = BORDE01.length - 1; i < BORDE01.length; j = i++) { const [a, b] = BORDE01[i], [c, d] = BORDE01[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) r = !r; } return r; };
/** curva suave por los puntos, para el SVG */
export const trazo = (pts: [number, number][], w: number, h: number, cerrar = false) => { const q = pts.map(([x, y]) => [x * w, y * h]); let d = `M${q[0][0].toFixed(1)} ${q[0][1].toFixed(1)}`; for (let i = 1; i < q.length - 1; i++) d += `Q${q[i][0].toFixed(1)} ${q[i][1].toFixed(1)} ${((q[i][0] + q[i + 1][0]) / 2).toFixed(1)} ${((q[i][1] + q[i + 1][1]) / 2).toFixed(1)}`; const z = q[q.length - 1]; return `${d}L${z[0].toFixed(1)} ${z[1].toFixed(1)}${cerrar ? 'Z' : ''}`; };
