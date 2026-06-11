import { useRef, useEffect } from 'react';

/* ── Setting multipliers ── */

const INTENSITY_MULTIPLIER = { off: 0, light: 0.5, normal: 1, heavy: 1.6 };
const WIND_MULTIPLIER = { off: 0, gentle: 0.5, normal: 1, blustery: 2 };

/* ── Snow sprites (pre-rendered once per init so the draw loop only does drawImage) ── */

function makeDiscSprite() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

function makeCrystalSprite() {
  const size = 96;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const cx = size / 2;
  const armLen = size * 0.42;
  const branchLen = armLen * (0.25 + Math.random() * 0.15);
  const branchPos = 0.55 + Math.random() * 0.15;
  g.strokeStyle = 'rgba(255,255,255,0.95)';
  g.lineWidth = size / 24;
  g.lineCap = 'round';
  g.shadowColor = 'rgba(255,255,255,0.8)';
  g.shadowBlur = 4;
  for (let a = 0; a < 6; a++) {
    const ang = (a * Math.PI) / 3;
    const dx = Math.cos(ang), dy = Math.sin(ang);
    g.beginPath();
    g.moveTo(cx, cx);
    g.lineTo(cx + dx * armLen, cx + dy * armLen);
    g.stroke();
    const bx = cx + dx * armLen * branchPos;
    const by = cx + dy * armLen * branchPos;
    for (const side of [-1, 1]) {
      const bAng = ang + (side * Math.PI) / 4;
      g.beginPath();
      g.moveTo(bx, by);
      g.lineTo(bx + Math.cos(bAng) * branchLen, by + Math.sin(bAng) * branchLen);
      g.stroke();
    }
  }
  return c;
}

/* Depth layers: far flakes are small/slow/dim circles, near flakes are big bright
   rotating crystals. Sizes and speeds are ×dpr so flakes read the same on any screen
   (other effects keep their original device-px constants to avoid visual regressions). */
const SNOW_LAYERS = [
  { count: 45, depth: [0, 0.33], r: [1, 2.5], speed: [0.3, 0.6], opacity: [0.25, 0.45], kind: 'dot' },
  { count: 30, depth: [0.33, 0.75], r: [2.5, 5], speed: [0.6, 1.2], opacity: [0.45, 0.7], kind: 'disc' },
  { count: 12, depth: [0.75, 1], r: [5, 9], speed: [1.2, 2.2], opacity: [0.7, 0.95], kind: 'crystal' },
];

const rand = (min, max) => min + Math.random() * (max - min);

/* ── Particle initialisers (one per effect key) ── */

const INIT = {
  sunny: (w, h, { intensityMul }) => {
    const particles = [];
    for (let i = 0; i < Math.round(25 * intensityMul); i++) {
      particles.push({
        x: w * 0.7 + (Math.random() - 0.5) * w * 0.5,
        y: h * 0.2 + (Math.random() - 0.5) * h * 0.3,
        r: 1 + Math.random() * 2,
        speed: 0.2 + Math.random() * 0.3,
        angle: Math.random() * Math.PI * 2,
        opacity: 0.2 + Math.random() * 0.3,
      });
    }
    return particles;
  },

  clouds: (w, h, opts) => buildClouds(w, h, 12, 28, 0.018, 0.015, 0.08, 0.12, 0.05, 0.55, 1, opts),

  'clouds-light': (w, h, opts) => buildClouds(w, h, 4, 18, 0.012, 0.01, 0.06, 0.10, 0.05, 0.45, 1, opts),

  fog: (w, h, opts) => buildClouds(w, h, 6, 28, 0.025, 0.015, 0.03, 0.03, 0.3, 0.6, 1.8, opts),

  rain: (w, h, { intensityMul }) => {
    const particles = [];
    for (let i = 0; i < Math.round(150 * intensityMul); i++) {
      particles.push({
        x: Math.random() * w, y: Math.random() * h,
        speed: 8 + Math.random() * 8,
        len: 12 + Math.random() * 18,
        opacity: 0.15 + Math.random() * 0.25,
        driftMul: 0.8 + Math.random() * 0.4,
      });
    }
    return particles;
  },

  lightning: (w, h, { intensityMul }) => (intensityMul === 0 ? [] : [{ flash: 0, seq: null }]),

  snow: (w, h, { dpr, intensityMul }) => {
    const particles = [];
    const discSprite = makeDiscSprite();
    const crystalSprites = [makeCrystalSprite(), makeCrystalSprite(), makeCrystalSprite(), makeCrystalSprite()];
    SNOW_LAYERS.forEach((L) => {
      for (let i = 0; i < Math.round(L.count * intensityMul); i++) {
        const kind = L.kind;
        particles.push({
          x: Math.random() * w, y: Math.random() * h,
          depth: rand(L.depth[0], L.depth[1]),
          r: rand(L.r[0], L.r[1]) * dpr,
          speed: rand(L.speed[0], L.speed[1]) * dpr,
          opacity: rand(L.opacity[0], L.opacity[1]),
          wobble: Math.random() * Math.PI * 2,
          wobbleSpeed: 0.01 + Math.random() * 0.02,
          kind,
          sprite: kind === 'disc' ? discSprite
            : kind === 'crystal' ? crystalSprites[Math.floor(Math.random() * crystalSprites.length)]
            : null,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.03,
        });
      }
    });
    return particles;
  },
};

