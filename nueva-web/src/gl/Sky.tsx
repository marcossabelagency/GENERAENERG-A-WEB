import { useEffect, useRef } from 'react';
import { day } from '../lib/day';
import { onFrame, view, pointer, smooth } from '../lib/scroll';
import { program } from './glsl';
import { skyAt, sunAt } from './palette';

const FRAG = `
uniform vec2 uRes; uniform vec3 uTop,uMid,uHor,uGlow; uniform vec2 uSun; uniform float uH,uStars,uT,uDay,uUp;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes; uv.y=1.-uv.y; float asp=uRes.x/uRes.y;
  // velos muy lentos que rompen el degradado liso
  float veil=fbm(vec2(uv.x*1.6*asp*.6+uT*.012,uv.y*3.2-uT*.006));
  float y=clamp(uv.y/max(.05,uH),0.,1.35);
  y+= (veil-.5)*.16*smoothstep(0.,.5,y);
  vec3 c=mix(uTop,uMid,smoothstep(0.,.62,y));
  c=mix(c,uHor,smoothstep(mix(.56,.42,uDay),1.,y));
  vec2 d=(uv-uSun)*vec2(asp,1.); float r=length(d);
  float up=uUp;
  // halo ancho pegado al horizonte + halo cercano + disco
  float wide=exp(-r*mix(2.,3.4,uDay))*mix(.6,.55,uDay)+exp(-length(d*vec2(.36,1.7))*3.)*.55;
  c=mix(c,uGlow,clamp(wide*up,0.,.92));
  c+=uGlow*exp(-r*7.)*.34*up;
  float disc=smoothstep(.0425,.0395,r);
  c=mix(c,max(c,mix(uGlow,vec3(1.,1.,.94),.8)),disc*smoothstep(0.,.35,up));
  // estrellas
  if(uStars>.01){vec2 g=gl_FragCoord.xy/uRes.y*62.;vec2 id=floor(g);float s=hash(id);vec2 o=fract(g)-.5-(vec2(hash(id+3.1),hash(id+7.7))-.5)*.7;
    float tw=.6+.4*sin(uT*(.6+s*2.)+s*40.);
    c+=vec3(.82,.95,.8)*step(.93,s)*smoothstep(.07,.0,length(o))*tw*uStars*(1.-smoothstep(.35,.95,uv.y/max(.05,uH)))*.85;}
  c+=(hash(gl_FragCoord.xy+fract(uT))-.5)*.018;
  gl_FragColor=vec4(c,1.);
}`;

/** El cielo: fijo detrás de toda la web y nunca se desmonta. Es lo que une las secciones y las páginas. */
export function Sky() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const p = program(cv, FRAG, { alpha: false });
    // sin gráficos 3D: el mismo cielo, en degradado sencillo
    if (!p) { document.documentElement.classList.add('no-gl'); let was = NaN; return onFrame(() => { if (Math.abs(day.hour - was) < 0.02) return; was = day.hour; const s = skyAt(was), c = (v: number[]) => `rgb(${v.map((x) => Math.round(x * 255)).join(' ')})`; document.body.style.background = `linear-gradient(${c(s.top)}, ${c(s.mid)} 55%, ${c(s.hor)}) fixed`; }); }
    let hour = NaN, acc = 0;
    const off = onFrame((t, dt) => {
      // si no cambia la hora, basta con ~20 imágenes por segundo para los velos
      acc += dt;
      const moving = Math.abs(day.hour - hour) > 0.0008 || day.horizonOwner;
      if (!moving && acc < 0.05) return;
      acc = 0; hour = day.hour;
      const k = 0.5 * Math.min(1.5, devicePixelRatio || 1) + 0.12;
      p.size(Math.round(view.w * k), Math.round(view.h * k));
      const s = skyAt(day.hour), sun = sunAt(day.hour);
      const wide = view.w / view.h > 0.9;
      p.set({
        uRes: [cv.width, cv.height], uTop: s.top, uMid: s.mid, uHor: s.hor, uGlow: s.glow, uStars: s.stars, uT: t % 600,
        uH: Math.max(0.05, day.horizon), uDay: smooth(((day.hour % 24) + 24) % 24, 7.2, 9) * (1 - smooth(((day.hour % 24) + 24) % 24, 18, 19.6)), uUp: Math.min(1, Math.max(0, (sun.alt + 0.13) / 0.15)),
        uSun: [(wide ? sun.x : 0.5 + (sun.x - 0.565) * 0.9) + pointer.sx * 0.004, Math.min(day.horizon, 1.02) - sun.alt * Math.min(1, day.horizon) + 0.012],
      });
      p.draw();
    });
    return () => { off(); p.destroy(); };
  }, []);
  return <canvas ref={ref} className="sky" aria-hidden="true" />;
}
