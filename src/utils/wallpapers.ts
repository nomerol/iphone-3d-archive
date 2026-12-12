import * as THREE from 'three';
import type { IphoneColor, IphoneModel } from '../types/iphone';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

function mixHex(hex1: string, hex2: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(hex1);
  const [r2, g2, b2] = hexToRgb(hex2);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r},${g},${b})`;
}

function drawRadialBlob(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rInner: number,
  rOuter: number,
  stops: [number, string][]
) {
  const g = ctx.createRadialGradient(x, y, rInner, x, y, rOuter);
  for (const [pos, col] of stops) g.addColorStop(pos, col);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, rOuter, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draws the iconic out-of-the-box stock wallpaper art matching each iPhone's
 * release generation and selected official colorway.
 */
function drawGenerationArtwork(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  model: IphoneModel,
  color: IphoneColor,
  isInnerFold: boolean
) {
  const id = model.id;
  const base = color.swatchHex;
  const light = mixHex(base, '#ffffff', 0.48);
  const bright = mixHex(base, '#ffffff', 0.78);
  const deep = mixHex(base, '#05060b', 0.72);
  const mid = mixHex(base, '#08090f', 0.35);

  // Default pure OLED black canvas
  ctx.fillStyle = '#030407';
  ctx.fillRect(0, 0, w, h);

  // 1. iPhone X (2017) — Iconic colorful glossy liquid paint swirl on pure OLED black
  if (id === 'iphone-x') {
    const swirls = [
      { cx: w * 0.52, cy: h * 0.52, rx: w * 0.44, ry: h * 0.25, rot: -0.35, c1: '#ff2d78', c2: '#ffb800' },
      { cx: w * 0.44, cy: h * 0.56, rx: w * 0.38, ry: h * 0.22, rot: 0.45, c1: '#00d2ff', c2: '#3a5bff' },
      { cx: w * 0.58, cy: h * 0.44, rx: w * 0.32, ry: h * 0.17, rot: -0.6, c1: '#ff7b00', c2: '#ff1e56' },
      { cx: w * 0.46, cy: h * 0.46, rx: w * 0.28, ry: h * 0.14, rot: 0.22, c1: '#38ef7d', c2: '#00b4db' },
    ];
    for (const s of swirls) {
      ctx.save();
      ctx.translate(s.cx, s.cy);
      ctx.rotate(s.rot);
      const grad = ctx.createLinearGradient(-s.rx, -s.ry, s.rx, s.ry);
      grad.addColorStop(0, s.c1);
      grad.addColorStop(0.55, s.c2);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, s.rx, s.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Glossy swirling paint strokes
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(255,190,60,0.25)';
      ctx.lineWidth = 22 - i * 2.5;
      ctx.beginPath();
      ctx.moveTo(w * 0.16, h * (0.45 + i * 0.03));
      ctx.bezierCurveTo(w * 0.36, h * (0.33 + i * 0.025), w * 0.68, h * (0.66 - i * 0.02), w * 0.86, h * (0.5 + i * 0.02));
      ctx.stroke();
    }
    return;
  }

  // 2. iPhone XS / XS Max (2018) — Iconic golden/amber cosmic soap-bubble planet on OLED black
  if (id === 'iphone-xs' || id === 'iphone-xs-max') {
    const cx = w * 0.5;
    const cy = h * 0.56;
    const rad = w * 0.45;
    const planet = ctx.createRadialGradient(cx - rad * 0.2, cy - rad * 0.22, rad * 0.08, cx, cy, rad);
    planet.addColorStop(0, '#fff4cc');
    planet.addColorStop(0.28, '#e89b3c');
    planet.addColorStop(0.56, '#b8422a');
    planet.addColorStop(0.78, '#3f5f8c');
    planet.addColorStop(0.95, '#121826');
    planet.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = planet;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();

    // Dark cosmic crescent shadow across lower-right half (hide the notch era aesthetic)
    drawRadialBlob(ctx, cx + rad * 0.36, cy + rad * 0.25, rad * 0.05, rad * 0.82, [
      [0, 'rgba(2,3,6,0.92)'],
      [0.65, 'rgba(2,3,6,0.72)'],
      [1, 'rgba(2,3,6,0)'],
    ]);
    // Iridescent soap-film arc
    ctx.strokeStyle = 'rgba(255, 224, 150, 0.38)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 0.88, Math.PI * 0.95, Math.PI * 1.75);
    ctx.stroke();
    return;
  }

  // 3. iPhone XR (2018) — Color-matched glossy 3D floating bubbles
  if (id === 'iphone-xr') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, mixHex(base, '#0a0d16', 0.45));
    bg.addColorStop(1, mixHex(base, '#040508', 0.78));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const bubbles = [
      { x: w * 0.3, y: h * 0.44, r: w * 0.34 },
      { x: w * 0.74, y: h * 0.56, r: w * 0.3 },
      { x: w * 0.48, y: h * 0.72, r: w * 0.26 },
      { x: w * 0.62, y: h * 0.34, r: w * 0.18 },
    ];
    for (const b of bubbles) {
      drawRadialBlob(ctx, b.x - b.r * 0.25, b.y - b.r * 0.25, b.r * 0.06, b.r, [
        [0, bright],
        [0.45, base],
        [0.85, deep],
        [1, 'rgba(0,0,0,0)'],
      ]);
    }
    return;
  }

  // 4. iPhone 11 (2019) — Vibrant color-matched silky translucent ribbons
  if (id === 'iphone-11') {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, mixHex(base, '#ffffff', 0.32));
    bg.addColorStop(0.55, base);
    bg.addColorStop(1, mixHex(base, '#0d1018', 0.55));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 5; i++) {
      const g = ctx.createLinearGradient(0, h * (0.2 + i * 0.12), w, h * (0.4 + i * 0.12));
      g.addColorStop(0, 'rgba(255,255,255,0.45)');
      g.addColorStop(0.5, rgba(base, 0.35));
      g.addColorStop(1, 'rgba(10,12,20,0.4)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, h * (0.25 + i * 0.14));
      ctx.bezierCurveTo(w * 0.35, h * (0.14 + i * 0.14), w * 0.65, h * (0.42 + i * 0.12), w, h * (0.28 + i * 0.14));
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }

  // 5. iPhone 11 Pro / 11 Pro Max (2019) — Dark sculptural translucent wave ribbons with bright rims
  if (id === 'iphone-11-pro' || id === 'iphone-11-pro-max') {
    for (let i = 0; i < 6; i++) {
      const yBase = h * (0.36 + i * 0.085);
      const grad = ctx.createLinearGradient(0, yBase - 80, w, yBase + 90);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.3, rgba(base, 0.55));
      grad.addColorStop(0.55, light);
      grad.addColorStop(0.85, deep);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 34 - i * 3;
      ctx.beginPath();
      ctx.moveTo(-40, yBase + 40);
      ctx.bezierCurveTo(w * 0.28, yBase - 110, w * 0.72, yBase + 130, w + 40, yBase - 30);
      ctx.stroke();
    }
    return;
  }

  // 6. iPhone SE (2nd & 3rd gen) — Bold iconic abstract luminous orb/flower swirl
  if (id === 'iphone-se-2' || id === 'iphone-se-3') {
    const isSE3 = id === 'iphone-se-3';
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, h * 0.65);
    bg.addColorStop(0, isSE3 ? '#1a2035' : '#12131c');
    bg.addColorStop(1, '#05060a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const accent = color.id === 'red' ? '#ef233c' : color.id === 'white' || color.id === 'starlight' ? '#93c5fd' : '#6366f1';
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const ox = w * 0.5 + Math.cos(angle) * w * 0.14;
      const oy = h * 0.54 + Math.sin(angle) * w * 0.14;
      drawRadialBlob(ctx, ox, oy, 10, w * 0.28, [
        [0, mixHex(accent, '#ffffff', 0.4)],
        [0.5, rgba(accent, 0.55)],
        [1, 'rgba(0,0,0,0)'],
      ]);
    }
    return;
  }

  // 7. iPhone 12 / 12 mini (2020) — Iconic overlapping luminous geometric circles
  if (id === 'iphone-12' || id === 'iphone-12-mini') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, mixHex(base, '#0b1020', 0.65));
    bg.addColorStop(1, '#06080f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const circles = [
      { x: w * 0.5, y: h * 0.56, r: w * 0.44, c1: bright, c2: base },
      { x: w * 0.5, y: h * 0.48, r: w * 0.34, c1: mixHex(base, '#f472b6', 0.35), c2: deep },
      { x: w * 0.5, y: h * 0.64, r: w * 0.31, c1: light, c2: mid },
    ];
    for (const c of circles) {
      const g = ctx.createLinearGradient(c.x - c.r, c.y - c.r, c.x + c.r, c.y + c.r);
      g.addColorStop(0, c.c1);
      g.addColorStop(0.65, c.c2);
      g.addColorStop(1, '#070910');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // 8. iPhone 12 Pro / Pro Max (2020) — Metallic curved luminous streaks on pure black
  if (id === 'iphone-12-pro' || id === 'iphone-12-pro-max') {
    for (let i = 0; i < 8; i++) {
      const r = w * (0.28 + i * 0.055);
      const grad = ctx.createLinearGradient(w * 0.1, h * 0.25, w * 0.9, h * 0.8);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.35, rgba(base, 0.75));
      grad.addColorStop(0.55, bright);
      grad.addColorStop(0.8, rgba(base, 0.35));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 18 - i * 1.4;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.58, r, Math.PI * 0.85, Math.PI * 2.15);
      ctx.stroke();
    }
    return;
  }

  // 9. iPhone 13 / 13 mini (2021) — Folded geometric glowing wave bands
  if (id === 'iphone-13' || id === 'iphone-13-mini') {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, deep);
    bg.addColorStop(0.5, mid);
    bg.addColorStop(1, '#070910');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 4; i++) {
      const y = h * (0.28 + i * 0.16);
      const g = ctx.createLinearGradient(0, y - 90, w, y + 110);
      g.addColorStop(0, bright);
      g.addColorStop(0.35, base);
      g.addColorStop(1, '#080a12');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, y + 60);
      ctx.quadraticCurveTo(w * 0.45, y - 95, w, y + 35);
      ctx.lineTo(w, y + 170);
      ctx.quadraticCurveTo(w * 0.5, y + 40, 0, y + 185);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }

  // 10. iPhone 13 Pro / Pro Max (2021) — Architectural vertical glass prism light beams on black
  if (id === 'iphone-13-pro' || id === 'iphone-13-pro-max') {
    const beams = [0.22, 0.38, 0.54, 0.72, 0.84];
    beams.forEach((bx, idx) => {
      const bw = w * (idx % 2 === 0 ? 0.17 : 0.12);
      const g = ctx.createLinearGradient(w * bx - bw / 2, h * 0.15, w * bx + bw / 2, h * 0.88);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.3, rgba(base, 0.55));
      g.addColorStop(0.52, bright);
      g.addColorStop(0.75, rgba(base, 0.35));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(w * bx - bw / 2, h * (0.18 + (idx % 3) * 0.07), bw, h * 0.64, bw * 0.5);
      ctx.fill();
    });
    return;
  }

  // 11. iPhone 14 / 14 Plus (2022) — Layered blooming pastel geometric flower petals
  if (id === 'iphone-14' || id === 'iphone-14-plus') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, mixHex(base, '#121828', 0.45));
    bg.addColorStop(1, mixHex(base, '#080b14', 0.78));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 4; i++) {
      const cy = h * (0.38 + i * 0.12);
      const g = ctx.createRadialGradient(w * 0.5, cy, 15, w * 0.5, cy, w * 0.48);
      g.addColorStop(0, bright);
      g.addColorStop(0.45, base);
      g.addColorStop(0.82, deep);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, cy, w * (0.46 - i * 0.04), h * 0.16, (i % 2 === 0 ? 1 : -1) * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  // 12. iPhone 14 Pro / Pro Max (2022) — Signature dark glowing symmetric curved glass ribbon loops
  if (id === 'iphone-14-pro' || id === 'iphone-14-pro-max') {
    const glow = color.id === 'deep-purple' ? '#9d6bff' : color.id === 'gold' ? '#f5cb78' : light;
    drawRadialBlob(ctx, w * 0.5, h * 0.55, 20, w * 0.52, [
      [0, rgba(glow, 0.48)],
      [0.55, rgba(base, 0.22)],
      [1, 'rgba(0,0,0,0)'],
    ]);
    for (let side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = i === 0 ? bright : rgba(glow, 0.65 - i * 0.12);
        ctx.lineWidth = 22 - i * 4;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + side * w * 0.46, h * (0.28 + i * 0.05));
        ctx.bezierCurveTo(
          w * 0.5 + side * w * 0.04,
          h * (0.42 + i * 0.04),
          w * 0.5 + side * w * 0.08,
          h * (0.68 - i * 0.03),
          w * 0.5 + side * w * 0.42,
          h * (0.82 - i * 0.04)
        );
        ctx.stroke();
      }
    }
    return;
  }

  // 13. iPhone 15 / 15 Plus (2023) — Soft pastel dual-wave frosted glass hills
  if (id === 'iphone-15' || id === 'iphone-15-plus') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, mixHex(base, '#ffffff', 0.25));
    bg.addColorStop(0.55, base);
    bg.addColorStop(1, mixHex(base, '#12141c', 0.5));
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    drawRadialBlob(ctx, w * 0.25, h * 0.52, 20, w * 0.55, [
      [0, 'rgba(255,255,255,0.65)'],
      [0.55, rgba(base, 0.35)],
      [1, 'rgba(0,0,0,0)'],
    ]);
    drawRadialBlob(ctx, w * 0.78, h * 0.7, 20, w * 0.55, [
      [0, 'rgba(255,255,255,0.45)'],
      [0.6, rgba(deep, 0.45)],
      [1, 'rgba(0,0,0,0)'],
    ]);
    return;
  }

  // 14. iPhone 15 Pro / Pro Max (2023) — Iconic sculptural Titanium S-wave dune on black
  if (id === 'iphone-15-pro' || id === 'iphone-15-pro-max') {
    // Deep metallic backdrop
    drawRadialBlob(ctx, w * 0.5, h * 0.54, 15, w * 0.58, [
      [0, rgba(base, 0.36)],
      [0.65, rgba(deep, 0.28)],
      [1, 'rgba(0,0,0,0)'],
    ]);
    // Signature S-curve sculptural titanium wave
    for (let i = 0; i < 7; i++) {
      const offset = (i - 3) * 20;
      const g = ctx.createLinearGradient(w * 0.15, h * 0.28, w * 0.85, h * 0.82);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.28, rgba(base, 0.7));
      g.addColorStop(0.5, bright);
      g.addColorStop(0.75, rgba(base, 0.5));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 24 - Math.abs(i - 3) * 4;
      ctx.beginPath();
      ctx.moveTo(w * 0.18 + offset, h * 0.28);
      ctx.bezierCurveTo(w * 0.85 + offset, h * 0.42, w * 0.15 + offset, h * 0.66, w * 0.82 + offset, h * 0.84);
      ctx.stroke();
    }
    return;
  }

  // 15. iPhone 16 / 16 Plus (2024) — Vibrant sculpted iridescent glass spheres
  if (id === 'iphone-16' || id === 'iphone-16-plus') {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, mixHex(base, '#0a0d1a', 0.55));
    bg.addColorStop(0.5, deep);
    bg.addColorStop(1, '#06070d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const orbs = [
      { x: w * 0.34, y: h * 0.46, r: w * 0.34, c: bright },
      { x: w * 0.7, y: h * 0.58, r: w * 0.32, c: mixHex(base, '#38bdf8', 0.3) },
      { x: w * 0.45, y: h * 0.74, r: w * 0.28, c: mixHex(base, '#f472b6', 0.28) },
    ];
    for (const o of orbs) {
      drawRadialBlob(ctx, o.x - o.r * 0.22, o.y - o.r * 0.25, o.r * 0.05, o.r, [
        [0, '#ffffff'],
        [0.22, o.c],
        [0.68, base],
        [0.92, deep],
        [1, 'rgba(0,0,0,0)'],
      ]);
    }
    return;
  }

  // 16. iPhone 16 Pro / Pro Max (2024) — Iconic bronze/titanium concentric glass lens arcs
  if (id === 'iphone-16-pro' || id === 'iphone-16-pro-max') {
    const warm = color.id === 'desert-titanium' ? '#e3b07c' : color.id === 'white-titanium' ? '#e2e6ef' : light;
    drawRadialBlob(ctx, w * 0.5, h * 0.56, 30, w * 0.58, [
      [0, rgba(warm, 0.38)],
      [0.5, rgba(base, 0.28)],
      [1, 'rgba(0,0,0,0)'],
    ]);
    for (let i = 0; i < 6; i++) {
      const r = w * (0.18 + i * 0.072);
      const g = ctx.createLinearGradient(w * 0.15, h * 0.35, w * 0.85, h * 0.78);
      g.addColorStop(0, rgba(warm, 0.15));
      g.addColorStop(0.45, warm);
      g.addColorStop(0.6, '#ffffff');
      g.addColorStop(1, rgba(deep, 0.2));
      ctx.strokeStyle = g;
      ctx.lineWidth = 14 - i * 1.4;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.57, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    return;
  }

  // 17. iPhone 16e / 17e (2025 / 2026) — Minimalist frosted luminous arc
  if (id === 'iphone-16e' || id === 'iphone-17e') {
    const accent = color.id === 'soft-pink' ? '#f4a8be' : color.id === 'white' ? '#a5c8f0' : '#38bdf8';
    drawRadialBlob(ctx, w * 0.5, h * 0.56, 20, w * 0.55, [
      [0, rgba(accent, 0.45)],
      [0.6, rgba(accent, 0.14)],
      [1, 'rgba(0,0,0,0)'],
    ]);
    ctx.strokeStyle = rgba(accent, 0.65);
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.65, w * 0.36, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    return;
  }

  // 18. iPhone 17 (2025) — Kaleidoscopic blooming translucent pastel flower petals
  if (id === 'iphone-17') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, deep);
    bg.addColorStop(1, '#07080f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.56;
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((i / 8) * Math.PI * 2);
      const pg = ctx.createLinearGradient(0, 0, 0, -w * 0.42);
      pg.addColorStop(0, 'rgba(255,255,255,0.65)');
      pg.addColorStop(0.5, rgba(light, 0.72));
      pg.addColorStop(1, rgba(base, 0.08));
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(0, -w * 0.21, w * 0.11, w * 0.23, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return;
  }

  // 19. iPhone Air (2025) — Ultra-clean feathered luminous translucent air-blade curve
  if (id === 'iphone-air') {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, color.id === 'space-black' ? '#090b12' : mixHex(base, '#0e1624', 0.42));
    bg.addColorStop(1, '#05070c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const g = ctx.createLinearGradient(w * 0.1, h * 0.25, w * 0.9, h * 0.8);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.45, rgba(bright, 0.55 - t * 0.35));
      g.addColorStop(0.65, rgba(base, 0.42));
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 14 - t * 8;
      ctx.beginPath();
      ctx.moveTo(w * (0.14 + t * 0.06), h * (0.78 - t * 0.04));
      ctx.quadraticCurveTo(w * 0.5, h * (0.32 + t * 0.08), w * (0.86 - t * 0.05), h * (0.48 + t * 0.06));
      ctx.stroke();
    }
    return;
  }

  // 20. iPhone 17 Pro / Pro Max (2025) — Bold futuristic vertical luminous PRO light pillars
  if (id === 'iphone-17-pro' || id === 'iphone-17-pro-max') {
    const glow = color.id === 'cosmic-orange' ? '#ff8b3d' : color.id === 'deep-blue' ? '#4f86f7' : '#dce4f0';
    drawRadialBlob(ctx, w * 0.5, h * 0.56, 20, w * 0.62, [
      [0, rgba(glow, 0.52)],
      [0.55, rgba(base, 0.24)],
      [1, 'rgba(0,0,0,0)'],
    ]);
    // Sculpted vertical glowing monolith bars inspired by the 17 Pro "PRO" keynote art
    const bars = [
      { x: 0.24, w: 0.13, h: 0.44, y: 0.34 },
      { x: 0.44, w: 0.14, h: 0.52, y: 0.3 },
      { x: 0.66, w: 0.16, h: 0.46, y: 0.33 },
    ];
    for (const b of bars) {
      const g = ctx.createLinearGradient(w * b.x, h * b.y, w * (b.x + b.w), h * (b.y + b.h));
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.32, glow);
      g.addColorStop(0.72, base);
      g.addColorStop(1, 'rgba(0,0,0,0.1)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(w * b.x, h * b.y, w * b.w, h * b.h, w * b.w * 0.48);
      ctx.fill();
    }
    return;
  }

  // 21. iPhone 18 Pro / Pro Max (2026) — Precision optical variable-aperture iris rings & refracted light bloom
  if (id === 'iphone-18-pro' || id === 'iphone-18-pro-max') {
    const glow =
      color.id === 'burgundy'
        ? '#d94862'
        : color.id === 'glacier'
          ? '#a8d5f0'
          : color.id === 'silver'
            ? '#e2e8f0'
            : '#8fa4c8';
    const cx = w * 0.5;
    const cy = h * 0.57;

    drawRadialBlob(ctx, cx, cy, 10, w * 0.56, [
      [0, rgba('#ffffff', 0.45)],
      [0.25, rgba(glow, 0.55)],
      [0.62, rgba(base, 0.35)],
      [1, 'rgba(0,0,0,0)'],
    ]);

    // Precision optical aperture blades (evoking f/1.48–f/4.0 variable aperture)
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((i / 8) * Math.PI * 2);
      const bladeGrad = ctx.createLinearGradient(0, -w * 0.1, 0, -w * 0.42);
      bladeGrad.addColorStop(0, rgba(glow, 0.65));
      bladeGrad.addColorStop(0.5, rgba(base, 0.4));
      bladeGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.strokeStyle = bladeGrad;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(w * 0.11, -w * 0.08, w * 0.28, Math.PI * 0.9, Math.PI * 1.55);
      ctx.stroke();
      ctx.restore();
    }

    // Crisp outer refracted lens halo
    ctx.strokeStyle = rgba(bright, 0.55);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }

  // 22. iPhone Duo (2026) — Symmetric butterfly dual-wing luminous unfold wave
  if (id === 'iphone-duo') {
    const accent = color.id === 'star-white' ? '#a7c7eb' : '#5b8def';
    const cx = w * 0.5;
    const cy = h * 0.55;

    drawRadialBlob(ctx, cx, cy, 20, Math.max(w, h) * 0.48, [
      [0, rgba(accent, 0.35)],
      [0.6, rgba(accent, 0.12)],
      [1, 'rgba(0,0,0,0)'],
    ]);

    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const spread = isInnerFold ? 0.44 : 0.42;
        const g = ctx.createLinearGradient(cx, cy - h * 0.25, cx + side * w * spread, cy + h * 0.25);
        g.addColorStop(0, rgba('#ffffff', 0.72 - i * 0.1));
        g.addColorStop(0.45, rgba(accent, 0.65 - i * 0.08));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = (isInnerFold ? 26 : 18) - i * 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy - h * (0.28 - i * 0.04));
        ctx.bezierCurveTo(
          cx + side * w * (spread * 0.95),
          cy - h * (0.34 - i * 0.05),
          cx + side * w * (spread * 0.92),
          cy + h * (0.32 - i * 0.04),
          cx,
          cy + h * (0.28 - i * 0.04)
        );
        ctx.stroke();
      }
    }
    return;
  }
}

/**
 * Generates an authentic high-res out-of-the-box stock iOS Lock Screen texture
 * tailored to the exact iPhone generation and selected official colorway.
 */
export function createStockWallpaperTexture(
  model: IphoneModel,
  color: IphoneColor,
  options?: { isInnerFold?: boolean; width?: number; height?: number; label?: string }
): THREE.CanvasTexture {
  const isInnerFold = options?.isInnerFold ?? false;
  const w = options?.width ?? (isInnerFold ? 1024 : 640);
  const h = options?.height ?? (isInnerFold ? 768 : 1280);
  const isHomeButton = model.geometry.frontStyle === 'home-button';

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  drawGenerationArtwork(ctx, w, h, model, color, isInnerFold);

  // Subtle top vignette for authentic iOS clock legibility
  const topGrad = ctx.createLinearGradient(0, 0, 0, h * 0.34);
  topGrad.addColorStop(0, 'rgba(0,0,0,0.34)');
  topGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, w, h * 0.34);

  // Era-accurate iOS Lock Screen Clock typography (thin iOS 11-15 vs bold iOS 16+)
  const isBoldClock = model.year >= 2022;
  const clockWeight = isBoldClock ? '700' : '200';
  const clockSize = isInnerFold ? 112 : isHomeButton ? 116 : 134;
  const clockY = isInnerFold ? 235 : isHomeButton ? 285 : 315;
  const dateY = clockY - (isInnerFold ? 102 : 122);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.font = `500 ${isInnerFold ? 24 : 26}px -apple-system, BlinkMacSystemFont, Inter, sans-serif`;
  ctx.fillText(options?.label ?? `${model.releaseDate}`, w / 2, dateY);

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = `${clockWeight} ${clockSize}px -apple-system, BlinkMacSystemFont, Inter, sans-serif`;
  ctx.fillText('9:41', w / 2, clockY);
  ctx.restore();

  // Subtle home indicator bar on Face ID models
  if (!isHomeButton) {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    const barW = isInnerFold ? 280 : 210;
    const barH = 8;
    ctx.beginPath();
    ctx.roundRect((w - barW) / 2, h - 38, barW, barH, 4);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
