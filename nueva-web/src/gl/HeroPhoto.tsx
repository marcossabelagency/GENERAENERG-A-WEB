import { recurso, UNICO } from '../lib/recurso';
import { useEffect, useRef, type RefObject } from 'react';
import { day } from '../lib/day';
import { clamp, mix, onFrame, pointer, smooth, view, reduced } from '../lib/scroll';
import { program } from './glsl';
import { skyAt, sunAt } from './palette';

/**
 * La foto de la portada con luz propia. La foto no lleva cielo (ver scripts/recorte-portada.mjs): detrás está el cielo de la
 * web. El sombreador le cambia la luz según la hora, refleja el sol en el mar y en las placas, enciende las casas de noche y
 * despierta las placas una a una. La matriz H convierte cada punto de la foto en su sitio real sobre las placas.
 */
const FRAG = `
uniform vec2 uRes,uSize,uOff,uSun,uPtr; uniform sampler2D uImg,uZone;
uniform vec3 uTop,uMid,uHor,uGlow; uniform float uDay,uSunI,uWake,uT,uFade,uPulse,uShade;
const mat3 H=mat3(2.6307,5.3231,-1.86242,8.27896,-4.17135,4.05933,-4.14633,2.36566,1.);
const float HZ=.2144;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  vec2 s=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
  vec2 uv=(s-uOff)/uSize;
  if(uv.y<0.||uv.y>1.){gl_FragColor=vec4(0.);return;}
  // profundidad aproximada: lo de abajo está cerca, el horizonte lejos
  float depth=smoothstep(HZ,1.,uv.y); vec3 z0=texture2D(uZone,uv).rgb; depth=max(depth,z0.b*.34*smoothstep(.88,.93,uv.x));
  uv+=uPtr*depth*.012*vec2(-1.,-.5);
  vec4 t=texture2D(uImg,uv); if(t.a<.004){gl_FragColor=vec4(0.);return;}
  vec3 c=t.rgb/max(t.a,.001); vec3 z=texture2D(uZone,uv).rgb;
  float lum=dot(c,vec3(.3,.59,.11));
  vec2 suv=(uSun-uOff)/uSize;                       // el sol en coordenadas de la foto
  // luz de noche / amanecer
  vec3 night=mix(vec3(lum),c,.55)*vec3(.13,.24,.22);
  float dx=(uv.x-suv.x); float near=exp(-dx*dx*7.);
  vec3 low=mix(vec3(lum),c,.8)*mix(vec3(.24,.40,.30),uGlow*1.02,(.16+.5*near)*uSunI);
  float dawn=smoothstep(0.,.45,uDay), full=smoothstep(.35,1.,uDay);
  vec3 lit=mix(mix(night,low,dawn),pow(c,vec3(.94))*vec3(1.03,1.03,.97),full);
  // calima: lo lejano coge el color del horizonte
  float haze=exp(-max(0.,uv.y-HZ)*17.)*mix(.72,.3,full);
  // placas
  vec3 q=H*vec3(uv,1.); vec2 g=q.xy/q.z; float pan=step(0.012,g.x)*step(g.x,1.99)*step(-1.4,g.y)*step(g.y,3.985)*step(HZ,uv.y)*step(0.,q.z);
  haze*=1.-pan*.85;
  lit=mix(lit,uHor,haze);
  // mar: refleja el horizonte y rompe el sol en destellos
  if(z.r>.05){float w=z.r; float ps=mix(900.,330.,smoothstep(HZ,.34,uv.y)); vec2 sp=vec2(uv.x*ps*.42+floor(uv.y*ps*1.7)*.37,uv.y*ps*1.7); vec2 si=floor(sp),sf=fract(sp)-.5;
    float sh=hash(si); float tw=(.5+.5*sin(uT*(1.5+sh*3.)+sh*60.))*exp(-dot(sf*vec2(1.9,2.6),sf*vec2(1.9,2.6))*3.)*smoothstep(.35,.95,hash(si+9.3)); float col=exp(-dx*dx*mix(130.,40.,smoothstep(HZ,.34,uv.y)));
    lit=mix(lit,mix(uHor,uMid,.35),w*.42*(1.-full*.75));
    lit+=uGlow*w*uSunI*(col*(.2+tw*1.7)+pow(tw,4.)*.5)*mix(1.,.5,full);}
  // casas encendidas antes de que salga el sol
  float lamps=(1.-smoothstep(.12,.55,uDay))*smoothstep(.3,.9,z.g);
  if(lamps>.01){for(int i=0;i<2;i++){float sc=i==0?1.:.57; vec2 lp=uv*vec2(210.,150.)*sc+float(i)*3.7; vec2 id=floor(lp); float k=hash(id+float(i)*17.); vec2 o=fract(lp)-.5-(vec2(hash(id+2.7),hash(id+5.9))-.5)*.62; o*=vec2(1.,1.17);
    float on=step(.7,k); float r2=dot(o,o); float sz=mix(90.,340.,hash(id+8.8))*(i==0?1.:3.);
    lit+=mix(vec3(1.,.72,.34),vec3(1.,.93,.7),hash(id+1.3))*on*(exp(-r2*sz)*1.5+exp(-r2*16.)*.13)*lamps*(.86+.14*sin(uT*1.1+k*70.));}}
  if(pan>.5){
    vec2 id=vec2(floor(g.x),floor(g.y)); vec2 f=fract(g);
    float order=(3.-id.y)*.135+id.x*.07; float a=smoothstep(order,order+.13,uWake);
    float glass=1.-smoothstep(.32,.62,lum);
    // reflejo del cielo: más fuerte cuanto más de lado se mira la placa
    float fres=pow(1.-clamp((uv.y-.4)/.75,0.,1.),2.2);
    vec3 refl=mix(uMid,uHor,clamp(fres*1.2,0.,1.));
    lit=mix(lit,refl,glass*(.05+.42*fres)*mix(.85,.22,full));
    // destello del sol, que baja por el cristal según sube
    vec2 gp=vec2(mix(.7,1.5,uDay),mix(4.2,.2,smoothstep(.1,1.,uDay))); vec2 dg=(g-gp)*vec2(1.,.62);
    float sp=exp(-dot(dg,dg)*2.1); lit+=uGlow*glass*uSunI*(sp*.34*mix(1.,.6,full)+pow(sp,7.)*.5);
    // despertar: un frente de luz recorre cada placa y su rejilla se queda encendida
    float front=(1.-abs(uWake-order-.13*f.y*.8-.02)/.06); front=clamp(front,0.,1.)*step(.001,uWake)*step(uWake,1.3);
    float line=smoothstep(.36,.75,lum);
    vec3 lime=vec3(.78,.88,.12);
    float flow=pow(.5+.5*sin(g.y*3.1+g.x*1.2+uT*1.5),10.);
    lit+=lime*(front*(.24*glass+.85*line)+a*line*(.12+flow*.55)*uPulse+a*glass*.035*uPulse);
  }
  // sombra suave detrás de la frase, para que se lea sobre la rejilla
  float sh=uShade*(1.-smoothstep(.42,.86,s.x/uRes.x*min(1.,uRes.x/uRes.y)))*smoothstep(.3,.62,s.y/uRes.y);
  lit=mix(lit,lit*vec3(.2,.3,.34)+vec3(.0,.02,.03),sh*.82);
  // lo que está debajo de la portada se deshace en el cielo
  float al=t.a*(1.-smoothstep(uFade-.42,uFade,s.y/uRes.y));
  gl_FragColor=vec4(clamp(lit,0.,1.)*al,al);
}`;