/* ── Shared cloud builder ── */

function buildClouds(w, h, count, blobCount, opBase, opRange, speedBase, speedRange, yStart, ySpan, scaleMul, { intensityMul }) {
  const particles = [];
  for (let i = 0; i < Math.round(count * intensityMul); i++) {
    const cx = Math.random() * w * 1.6 - w * 0.3;
    const cy = h * yStart + Math.random() * h * ySpan;
    const scale = (0.5 + Math.random() * 1.0) * scaleMul;
    const blobs = [];
    for (let j = 0; j < blobCount; j++) {
      const spreadX = (Math.random() - 0.5) * 180 * scale;
      const spreadY = (Math.random() - 0.5) * 40 * scale;
      const distFromCentre = Math.abs(spreadX) / (90 * scale);
      const baseR = (30 + Math.random() * 35) * scale * (1 - distFromCentre * 0.4);
      blobs.push({ ox: spreadX, oy: spreadY, r: Math.max(8, baseR) });
    }
    particles.push({
      x: cx, y: cy, blobs,
      maxR: Math.max(...blobs.map((b) => Math.abs(b.ox) + b.r)),
      speed: speedBase + Math.random() * speedRange,
      opacity: opBase + Math.random() * opRange,
      depth: Math.random(),
    });
  }
  particles.sort((a, b) => a.depth - b.depth);
  return particles;
}

/* ── Effect drawers (one per effect key) ── */

const BLUR_SETTINGS = {
  clouds:         { primary: 16, secondary: 30, color: '190,200,220' },
  'clouds-light': { primary: 16, secondary: 30, color: '190,200,220' },
  fog:            { primary: 24, secondary: 45, color: '200,205,215' },
};

const DRAW = {
  sunny: (ctx, particles, w, h, _off, env) => {
    const radius = 150 * (1 + Math.sin(env.t / 3000) * 0.08);
    const peak = 0.22 + Math.sin(env.t / 2100) * 0.04;
    const grd = ctx.createRadialGradient(w * 0.72, h * 0.08, 10, w * 0.72, h * 0.08, radius);
    grd.addColorStop(0, `rgba(255,220,100,${peak})`);
    grd.addColorStop(0.5, 'rgba(255,180,50,0.08)');
    grd.addColorStop(1, 'transparent');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
    particles.forEach((d) => {
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,230,150,${d.opacity})`;
      ctx.fill();
      d.angle += 0.008 * env.dt;
      d.x += (Math.cos(d.angle) * d.speed + env.wind * 0.15) * env.dt;
      d.y += Math.sin(d.angle) * d.speed * 0.5 * env.dt;
      if (d.x > w + d.r) d.x = -d.r;
      else if (d.x < -d.r) d.x = w + d.r;
    });
  },

  clouds: (ctx, particles, w, _h, offscreen, env) => drawClouds(ctx, particles, w, offscreen, 'clouds', env),

  'clouds-light': (ctx, particles, w, _h, offscreen, env) => drawClouds(ctx, particles, w, offscreen, 'clouds-light', env),

  fog: (ctx, particles, w, _h, offscreen, env) => drawClouds(ctx, particles, w, offscreen, 'fog', env),

  rain: (ctx, particles, w, h, _off, env) => {
    particles.forEach((d) => {
      const drift = env.wind * 1.4 * d.driftMul;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      // Slope the streak to match its actual velocity so rain leans with gusts
      ctx.lineTo(d.x + drift * (d.len / d.speed), d.y + d.len);
      ctx.strokeStyle = `rgba(174,194,224,${d.opacity})`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      d.y += d.speed * env.dt;
      d.x += drift * env.dt;
      if (d.y > h) { d.y = -d.len; d.x = Math.random() * w; }
      if (d.x > w + d.len) d.x = -d.len;
      else if (d.x < -d.len) d.x = w + d.len;
    });
  },

  lightning: (ctx, particles, w, h, _off, env) => {
    const state = particles[0];
    if (!state) return;
    if (state.seq && state.seq.length) {
      // Strike envelope: instant flash, brief dim, strong re-strike, fade
      state.flash = state.seq.shift();
    } else if (state.flash > 0) {
      state.flash = Math.max(0, state.flash - 0.06 * env.dt);
    } else if (Math.random() < 0.005 * env.dt) {
      state.seq = [1, 0.35, 0.05, 0.9, 0.6, 0.35, 0.18, 0.08];
    }
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(200,180,255,${state.flash * 0.12})`;
      ctx.fillRect(0, 0, w, h);
    }
  },

  snow: (ctx, particles, w, h, _off, env) => {
    particles.forEach((d) => {
      ctx.globalAlpha = d.opacity;
      if (d.kind === 'dot') {
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
      } else if (d.kind === 'disc') {
        const s = d.r * 3;
        ctx.drawImage(d.sprite, d.x - s / 2, d.y - s / 2, s, s);
      } else {
        const s = d.r * 2.4;
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rot);
        ctx.drawImage(d.sprite, -s / 2, -s / 2, s, s);
        ctx.restore();
        d.rot += d.rotSpeed * (1 + Math.abs(env.wind) * 0.3) * env.dt;
      }
      d.y += d.speed * env.dt;
      d.wobble += d.wobbleSpeed * env.dt;
      // Near flakes wobble wider and catch ~4x more wind than far ones — sells the depth
      d.x += (Math.sin(d.wobble) * (0.3 + d.depth * 0.6) + env.wind * (0.35 + d.depth * 0.95)) * env.dt;
      const margin = d.r * 3;
      if (d.y > h + margin) { d.y = -margin; d.x = Math.random() * w; }
      if (d.x > w + margin) d.x = -margin;
      else if (d.x < -margin) d.x = w + margin;
    });
    ctx.globalAlpha = 1;
  },
};

