// Christmas Eve: a snowy night with a giant Christmas tree. The trail is a
// golden garland of baubles with fairy lights strung between them; candy-cane
// arcs are the reindeer rides, icy toboggan runs slide you back, holly
// wreaths mark the elf doors. Snow falls, the lights twinkle, the star glows
// and now and then Santa's sleigh flies past the moon.

import { roundRect, emoji, text, seeded, curvePath, onCurve, routePath, arrowHead, CELL_R } from '../kit.js';

const BAUBLES = ['#E63946', '#2A9D8F', '#E0A100', '#3D7BD9', '#B5179E'];
const LIGHTS = ['#FF4D5E', '#FFD23F', '#5CE07A', '#4DB8FF', '#FF8AE2'];
const MOON = { x: 13, y: 11 };

// a tier of the tree: a soft triangle whose bottom edge droops in scallops
function tier(ctx, S, cx, top, bottom, half, col, rim) {
  const n = Math.max(3, Math.round(half / 6));
  ctx.beginPath();
  ctx.moveTo(S(cx), S(top));
  ctx.quadraticCurveTo(S(cx + half * 0.45), S(top + (bottom - top) * 0.45), S(cx + half), S(bottom));
  for (let k = n; k > 0; k--) {
    const x0 = cx - half + 2 * half * k / n, x1 = cx - half + 2 * half * (k - 1) / n;
    ctx.quadraticCurveTo(S((x0 + x1) / 2), S(bottom + 3), S(x1), S(bottom));
  }
  ctx.quadraticCurveTo(S(cx - half * 0.45), S(top + (bottom - top) * 0.45), S(cx), S(top));
  ctx.closePath();
  const g = ctx.createLinearGradient(S(cx - half), 0, S(cx + half), 0);
  g.addColorStop(0, col[0]);
  g.addColorStop(0.55, col[1]);
  g.addColorStop(1, col[2]);
  ctx.fillStyle = g;
  ctx.fill();
  // a line of snow resting on each scallop
  ctx.strokeStyle = rim;
  ctx.lineWidth = S(0.9);
  ctx.lineCap = 'round';
  for (let k = n; k > 0; k--) {
    const x0 = cx - half + 2 * half * k / n, x1 = cx - half + 2 * half * (k - 1) / n;
    ctx.beginPath();
    ctx.moveTo(S(x0 - (x0 - x1) * 0.15), S(bottom + 0.4));
    ctx.quadraticCurveTo(S((x0 + x1) / 2), S(bottom + 3.1), S(x1 + (x0 - x1) * 0.15), S(bottom + 0.4));
    ctx.stroke();
  }
}

function present(ctx, S, x, y, w, h, box, ribbon) {
  ctx.fillStyle = 'rgba(20, 30, 70, 0.25)';
  ctx.beginPath();
  ctx.ellipse(S(x + w / 2), S(y + h), S(w * 0.6), S(0.7), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = box;
  roundRect(ctx, S(x), S(y), S(w), S(h), S(0.5));
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(S(x), S(y), S(w * 0.35), S(h));
  ctx.fillStyle = ribbon;
  ctx.fillRect(S(x + w / 2 - 0.45), S(y), S(0.9), S(h));
  ctx.fillRect(S(x), S(y + h * 0.35), S(w), S(0.8));
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(S(x + w / 2 + d * 0.9), S(y - 0.5), S(0.95), S(0.55), d * 0.5, 0, Math.PI * 2);
    ctx.lineWidth = S(0.45);
    ctx.strokeStyle = ribbon;
    ctx.stroke();
  }
}