const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export function HeroPhoto({ progress, alt }: { progress: RefObject<number>; alt: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const p = program(cv, FRAG, { alpha: true, premultipliedAlpha: true });
    if (!p) { document.documentElement.classList.add('no-gl'); return; }
    let ready = false, dead = false, born = 0;
    const big = innerWidth > 760; // la misma condición que la precarga de seo.ts: si no, el teléfono baja las dos
    Promise.all([load(recurso(`/fotos/portada-${big || UNICO ? 2048 : 1600}.webp`)), load(recurso('/fotos/portada-zonas.webp'))]).then(([a, b]) => {
      if (dead) return;
      p.texture('uImg', 0, a, true); p.texture('uZone', 1, b); ready = true;
    });
    day.horizonOwner = true;
    const still = reduced();
    const off = onFrame((t, dt) => {
      const r = progress.current;
      const top = cv.getBoundingClientRect().top;
      const vis = view.y < cv.parentElement!.offsetTop + view.h * 4 && cv.getBoundingClientRect().bottom > 0;
      if (!vis) { if (day.horizonOwner) document.documentElement.dataset.dial = ''; day.horizonOwner = false; return; }
      day.horizonOwner = true;
      const over = top > -view.h * 0.12 ? 'light' : ''; if (document.documentElement.dataset.dial !== over) document.documentElement.dataset.dial = over;
      if (ready && p.listo()) born = Math.min(1, born + dt / 1.6);
      const W = view.w, Hh = cv.clientHeight, tall = W / Hh < 0.9;
      // encuadre: al bajar, la cámara se inclina hacia las placas
      const hz = mix(tall ? 0.6 : 0.585, tall ? 0.34 : 0.3, smooth(r, 0.12, 0.8)) + (1 - (1 - Math.pow(1 - born, 3))) * 0.05;
      const below = 0.7856, need = (1 - (tall ? 0.34 : 0.3) + 0.02) * Hh;
      const h = Math.max(need / below, (W * 1.03) / 1.6667), w = h * 1.6667;
      const fx = tall ? mix(0.36, 0.52, smooth(r, 0, 0.8)) : 0.5;
      const ox = clamp(W / 2 - fx * w, W - w, 0), oy = hz * Hh - 0.2144 * h;
      // el horizonte del cielo sigue al de la foto, también cuando la portada ya se va
      const gone = clamp(-top / view.h);
      day.horizon = mix((top + hz * Hh) / view.h, 1, smooth(gone, 0.25, 1)) + 0.004;
      if (!ready) return;
      const dpr = Math.min(devicePixelRatio || 1, W > 1500 ? 1.25 : 1.6);
      p.size(Math.round(W * dpr), Math.round(Hh * dpr));
      const s = skyAt(day.hour), sun = sunAt(day.hour), hr = ((day.hour % 24) + 24) % 24;
      const dayl = smooth(hr, 6.5, 10.2);
      p.set({
        uRes: [cv.width, cv.height], uSize: [w * dpr, h * dpr], uOff: [ox * dpr, oy * dpr],
        uSun: [(tall ? 0.5 + (sun.x - 0.565) * 0.9 : sun.x) * W * dpr, (hz * Hh - sun.alt * hz * Hh) * dpr],
        uPtr: [pointer.sx, pointer.sy], uTop: s.top, uMid: s.mid, uHor: s.hor, uGlow: s.glow,
        uDay: dayl, uSunI: clamp((sun.alt + 0.05) / 0.1) * born, uWake: smooth(r, 0.16, 0.74) * 1.34 + 0.0005, uPulse: still ? 0.4 : 1,
        uShade: smooth(r, 0.34, 0.5), uT: t % 1000, uFade: 1.42 - smooth(gone, 0, 0.16) * 0.43,
      });
      p.draw(); if (p.listo()) cv.style.opacity = '1';
    });
    return () => { dead = true; off(); day.horizonOwner = false; document.documentElement.dataset.dial = ''; p.destroy(); };
  }, [progress]);
  return (
    <>
      <canvas ref={ref} className="hero-photo" role="img" aria-label={alt} />
      <img ref={img} className="hero-fallback" src={recurso('/fotos/puerto-denia-960.webp')} srcSet={UNICO ? undefined : '/fotos/puerto-denia-480.webp 480w, /fotos/puerto-denia-960.webp 960w, /fotos/puerto-denia-1800.webp 1800w'} sizes="100vw" width="2048" height="1536" alt="" loading="lazy" />
    </>
  );
}