/* ── Shared cloud drawer ── */

function drawClouds(ctx, particles, w, offscreen, key, env) {
  const oc = offscreen.getContext('2d');
  const { primary, secondary, color } = BLUR_SETTINGS[key];
  oc.clearRect(0, 0, offscreen.width, offscreen.height);
  particles.forEach((d) => {
    d.blobs.forEach((b) => {
      oc.beginPath();
      oc.arc(d.x + b.ox, d.y + b.oy, b.r, 0, Math.PI * 2);
      oc.fillStyle = `rgba(${color},${d.opacity})`;
      oc.fill();
    });
    d.x += (d.speed * (0.6 + d.depth * 0.8) + env.wind * 0.06) * env.dt;
    if (d.x - d.maxR > w) d.x = -d.maxR;
    else if (d.x + d.maxR < 0) d.x = w + d.maxR;
  });
  ctx.save();
  ctx.filter = `blur(${primary}px)`;
  ctx.drawImage(offscreen, 0, 0);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.filter = `blur(${secondary}px)`;
  ctx.drawImage(offscreen, 0, 0);
  ctx.restore();
}

/* ── Layers that need an offscreen canvas for blur compositing ── */

const BLUR_LAYERS = new Set(['clouds', 'clouds-light', 'fog']);

/* ── Component ── */

export default function WeatherBackground({ effectLayers, intensity = 'normal', windStrength = 'normal', windKmh = 0 }) {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  // Live wind speed feeds the gust model via a ref so updates don't reset particles
  const windKmhRef = useRef(windKmh);
  useEffect(() => {
    windKmhRef.current = windKmh;
  }, [windKmh]);

  const layerKey = `${effectLayers.join(',')}|${intensity}|${windStrength}`;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.width = rect.width * dpr;
    const h = canvas.height = rect.height * dpr;

    const intensityMul = INTENSITY_MULTIPLIER[intensity] ?? 1;
    const windMul = WIND_MULTIPLIER[windStrength] ?? 1;

    const layers = effectLayers.map((key) => ({
      key,
      particles: INIT[key](w, h, { dpr, intensityMul }),
    }));

    let offscreen = null;
    if (effectLayers.some((k) => BLUR_LAYERS.has(k))) {
      offscreen = document.createElement('canvas');
      offscreen.width = w;
      offscreen.height = h;
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Gust model: wind eases toward a target that re-rolls every few seconds
    // (mostly gentle ambient drift, sometimes a strong gust), plus a fast flutter.
    // Base strength scales with the real reported wind speed and the user setting.
    const windState = { value: 0, target: 0, nextChange: 0, flutterPhase: Math.random() * 6 };
    let last = performance.now();

    const draw = () => {
      const now = performance.now();
      const dt = Math.min((now - last) / 16.667, 3);
      last = now;

      let wind = 0;
      if (windMul > 0) {
        const realMul = Math.min(Math.max(windKmhRef.current / 20, 0.3), 2.5);
        const W = windMul * realMul * dpr;
        if (now >= windState.nextChange) {
          windState.nextChange = now + 3000 + Math.random() * 5000;
          windState.target = Math.random() < 0.7
            ? (Math.random() * 2 - 1) * 0.8 * W
            : (Math.random() < 0.5 ? -1 : 1) * (1.5 + Math.random()) * W;
        }
        windState.value += (windState.target - windState.value) * Math.min(0.015 * dt, 1);
        wind = windState.value + Math.sin(now / 600 + windState.flutterPhase) * 0.15 * W;
      }
      const env = { wind, dt, t: now };

      ctx.clearRect(0, 0, w, h);
      layers.forEach(({ key, particles }) => {
        DRAW[key](ctx, particles, w, h, offscreen, env);
      });
      if (!reducedMotion) animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [layerKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
    />
  );
}
