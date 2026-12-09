// Peekaboo Pals rules check — robots with good and bad memories play whole
// games at every size, deck and player count.
//
//   node tools/peekaboo-pals-sim.mjs          300 games per setup
//   node tools/peekaboo-pals-sim.mjs 2000     2000 games each
//
// Checks every file is in the offline list, that each table is dealt right
// (every pair twice, the singles once), that every game ends, that points are
// never made up or lost (stealing only moves them), that the same seed always
// plays out the same, and that items only get used when allowed. Prints how
// many misses a solo player makes against the star lines, how often the first
// player wins, and how often each item turns up, for tuning.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GAME = join(ROOT, 'games/peekaboo-pals');
const mod = p => import(pathToFileURL(join(GAME, 'js', p)).href);

const { SIZES, PLAIN, starsFor, MAX_ITEMS } = await mod('config.js');
const { DECKS } = await mod('data/decks.js');
const { ITEMS, itemById } = await mod('data/items.js');
const { newGame, flip, useItem, targets, blocked, score, pairsLeft, canFlip } = await mod('core/game.js');

const RUNS = Number(process.argv[2]) || 300;
let failed = 0;
const fail = msg => { if (failed < 30) console.log('✗', msg); failed++; };

// ---- every file must be in the service worker's offline list ----
const sw = readFileSync(join(ROOT, 'sw.js'), 'utf8');
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    const url = '/' + relative(ROOT, p).split('\\').join('/');
    const key = url.endsWith('/index.html') ? url.slice(0, -'index.html'.length) : url;
    if (!sw.includes("'" + key + "'")) fail('missing from sw.js PRECACHE: ' + key);
  }
})(GAME);

// ---- decks ----
for (const d of DECKS) {
  if (d.faces.length < Math.max(...Object.values(PLAIN))) fail(`${d.id}: only ${d.faces.length} faces`);
  if (new Set(d.faces.map(f => f.emoji)).size !== d.faces.length) fail(`${d.id}: the same emoji twice`);
}

// ---- a robot player ----
// mem: position → face it remembers. `keep` is how likely it remembers a card it saw.
function robot(keep, useRate) {
  const mem = new Map();
  let hint = -1;
  const see = (g, i, rnd) => { if (rnd() < keep) mem.set(i, g.cards[i].face); };
  return {
    mem,
    watch(g, ev, rnd) {
      for (const e of ev) {
        if (e.type === 'flip') see(g, e.at, rnd);
        if (e.type === 'match') { mem.delete(e.a); mem.delete(e.b); }
        if (e.type === 'gift') mem.delete(e.at);
        if (e.type === 'peek') e.cells.forEach(i => see(g, i, rnd));
        if (e.type === 'monkey') mem.clear();
        if (e.type === 'wiggle') hint = e.at;
      }
      for (const [i] of mem) if (!g.cards[i] || g.cards[i].gone) mem.delete(i);
    },
    // returns the action to take: { item: slot, target } or { flip: i }
    act(g, rnd) {
      const p = g.turn;
      if (g.first < 0 && g.items[p].length && rnd() < useRate) {
        const slot = Math.floor(rnd() * g.items[p].length), id = g.items[p][slot];
        if (!blocked(g, id)) {
          const t = targets(g, id);
          return { item: slot, target: t.length ? t[Math.floor(rnd() * t.length)] : undefined };
        }
      }
      const unknown = g.cards.map((c, k) => k).filter(k => canFlip(g, k) && !mem.has(k));
      const known = [...mem].filter(([k]) => canFlip(g, k));
      const any = arr => arr[Math.floor(rnd() * arr.length)];
      if (g.first >= 0) {
        if (hint >= 0 && canFlip(g, hint)) { const h = hint; hint = -1; return { flip: h }; }
        const f = g.cards[g.first].face;
        const twin = known.find(([k, face]) => face === f && k !== g.first);
        if (twin) return { flip: twin[0] };
        if (unknown.length) return { flip: any(unknown) };
        return { flip: any(known.filter(([k]) => k !== g.first))[0] };
      }
      hint = -1;
      const byFace = new Map();
      for (const [k, face] of known) {
        if (byFace.has(face)) return { flip: byFace.get(face) };
        byFace.set(face, k);
      }
      if (unknown.length) return { flip: any(unknown) };
      return { flip: any(known)[0] };
    }
  };
}

