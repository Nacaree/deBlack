// Steam rising off the hero cup (homepage only): a WebGL shader draws soft, curling smoke into
// .hero-steam, no library. Nothing is drawn, and the page looks as before, when the visitor asks
// for reduced motion or the browser has no WebGL. Drawing pauses while the hero is off screen or
// the tab is hidden. A block, not top-level names: classic scripts share one scope with app.js.
{
  // Look of the steam: tune these.
  const PEAK = 0.55;                // thickest the steam gets (0 = none, 1 = solid)
  const RISE = 0.32;                // how fast it rises
  const SWIRL = 2.4;                // how much it curls (0 = straight streaks)
  const COLOR = [0.96, 0.93, 0.89]; // warm off-white

  const canvas = document.querySelector('.hero-steam');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = canvas && !still.matches
    && canvas.getContext('webgl', { antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });

  const VERTEX = `
    attribute vec2 corner;
    void main() { gl_Position = vec4(corner, 0.0, 1.0); }`;

  // uv runs 0..1 across the canvas, y = 0 at the coffee. Layered noise (fbm) gives the smoke;
  // a second noise bends it sideways as it rises (the curl); a mask keeps it a plume over the cup.
  const FRAGMENT = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform vec2 size;
    uniform float time;
    const float PEAK = ${PEAK.toFixed(3)};
    const float RISE = ${RISE.toFixed(3)};
    const float SWIRL = ${SWIRL.toFixed(3)};
    const vec3 COLOR = vec3(${COLOR.map(c => c.toFixed(3)).join(', ')});

    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
    }
    float fbm(vec2 p) {
      float v = 0.0, a = 0.5;
      mat2 turn = mat2(1.6, 1.2, -1.2, 1.6);
      for (int i = 0; i < 5; i++) { v += a * noise(p); p = turn * p; a *= 0.5; }
      return v;
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / size;
      float y = uv.y;
      float x = (uv.x - 0.5) * size.x / size.y;

      // Steam leaves the whole coffee surface, then gathers a little as it rises, and is bent
      // sideways, more the higher it gets. across is -1..1 over the steam's width at each height.
      float halfWidth = mix(0.40, 0.30, y);
      float bend = (fbm(vec2(y * 1.8 - time * 0.22, time * 0.07)) - 0.5) * 0.5 * y;
      float across = (x - bend) / halfWidth;

      // Smoke: noise scrolling upward, warped twice by slower noise, so it curls back on itself.
      // Calm where it leaves the coffee, swirling more the higher it rises, like real steam.
      float swirl = SWIRL * mix(0.35, 1.0, smoothstep(0.0, 0.6, y));
      vec2 s = vec2(across * 2.6, y * 1.8 - time * RISE);
      vec2 q = vec2(fbm(s + vec2(0.0, time * 0.15)), fbm(s + vec2(5.2, 1.3) - time * 0.12));
      vec2 r = vec2(fbm(s + 3.0 * q + vec2(1.7, 9.2) + time * 0.10),
                    fbm(s + 3.0 * q + vec2(8.3, 2.8) - time * 0.09));
      float smoke = smoothstep(0.40, 0.84, fbm(s + swirl * r));

      // Mask: the width of the coffee, soft at the sides. Thin where it leaves the coffee, fullest a
      // little higher where it swirls, gone before the top.
      float column = 1.0 - smoothstep(0.45, 1.0, abs(across));
      float rise = smoothstep(0.0, 0.32, y) * (1.0 - smoothstep(0.45, 0.98, y));
      float a = smoke * column * rise * PEAK;
      gl_FragColor = vec4(COLOR * a, a); // premultiplied alpha
    }`;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn('Steam shader:', gl.getShaderInfoLog(shader));
      return null;
    }
    return shader;
  }

  const vertex = gl && compile(gl.VERTEX_SHADER, VERTEX);
  const fragment = vertex && compile(gl.FRAGMENT_SHADER, FRAGMENT);
  const program = fragment && gl.createProgram();
  if (program) {
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
  }

  if (program && gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'corner');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    const sizeAt = gl.getUniformLocation(program, 'size');
    const timeAt = gl.getUniformLocation(program, 'time');

    // Soft subject: 1.5 device pixels per CSS pixel is plenty and spares the GPU.
    new ResizeObserver(() => {
      const ratio = Math.min(devicePixelRatio, 1.5);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(sizeAt, canvas.width, canvas.height);
    }).observe(canvas);

    let onScreen = true;
    let frame = 0;
    const draw = now => {
      gl.uniform1f(timeAt, (now / 1000) % 1000);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      frame = requestAnimationFrame(draw);
    };
    const update = () => {
      const run = onScreen && !document.hidden && !still.matches;
      canvas.classList.toggle('is-on', !still.matches);
      if (run && !frame) frame = requestAnimationFrame(draw);
      if (!run && frame) { cancelAnimationFrame(frame); frame = 0; }
    };
    new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; update(); }).observe(canvas);
    document.addEventListener('visibilitychange', update);
    still.addEventListener('change', update);
    update();
  }
}