function snowman(ctx, S, x, y, s) {
  ctx.fillStyle = 'rgba(40, 60, 120, 0.2)';
  ctx.beginPath();
  ctx.ellipse(S(x), S(y), S(s * 0.8), S(s * 0.18), 0, 0, Math.PI * 2);
  ctx.fill();
  for (const [dy, r] of [[-0.45, 0.55], [-1.2, 0.4]]) {
    const g = ctx.createRadialGradient(S(x - r * s * 0.3), S(y + dy * s - r * s * 0.3), 0, S(x), S(y + dy * s), S(r * s));
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(1, '#CFE3F5');
    ctx.beginPath();
    ctx.arc(S(x), S(y + dy * s), S(r * s), 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
  }
  // scarf, eyes, carrot nose, top hat
  ctx.fillStyle = '#E63946';
  roundRect(ctx, S(x - s * 0.36), S(y - s * 0.9), S(s * 0.72), S(s * 0.14), S(s * 0.06));
  ctx.fill();
  ctx.fillRect(S(x + s * 0.12), S(y - s * 0.9), S(s * 0.13), S(s * 0.38));
  ctx.fillStyle = '#1E2240';
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(S(x + d * s * 0.14), S(y - s * 1.3), S(s * 0.05), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillRect(S(x - s * 0.36), S(y - s * 1.6), S(s * 0.72), S(s * 0.07));
  ctx.fillRect(S(x - s * 0.24), S(y - s * 1.95), S(s * 0.48), S(s * 0.37));
  ctx.beginPath();
  ctx.moveTo(S(x), S(y - s * 1.24));
  ctx.lineTo(S(x + s * 0.3), S(y - s * 1.19));
  ctx.lineTo(S(x), S(y - s * 1.14));
  ctx.closePath();
  ctx.fillStyle = '#FF8C2B';
  ctx.fill();
}

// fairy lights hang between neighbouring cells, alternating a little to each side
const lightCache = new WeakMap();
function lightsFor(map) {
  if (lightCache.has(map)) return lightCache.get(map);
  const out = [];
  for (let i = 0; i < map.cells.length - 1; i++) {
    const a = map.cells[i], b = map.cells[i + 1];
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
    const side = i % 2 ? 1 : -1;
    out.push({ x: (a.x + b.x) / 2 - dy / l * 0.5 * side, y: (a.y + b.y) / 2 + dx / l * 0.5 * side, col: LIGHTS[i % LIGHTS.length] });
  }
  lightCache.set(map, out);
  return out;
}

function bulb(ctx, S, p, glow) {
  if (glow > 0) {
    const h = ctx.createRadialGradient(S(p.x), S(p.y), 0, S(p.x), S(p.y), S(2.2));
    h.addColorStop(0, p.col + Math.round(glow * 160).toString(16).padStart(2, '0'));
    h.addColorStop(1, p.col + '00');
    ctx.fillStyle = h;
    ctx.fillRect(S(p.x - 2.2), S(p.y - 2.2), S(4.4), S(4.4));
  }
  ctx.beginPath();
  ctx.ellipse(S(p.x), S(p.y), S(0.55), S(0.75), 0, 0, Math.PI * 2);
  ctx.fillStyle = p.col;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(S(p.x - 0.18), S(p.y - 0.25), S(0.18), 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fill();
}

export default {
  // what flies up when a pawn lands: a little puff of snow
  fx: { land: ['#FFFFFF', '#E3F3FF', '#BFE0FF'], kind: 'puff', trail: '#FFD166' },
  page: { top: '#0E1A45', bottom: '#2E5C8F', ink: '#F4F8FF', accent: '#FF5A6E', dark: true },

  background(ctx, S) {
    // night sky
    const g = ctx.createLinearGradient(0, 0, 0, S(100));
    g.addColorStop(0, '#0B1640');
    g.addColorStop(0.6, '#1D3A73');
    g.addColorStop(1, '#3B6CA6');
    ctx.fillStyle = g;
    roundRect(ctx, 0, 0, S(100), S(100), S(3));
    ctx.fill();
    ctx.save();
    roundRect(ctx, 0, 0, S(100), S(100), S(3));
    ctx.clip();

    const rnd = seeded(25);
    for (let k = 0; k < 90; k++) {
      const x = rnd() * 100, y = rnd() * 70;
      ctx.beginPath();
      ctx.arc(S(x), S(y), S(0.1 + rnd() * 0.25), 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${0.25 + rnd() * 0.6})`;
      ctx.fill();
    }

    // the moon, with a soft halo
    const halo = ctx.createRadialGradient(S(MOON.x), S(MOON.y), S(2), S(MOON.x), S(MOON.y), S(14));
    halo.addColorStop(0, 'rgba(255, 246, 210, 0.35)');
    halo.addColorStop(1, 'rgba(255, 246, 210, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, S(40), S(40));
    ctx.beginPath();
    ctx.arc(S(MOON.x), S(MOON.y), S(5), 0, Math.PI * 2);
    ctx.fillStyle = '#FFF6D2';
    ctx.fill();
    ctx.fillStyle = 'rgba(220, 200, 150, 0.35)';
    for (const [dx, dy, r] of [[-1.6, -1, 1.1], [1.5, 1.2, 0.8], [0.6, -2.2, 0.5], [-0.8, 2.1, 0.6]]) {
      ctx.beginPath();
      ctx.arc(S(MOON.x + dx), S(MOON.y + dy), S(r), 0, Math.PI * 2);
      ctx.fill();
    }

    // far snowy hills and little houses with lit windows
    ctx.fillStyle = '#5C86BD';
    ctx.beginPath();
    ctx.moveTo(0, S(86));
    ctx.quadraticCurveTo(S(20), S(74), S(42), S(84));
    ctx.quadraticCurveTo(S(70), S(72), S(100), S(82));
    ctx.lineTo(S(100), S(100));
    ctx.lineTo(0, S(100));
    ctx.fill();
    for (const [x, y, w, roof] of [[3, 79, 6, '#B5384A'], [89, 76, 7, '#2F7A5A']]) {
      ctx.fillStyle = '#E9D8C0';
      ctx.fillRect(S(x), S(y), S(w), S(w * 0.7));
      ctx.beginPath();
      ctx.moveTo(S(x - 1), S(y + 0.2));
      ctx.lineTo(S(x + w / 2), S(y - w * 0.55));
      ctx.lineTo(S(x + w + 1), S(y + 0.2));
      ctx.closePath();
      ctx.fillStyle = roof;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = S(0.6);
      ctx.stroke();
      ctx.fillStyle = '#FFD76A';
      ctx.fillRect(S(x + w * 0.18), S(y + w * 0.2), S(w * 0.22), S(w * 0.22));
      ctx.fillRect(S(x + w * 0.6), S(y + w * 0.2), S(w * 0.22), S(w * 0.22));
    }

    // the tree: trunk, then tiers from the bottom up
    ctx.fillStyle = '#6B4226';
    ctx.fillRect(S(45), S(88), S(10), S(9));
    ctx.fillStyle = '#4E2F1A';
    ctx.fillRect(S(45), S(88), S(3), S(9));
    const greens = [['#0F5A34', '#1C7A45', '#0B4A2B'], ['#12613A', '#21854C', '#0D5030'], ['#156840', '#269052', '#0F5634']];
    const tiers = [[50, 87, 45], [36, 73, 40], [22, 58, 33], [10, 43, 26], [4, 28, 18]];
    tiers.forEach(([top, bottom, half], k) => tier(ctx, S, 50, top, bottom, half, greens[k % 3], 'rgba(240, 248, 255, 0.85)'));

    // snowy ground with presents round the trunk and a snowman
    ctx.fillStyle = '#EAF4FF';
    ctx.beginPath();
    ctx.moveTo(0, S(95));
    ctx.quadraticCurveTo(S(25), S(90), S(50), S(94));
    ctx.quadraticCurveTo(S(75), S(98), S(100), S(92));
    ctx.lineTo(S(100), S(100));
    ctx.lineTo(0, S(100));
    ctx.fill();
    present(ctx, S, 35, 93.5, 5, 4, '#E63946', '#FFD166');
    present(ctx, S, 40.5, 95, 3.6, 3, '#3D7BD9', '#FFFFFF');
    present(ctx, S, 56, 94, 4.4, 3.6, '#2A9D8F', '#E63946');
    present(ctx, S, 60.8, 95.5, 3.4, 2.8, '#FFD166', '#B5179E');
    snowman(ctx, S, 94, 98.5, 4.2);
    ctx.restore();
  },

  road(ctx, S, map) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // a fat golden tinsel garland…
    routePath(ctx, S, map);
    ctx.strokeStyle = 'rgba(80, 50, 0, 0.45)';
    ctx.lineWidth = S(3.2);
    ctx.stroke();
    routePath(ctx, S, map);
    ctx.strokeStyle = '#D9A520';
    ctx.lineWidth = S(2.4);
    ctx.stroke();
    routePath(ctx, S, map);
    ctx.strokeStyle = '#FFE38A';
    ctx.lineWidth = S(1.2);
    ctx.setLineDash([S(0.5), S(0.9)]);
    ctx.stroke();
    ctx.setLineDash([]);
    // …with a string of fairy lights
    for (const p of lightsFor(map)) bulb(ctx, S, p, 0);
  },

  // every cell is a bauble with a little gold cap
  cell(ctx, S, p, i, special) {
    const col = special ? '#E0A100' : BAUBLES[i % BAUBLES.length];
    ctx.fillStyle = '#C9A227';
    roundRect(ctx, S(p.x - 0.8), S(p.y - CELL_R - 0.7), S(1.6), S(1.1), S(0.25));
    ctx.fill();
    const g = ctx.createRadialGradient(S(p.x - 1), S(p.y - 1), S(0.3), S(p.x), S(p.y), S(CELL_R));
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(1, special ? '#FFE9A8' : '#F1F5FF');
    ctx.beginPath();
    ctx.arc(S(p.x), S(p.y), S(CELL_R), 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = S(0.65);
    ctx.strokeStyle = col;
    ctx.stroke();
    if (!special) text(ctx, String(i), S(p.x), S(p.y) + S(0.1), S(2.2), col);
  },

  // reindeer rides: a red-and-white candy-cane arc
  ladder(ctx, S, curve) {
    ctx.lineCap = 'round';
    curvePath(ctx, S, curve);
    ctx.strokeStyle = 'rgba(60, 0, 10, 0.35)';
    ctx.lineWidth = S(1.9);
    ctx.stroke();
    curvePath(ctx, S, curve);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = S(1.4);
    ctx.stroke();
    curvePath(ctx, S, curve);
    ctx.strokeStyle = '#E63946';
    ctx.lineCap = 'butt';
    ctx.setLineDash([S(0.9), S(0.9)]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineCap = 'round';
  },

  // toboggan runs: an icy blue chute with snowy edges
  slide(ctx, S, curve) {
    ctx.lineCap = 'round';
    curvePath(ctx, S, curve);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = S(2.2);
    ctx.stroke();
    curvePath(ctx, S, curve);
    ctx.strokeStyle = '#7CC6F2';
    ctx.lineWidth = S(1.5);
    ctx.stroke();
    curvePath(ctx, S, curve);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = S(0.35);
    ctx.setLineDash([S(1.6), S(1.2)]);
    ctx.stroke();
    ctx.setLineDash([]);
  },

  top(ctx, S, curve, kind) {
    if (kind === 'ladder') { arrowHead(ctx, S, curve, 2, '#E63946'); return; }
    arrowHead(ctx, S, curve, 2, '#4FA8E0');
  },

  // elf doors: a holly wreath, ringed in the pair's colour
  portal(ctx, S, p, colour) {
    ctx.beginPath();
    ctx.arc(S(p.x), S(p.y), S(CELL_R + 0.9), 0, Math.PI * 2);
    ctx.lineWidth = S(1.3);
    ctx.strokeStyle = '#1E7B3A';
    ctx.stroke();
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * Math.PI * 2;
      ctx.save();
      ctx.translate(S(p.x + Math.cos(a) * (CELL_R + 0.9)), S(p.y + Math.sin(a) * (CELL_R + 0.9)));
      ctx.rotate(a + Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(0, 0, S(0.75), S(0.38), 0, 0, Math.PI * 2);
      ctx.fillStyle = k % 2 ? '#2E9E50' : '#16632F';
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(S(p.x), S(p.y), S(CELL_R + 0.25), 0, Math.PI * 2);
    ctx.lineWidth = S(0.4);
    ctx.strokeStyle = colour;
    ctx.stroke();
    for (const dx of [-0.6, 0, 0.6]) {
      ctx.beginPath();
      ctx.arc(S(p.x + dx), S(p.y + CELL_R + 0.9 + (dx ? 0 : 0.5)), S(0.45), 0, Math.PI * 2);
      ctx.fillStyle = '#E63946';
      ctx.fill();
    }
  },

  ends(ctx, S, map) {
    for (const [i, info] of [[0, map.def.start], [map.goal, map.def.goal]]) {
      const p = map.cells[i];
      ctx.save();
      if (i) {
        ctx.shadowColor = '#FFE27A';
        ctx.shadowBlur = S(3);
      }
      ctx.beginPath();
      ctx.arc(S(p.x), S(p.y), S(5), 0, Math.PI * 2);
      ctx.fillStyle = i ? '#FFF3B8' : '#FFF8EC';
      ctx.fill();
      ctx.lineWidth = S(0.7);
      ctx.strokeStyle = i ? '#E0A100' : '#C9364C';
      ctx.stroke();
      ctx.restore();
      emoji(ctx, info.icon, S(p.x), S(p.y), S(5));
    }
  },

  // falling snow, twinkling fairy lights, a glowing star and Santa flying past
  ambient(ctx, S, time, map) {
    if (map) {
      lightsFor(map).forEach((p, k) => {
        const on = 0.5 + 0.5 * Math.sin(time * 2.2 + k * 2.1);
        if (on > 0.35) bulb(ctx, S, p, on);
      });
      const g = map.cells[map.goal];
      ctx.save();
      ctx.translate(S(g.x), S(g.y));
      ctx.rotate(time * 0.3);
      ctx.globalAlpha = 0.35 + 0.2 * Math.sin(time * 2);
      ctx.fillStyle = '#FFE27A';
      for (let k = 0; k < 8; k++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(S(-0.8), S(-5));
        ctx.lineTo(0, S(-8.5 - (k % 2) * 1.5));
        ctx.lineTo(S(0.8), S(-5));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // every 16 seconds Santa's sleigh crosses the sky past the moon
    const t = (time % 16) / 16;
    if (t < 0.3) {
      const f = t / 0.3, x = 104 - f * 112, y = 20 - Math.sin(f * Math.PI) * 12;
      ctx.save();
      ctx.globalAlpha = Math.min(1, Math.sin(f * Math.PI) * 3);
      emoji(ctx, '🦌', S(x), S(y), S(3.4));
      emoji(ctx, '🦌', S(x + 3.6), S(y + 0.4), S(3.4));
      ctx.strokeStyle = 'rgba(255, 230, 160, 0.8)';
      ctx.lineWidth = S(0.2);
      ctx.beginPath();
      ctx.moveTo(S(x + 4.8), S(y + 0.8));
      ctx.lineTo(S(x + 7.6), S(y + 1.6));
      ctx.stroke();
      emoji(ctx, '🛷', S(x + 9), S(y + 1.2), S(4.2));
      emoji(ctx, '🎅', S(x + 9.3), S(y - 0.6), S(3.2));
      // a twinkle of sparkles behind
      for (let k = 0; k < 6; k++) {
        const a = 0.5 + 0.5 * Math.sin(time * 9 + k * 1.7);
        ctx.fillStyle = `rgba(255, 236, 150, ${a})`;
        ctx.fillRect(S(x + 12 + k * 1.6), S(y + 1 + Math.sin(k + time * 4) * 0.8), S(0.35), S(0.35));
      }
      ctx.restore();
    }

    const rnd = seeded(91);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let k = 0; k < 46; k++) {
      const x0 = rnd() * 100, speed = 3 + rnd() * 4, r = 0.2 + rnd() * 0.35, ph = rnd() * 100;
      const y = (ph + time * speed) % 104 - 2;
      const x = x0 + Math.sin(time * 0.8 + k) * 1.5;
      ctx.beginPath();
      ctx.arc(S(x), S(y), S(r), 0, Math.PI * 2);
      ctx.fill();
    }
  }
};