function rand(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// plays one whole game; returns the finished game and a trace of every event
function playOne(opts, seed, keep, useRate) {
  const g = newGame({ ...opts, seed });
  const rnd = rand(seed * 7 + 1);
  const bots = Array.from({ length: opts.players }, () => robot(keep, useRate));
  const startPts = pairsLeft(g);
  const trace = [];
  const seen = { monkey: 0, gift: 0, items: {}, nap: 0 };

  // deal check
  const counts = {};
  for (const c of g.cards) counts[c.face] = (counts[c.face] || 0) + 1;
  if (g.cards.length !== g.cols * g.rows) fail(`${opts.size}: ${g.cards.length} cards on a ${g.cols}×${g.rows} table`);
  for (const [face, n] of Object.entries(counts)) {
    const single = face === 'monkey' || face === 'gift';
    if (n !== (single ? 1 : 2)) fail(`${opts.size}/${opts.deck}: face ${face} dealt ${n} times`);
  }

  let steps = 0;
  while (!g.over) {
    if (++steps > 5000) { fail(`${JSON.stringify(opts)} seed ${seed}: game never ended`); break; }
    const p = g.turn, a = bots[p].act(g, rnd);
    let ev;
    if ('item' in a) {
      const id = g.items[p][a.item];
      ev = useItem(g, a.item, a.target);
      if (!ev) { fail(`item ${id} refused although allowed`); break; }
      seen.items[id] = (seen.items[id] || 0) + 1;
      if (!itemById(id).solo && g.players === 1) fail(`multiplayer item ${id} in a solo game`);
    } else {
      ev = flip(g, a.flip);
      if (!ev) { fail(`flip ${a.flip} refused`); break; }
    }
    for (const e of ev) {
      trace.push(e.type);
      if (e.type === 'monkey') seen.monkey++;
      if (e.type === 'gift') seen.gift++;
      if (e.type === 'nap') seen.nap++;
    }
    bots.forEach(b => b.watch(g, ev, rnd));
    if (g.items.some(it => it.length > MAX_ITEMS)) fail('a pocket holds too many items');
    if (g.first >= 0 && !g.cards[g.first].up) fail('the turned-up card is face down');
    if (g.cards.filter(c => c.up).length > 1) fail('more than one card left face up between flips');
  }

  // points: only matching (and full-pocket gifts) make them; stealing moves them
  const pairs = g.pairs.flat();
  const realPairs = pairs.filter(x => x.face !== 'gift').length;
  if (realPairs !== startPts) fail(`${JSON.stringify(opts)} seed ${seed}: ${realPairs} pairs collected of ${startPts}`);
  const total = Array.from({ length: g.players }, (_, p) => score(g, p)).reduce((a, b) => a + b, 0);
  if (total !== pairs.reduce((a, x) => a + x.pts, 0)) fail('scores do not add up');
  if (!g.winners.length) fail('no winner');
  return { g, trace, seen };
}

// ---- same seed, same game ----
for (const size of Object.keys(SIZES)) {
  const opts = { players: 3, size, deck: 'farm', surprises: true };
  const a = playOne(opts, 99, 0.8, 0.3), b = playOne(opts, 99, 0.8, 0.3);
  if (JSON.stringify(a.g) !== JSON.stringify(b.g) || a.trace.join() !== b.trace.join()) fail(`${size}: the same seed played out differently`);
}

// ---- lots of games ----
console.log(`${RUNS} games per setup\n`);
const avg = a => (a.reduce((x, y) => x + y, 0) / a.length);
for (const surprises of [true, false]) {
  console.log(surprises ? '— with surprises —' : '— plain —');
  for (const size of Object.keys(SIZES)) {
    for (const players of [1, 2, 3]) {
      const flips = [], misses = [], firstWins = [], monkeys = [], items = {};
      const kidMisses = [];
      let n = 0;
      for (const deck of DECKS.map(d => d.id)) {
        for (let r = 0; r < RUNS / DECKS.length; r++) {
          const seed = 1000 + r * 31 + n * 7;
          const { g, seen } = playOne({ players, size, deck, surprises }, seed, 1, 0.35);
          flips.push(g.stats.flips.reduce((a, b) => a + b, 0));
          misses.push(g.stats.misses.reduce((a, b) => a + b, 0));
          firstWins.push(g.winners.includes(0) ? 1 : 0);
          monkeys.push(seen.monkey);
          for (const [id, k] of Object.entries(seen.items)) items[id] = (items[id] || 0) + k;
          if (players === 1) kidMisses.push(playOne({ players, size, deck, surprises }, seed + 5, 0.55, 0.35).g.stats.misses[0]);
          n++;
        }
      }
      const pairs = surprises ? SIZES[size].pals + 1 + SIZES[size].items : PLAIN[size];
      let line = `${size.padEnd(6)} ${players}p  flips ${avg(flips).toFixed(1).padStart(5)}  misses ${avg(misses).toFixed(1).padStart(5)}`;
      if (players === 1) {
        const star = m => starsFor(m, pairs);
        const dist = arr => [3, 2, 1].map(s => `${s}★ ${Math.round(arr.filter(m => star(m) === s).length / arr.length * 100)}%`).join(' ');
        line += `  | sharp memory: ${dist(misses)} | kid memory (misses ${avg(kidMisses).toFixed(1)}): ${dist(kidMisses)}`;
      } else {
        line += `  first player wins ${Math.round(avg(firstWins) * 100)}% (fair ≈ ${Math.round(100 / players)}%+ties)`;
      }
      if (surprises) line += `  items used ${Object.entries(items).map(([id, k]) => `${id} ${(k / n).toFixed(2)}`).join(' ')}`;
      console.log(line);
    }
  }
}

console.log(failed ? `\n✗ ${failed} problem(s)` : '\n✓ all good');
process.exit(failed ? 1 : 0);
