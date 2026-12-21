/** Ayudante mínimo de WebGL para los efectos de una sola capa (cielo y portada): no necesitan three.js. */
export type Uni = Record<string, number | number[]>;

export function program(canvas: HTMLCanvasElement, frag: string, opts: WebGLContextAttributes = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', ...opts });
  if (!gl) return null;
  const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const p = gl.createProgram()!;
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'precision highp float;\n' + frag));
  gl.linkProgram(p);
  // el navegador compila en segundo plano: hasta que acaba no se pinta nada y la página no se bloquea
  const par = gl.getExtension('KHR_parallel_shader_compile');
  let ok = false; const cola: (() => void)[] = [];
  const listo = () => {
    if (ok) return true;
    if (par && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.error(gl.getProgramInfoLog(p)); return false; }
    ok = true; gl.useProgram(p);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    cola.forEach((f) => f()); return true;
  };
  const locs = new Map<string, WebGLUniformLocation | null>();
  const loc = (n: string) => { if (!locs.has(n)) locs.set(n, gl.getUniformLocation(p, n)); return locs.get(n)!; };
  return {
    gl, listo,
    set(u: Uni) {
      if (!listo()) return;
      for (const k in u) {
        const v = u[k], l = loc(k);
        if (!l) continue;
        if (typeof v === 'number') gl.uniform1f(l, v);
        else if (v.length === 2) gl.uniform2f(l, v[0], v[1]);
        else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]);
        else if (v.length === 4) gl.uniform4f(l, v[0], v[1], v[2], v[3]);
        else if (v.length === 9) gl.uniformMatrix3fv(l, false, v);
      }
    },
    texture(name: string, unit: number, img: TexImageSource, premultiply = false) {
      if (!listo()) { cola.push(() => this.texture(name, unit, img, premultiply)); return; }
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(loc(name), unit);
    },
    size(w: number, h: number) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); } },
    draw() { if (!listo()) return; canvas.style.visibility = 'visible'; gl.drawArrays(gl.TRIANGLES, 0, 3); },
    destroy() { setTimeout(() => { if (canvas.isConnected) return; gl.getExtension('WEBGL_lose_context')?.loseContext(); }, 300); },
  };
}
