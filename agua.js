/* =====================================================================
   Agua animada para la portada: reflejos de luz como en el fondo de
   una piscina, dibujados en tiempo real con WebGL (sin video ni GIF).
   - Se pausa cuando la portada no está en pantalla o la pestaña está oculta.
   - Con "reducir movimiento" activado muestra un solo cuadro quieto.
   - Si el navegador no tiene WebGL, queda el degradado azul del CSS.
   ===================================================================== */
(function () {
  "use strict";
  const canvas = document.getElementById("agua");
  if (!canvas) return;
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) { canvas.remove(); return; }

  const vert = `
    attribute vec2 p;
    void main() { gl_Position = vec4(p, 0.0, 1.0); }
  `;

  const frag = `
    precision mediump float;
    uniform vec2 res;
    uniform float t;

    // Red de luz: líneas finas donde sin(x)*sin(y) se acerca a cero,
    // deformadas varias veces para que parezcan reflejos de agua.
    float caustica(vec2 p, float tt) {
      float v = 0.0;
      for (int k = 0; k < 4; k++) {
        float fk = float(k);
        p += vec2(sin(p.y * 1.25 + tt * 0.55 + fk * 1.3),
                  cos(p.x * 1.10 - tt * 0.47 + fk * 2.1)) * 0.55;
        float s = abs(sin(p.x) * sin(p.y));
        v += 0.06 / (s + 0.06);
      }
      return v / 4.0;
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / res;
      float aspecto = res.x / res.y;
      vec2 p = vec2(uv.x * aspecto, uv.y) * 4.2;

      float c1 = caustica(p, t);
      float c2 = caustica(p * 1.6 + 3.7, t * 1.25 + 10.0);
      float luz = pow(c1 * 0.7 + c2 * 0.5, 1.8);

      // Profundidad: más oscuro abajo a la izquierda, más claro arriba a la derecha
      float prof = clamp(uv.y * 0.55 + uv.x * 0.45, 0.0, 1.0);
      vec3 hondo  = vec3(0.090, 0.150, 0.360);  // #17265C
      vec3 bajo   = vec3(0.100, 0.470, 0.720);  // #1A78B8
      vec3 brillo = vec3(0.780, 0.950, 1.000);  // #C7F2FF

      vec3 col = mix(hondo, bajo, prof);
      col += brillo * luz * (0.55 + 0.6 * prof);
      // leve ondulación de tono para que no se vea plano
      col *= 0.94 + 0.06 * sin(uv.x * 3.0 + t * 0.3) * cos(uv.y * 2.0 - t * 0.2);
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function shader(tipo, src) {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, vert));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (e) {
    console.warn("Agua animada desactivada:", e);
    canvas.remove();
    return;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(prog, "res");
  const uT = gl.getUniformLocation(prog, "t");

  // Se dibuja a menor resolución y el navegador la escala: el agua es suave,
  // así que no se nota y ahorra mucha batería.
  const ESCALA = 0.5;
  function ajustar() {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width * ESCALA));
    const h = Math.max(1, Math.round(r.height * ESCALA));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    gl.uniform2f(uRes, w, h);
  }

  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)");
  let visible = true, anim = 0, inicio = performance.now();

  function cuadro(ahora) {
    ajustar();
    gl.uniform1f(uT, quieto.matches ? 12.0 : (ahora - inicio) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function bucle(ahora) {
    cuadro(ahora);
    anim = requestAnimationFrame(bucle);
  }
  function actualizar() {
    cancelAnimationFrame(anim);
    if (quieto.matches) { cuadro(performance.now()); return; }
    if (visible && !document.hidden) anim = requestAnimationFrame(bucle);
  }

  new IntersectionObserver((e) => { visible = e[0].isIntersecting; actualizar(); }).observe(canvas);
  document.addEventListener("visibilitychange", actualizar);
  window.addEventListener("resize", () => { if (quieto.matches) cuadro(performance.now()); });
  quieto.addEventListener?.("change", actualizar);
  actualizar();
})();
