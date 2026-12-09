// Sparkles and confetti on one canvas over the whole page, plus words that
// float up and cards that fly across it. Positions are page pixels from the
// top-left of the window (what getBoundingClientRect gives).

const cv = document.getElementById('fx');
const ctx = cv.getContext('2d');
const parts = [];
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
let raf = 0, last = 0, dpr = 1;

function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(innerWidth * dpr);
  cv.height = Math.round(innerHeight * dpr);
}
addEventListener('resize', resize);
resize();

function start() {
  if (raf) return;
  last = performance.now();
  raf = requestAnimationFrame(tick);
}

function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.t += dt;
    if (p.t >= p.life) { parts.splice(i, 1); continue; }
    p.vy += p.g * dt;
    p.vx *= 1 - p.drag * dt;
    p.vy *= 1 - p.drag * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.rot += p.vr * dt;
    draw(p);
  }
  raf = parts.length ? requestAnimationFrame(tick) : 0;
  if (!raf) ctx.clearRect(0, 0, innerWidth, innerHeight);
}

function draw(p) {
  const fade = Math.min(1, (p.life - p.t) / 0.35);
  ctx.globalAlpha = fade;
  ctx.fillStyle = p.color;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  if (p.kind === 'paper') {
    ctx.scale(1, Math.cos(p.t * 9 + p.rot));
    ctx.fillRect(-p.size, -p.size * 0.6, p.size * 2, p.size * 1.2);
  } else if (p.kind === 'star') {
    const s = p.size * (1 + Math.sin(p.t * 14) * 0.25);
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const r = k % 2 ? s * 0.35 : s, a = k * Math.PI / 4;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

export function burst(x, y, colors, n = 14, speed = 220, size = 5, opts = {}) {
  if (REDUCED) n = Math.ceil(n / 3);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.65);
    parts.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (opts.up || 0),
      g: opts.g ?? 380, drag: opts.drag ?? 1.2, life: (opts.life ?? 0.7) * (0.7 + Math.random() * 0.5), t: 0,
      size: size * (0.6 + Math.random() * 0.8), color: colors[i % colors.length],
      kind: opts.kind || 'dot', rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10
    });
  }
  start();
}

export function confetti(n = 140) {
  if (REDUCED) n = 30;
  const cols = ['#FF5E8A', '#3D8BFF', '#2DB86A', '#FFC21A', '#B45CFF', '#FF8A3D'];
  for (let i = 0; i < n; i++) {
    parts.push({
      x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.4,
      vx: (Math.random() - 0.5) * 120, vy: 60 + Math.random() * 160, g: 120, drag: 0.4,
      life: 3 + Math.random() * 1.5, t: 0, size: 4 + Math.random() * 4,
      color: cols[i % cols.length], kind: 'paper', rot: Math.random() * 6, vr: (Math.random() - 0.5) * 8
    });
  }
  start();
}

export const sparkle = (x, y, colors = ['#FFE27A', '#fff', '#FFC21A'], n = 12) =>
  burst(x, y, colors, n, 200, 7, { kind: 'star', g: 60, life: 0.8 });

// a word that floats up from (x, y) and fades
export function word(x, y, text, color = '#FF5E8A', size = 1.7) {
  const el = document.createElement('div');
  el.className = 'word';
  el.textContent = text;
  el.style.setProperty('--c', color);
  el.style.fontSize = `${size}rem`;
  document.body.appendChild(el);
  const w = el.offsetWidth, h = el.offsetHeight;
  const x0 = Math.max(4, Math.min(innerWidth - w - 4, x - w / 2)), y0 = y - h / 2;
  const anim = el.animate([
    { transform: `translate(${x0}px, ${y0 + 14}px) scale(.5)`, opacity: 0 },
    { transform: `translate(${x0}px, ${y0}px) scale(1.12)`, opacity: 1, offset: 0.18 },
    { transform: `translate(${x0}px, ${y0 - 6}px) scale(1)`, opacity: 1, offset: 0.6 },
    { transform: `translate(${x0}px, ${y0 - (REDUCED ? 6 : 46)}px) scale(.95)`, opacity: 0 }
  ], { duration: 1300, easing: 'ease-out' });
  anim.onfinish = () => el.remove();
}

// a little card flying from one box on the page to another; resolves when it lands
export function fly(from, to, emoji, { cls = '', hue = 40, dur = 650, delay = 0 } = {}) {
  const el = document.createElement('div');
  el.className = `flyer ${cls}`;
  el.style.setProperty('--h', hue);
  el.style.width = `${from.width}px`;
  el.style.height = `${from.height}px`;
  el.style.fontSize = `${Math.min(from.width, from.height) * 0.58}px`;
  el.textContent = emoji;
  document.body.appendChild(el);
  const sx = to.width / from.width, sy = to.height / from.height;
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const lift = REDUCED ? 0 : Math.min(120, 40 + Math.abs(dx) * 0.15);
  const anim = el.animate([
    { transform: `translate(${from.left}px, ${from.top}px) scale(1)` },
    { transform: `translate(${from.left + dx * 0.45}px, ${from.top + dy * 0.45 - lift}px) scale(${(1 + sx) / 2 * 1.1}, ${(1 + sy) / 2 * 1.1}) rotate(-8deg)`, offset: 0.45 },
    { transform: `translate(${from.left + dx}px, ${from.top + dy}px) scale(${sx}, ${sy})` }
  ], { duration: REDUCED ? 200 : dur, delay, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'backwards' });
  return new Promise(res => { anim.onfinish = () => { el.remove(); res(); }; });
}

export const reducedMotion = REDUCED;
