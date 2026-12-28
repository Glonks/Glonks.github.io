// The hero emblem: a trefoil knot drawn as a twisted ribbon of hairline strands,
// in the spirit of assets/emblem.png. Plain canvas, no libraries.
// The ribbon turns slowly, leans toward the pointer, and holds still for reduced motion.
(() => {
  const STRANDS = 26;   // lines across the ribbon
  const SAMPLES = 720;  // points along the knot
  const N = SAMPLES + 1;
  const TAU = Math.PI * 2;

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  // Trefoil centre line.
  const curve = (t) => [
    Math.sin(t) + 2 * Math.sin(2 * t),
    Math.cos(t) - 2 * Math.cos(2 * t),
    -1.4 * Math.sin(3 * t),
  ];

  // Fixed geometry, computed once: per sample, the centre point P, the two unit vectors (n, b)
  // spanning the ribbon's cross-section, and the ribbon's half-width. The ribbon is wide in the
  // lobes and pinches to a single dark line where the lobes meet (t = 0, 2π/3, 4π/3).
  const T = new Float32Array(N), W = new Float32Array(N);
  const P = new Float32Array(N * 3), NV = new Float32Array(N * 3), BV = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const t = (i / SAMPLES) * TAU;
    const p = curve(t);
    const tangent = norm(sub(curve(t + 1e-3), curve(t - 1e-3)));
    const n = norm(cross(tangent, [0, 0, 1]));
    const b = norm(cross(tangent, n));
    T[i] = t;
    W[i] = 0.06 + 1.25 * Math.sin(1.5 * t) ** 2;
    P.set(p, i * 3); NV.set(n, i * 3); BV.set(b, i * 3);
  }

  // Per strand: its offset across the ribbon (bunched toward the rim so the edges read darker,
  // as in the emblem) and its opacity (edge strands a touch darker).
  const FAN = new Float32Array(STRANDS), ALPHA = new Float32Array(STRANDS);
  for (let k = 0; k < STRANDS; k++) {
    const s = (k / (STRANDS - 1)) * 2 - 1;
    FAN[k] = Math.sign(s) * Math.abs(s) ** 0.8;
    ALPHA[k] = 0.22 + 0.5 * s ** 4;
  }

  const setup = (canvas) => {
    const ctx = canvas.getContext('2d');
    // Per frame, per sample: the rotated centre point and the rotated, twisted cross-section direction
    // scaled by the half-width. A strand point is then centre + fan * offset.
    const RP = new Float32Array(N * 3), RO = new Float32Array(N * 3);

    let width = 0, height = 0, dpr = 1, ink = '#111';
    const readInk = () => { ink = getComputedStyle(canvas).color || '#111'; };
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width; height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    window.addEventListener('pointermove', (e) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    const draw = (time) => {
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      // Mostly face-on like the emblem: a slow spin, with a gentle rocking tilt.
      const yaw = Math.sin(time * 0.00013) * 0.42 + pointer.x * 0.3;
      const pitch = Math.sin(time * 0.00009 + 1) * 0.32 + pointer.y * 0.25;
      const spin = time * 0.00005;
      const phase = time * 0.00035;
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const cs = Math.cos(spin), ss = Math.sin(spin);
      // One rotation matrix: spin in plane, then yaw, then pitch.
      const m00 = cs * cy, m01 = -ss * cy, m02 = sy;
      const m10 = ss * cp + cs * sy * sp, m11 = cs * cp - ss * sy * sp, m12 = -cy * sp;
      const m20 = ss * sp - cs * sy * cp, m21 = cs * sp + ss * sy * cp, m22 = cy * cp;
      const twist0 = 0.25 * Math.sin(phase);

      for (let i = 0, j = 0; i < N; i++, j += 3) {
        const twist = 0.55 * Math.sin(3 * T[i] + phase) + twist0;
        const c = Math.cos(twist) * W[i], d = Math.sin(twist) * W[i];
        const px = P[j], py = P[j + 1], pz = P[j + 2];
        const ox = NV[j] * c + BV[j] * d, oy = NV[j + 1] * c + BV[j + 1] * d, oz = NV[j + 2] * c + BV[j + 2] * d;
        RP[j] = m00 * px + m01 * py + m02 * pz; RP[j + 1] = m10 * px + m11 * py + m12 * pz; RP[j + 2] = m20 * px + m21 * py + m22 * pz;
        RO[j] = m00 * ox + m01 * oy + m02 * oz; RO[j + 1] = m10 * ox + m11 * oy + m12 * oz; RO[j + 2] = m20 * ox + m21 * oy + m22 * oz;
      }

      const scale = Math.min(width, height) / 10;
      const cx = width / 2, cyc = height / 2;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(0.6, Math.min(width, height) / 800);
      ctx.lineJoin = 'round';

      for (let k = 0; k < STRANDS; k++) {
        const fan = FAN[k];
        ctx.globalAlpha = ALPHA[k];
        ctx.beginPath();
        for (let i = 0, j = 0; i < N; i++, j += 3) {
          const z = RP[j + 2] + fan * RO[j + 2];
          const f = scale * 9 / (9 - z); // mild perspective
          const x = cx + (RP[j] + fan * RO[j]) * f, y = cyc + (RP[j + 1] + fan * RO[j + 1]) * f;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let running = false, visible = true, raf = 0;
    const loop = (time) => { draw(time); raf = requestAnimationFrame(loop); };
    const update = () => {
      const shouldRun = visible && !still.matches && !document.hidden;
      if (shouldRun && !running) { running = true; raf = requestAnimationFrame(loop); }
      if (!shouldRun && running) { running = false; cancelAnimationFrame(raf); }
      if (!running) draw(4000);
    };

    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(canvas);
    document.addEventListener('visibilitychange', update);
    still.addEventListener('change', update);
    // Every theme change (switch or system) lands on <html data-theme>; redraw in the new ink.
    new MutationObserver(() => requestAnimationFrame(() => { readInk(); update(); }))
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    new ResizeObserver(() => { resize(); draw(performance.now()); }).observe(canvas);
    resize();
    readInk();
    update();
  };

  // #knot on the home page; any canvas.knot as well (used by mockups).
  document.querySelectorAll('#knot, canvas.knot').forEach(setup);
})();
