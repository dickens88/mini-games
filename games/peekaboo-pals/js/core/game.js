// The rules. Nothing here touches the page, so the self-check in tools/ can
// play thousands of games in node. Every action changes the game at once and
// returns a list of events; the page plays those back as animations.
//
// A card: { uid, face, kind, item?, up, gone }
//   kind  pal     a plain pair, 1 point
//         gold    the golden pair, GOLD_POINTS
//         item    an item pair: 1 point and the item
//         monkey  a single: shuffles every face-down card and ends your turn
//         gift    a single: a free item, and you carry on flipping
// The cards array is the table, read left to right, top to bottom.

import { SIZES, PLAIN, MAX_ITEMS, STREAK, GOLD_POINTS } from '../config.js';
import { deckById } from '../data/decks.js';
import { ITEMS, itemById } from '../data/items.js';
import { makeRng, next, shuffle } from './rng.js';

const PAIR_KINDS = new Set(['pal', 'gold', 'item']);
const calm = () => ({ magnet: false, clover: false, double: false });
const perPlayer = (n, f) => Array.from({ length: n }, f);

export function newGame({ players, size, deck, surprises, seed, first = 0 }) {
  const S = SIZES[size], faces = deckById(deck).faces;
  const g = {
    players, size, deck, surprises, cols: S.cols, rows: S.rows,
    ...makeRng(seed),
    starter: first, turn: first, first: -1, over: false, winners: [],
    cards: [],
    pairs: perPlayer(players, () => []),        // { face, pts }
    items: perPlayer(players, () => []),
    armed: calm(),
    sleepy: perPlayer(players, () => false),
    streak: 0,
    stats: { flips: perPlayer(players, () => 0), matches: perPlayer(players, () => 0), misses: perPlayer(players, () => 0),
      used: perPlayer(players, () => 0), best: perPlayer(players, () => 0) }
  };

  const table = [];
  const pair = c => table.push({ ...c }, { ...c });
  const pool = shuffle(g, faces.slice());
  if (!surprises) {
    pool.slice(0, PLAIN[size]).forEach(f => pair({ face: f.id, kind: 'pal' }));
  } else {
    pool.slice(0, S.pals).forEach(f => pair({ face: f.id, kind: 'pal' }));
    pair({ face: 'gold', kind: 'gold' });
    const kinds = itemPool(g).slice();
    for (let k = 0; k < S.items; k++) {
      const id = weighted(g, kinds);
      kinds.splice(kinds.findIndex(it => it.id === id), 1);
      pair({ face: `item:${id}`, kind: 'item', item: id });
    }
    if (S.singles) table.push({ face: 'monkey', kind: 'monkey' }, { face: 'gift', kind: 'gift' });
  }
  shuffle(g, table);
  g.cards = table.map((c, uid) => ({ uid, ...c, up: false, gone: false }));
  return g;
}

// ---------- small helpers ----------

export const itemPool = g => ITEMS.filter(it => g.players > 1 || it.solo);

function weighted(g, list) {
  let r = next(g) * list.reduce((a, it) => a + it.weight, 0);
  for (const it of list) { r -= it.weight; if (r < 0) return it.id; }
  return list[list.length - 1].id;
}

// a random item into p's pocket; null when the pocket is full
function give(g, p) {
  if (g.items[p].length >= MAX_ITEMS) return null;
  const id = weighted(g, itemPool(g));
  g.items[p].push(id);
  return id;
}

export const score = (g, p) => g.pairs[p].reduce((a, x) => a + x.pts, 0);
export const pairsLeft = g => g.cards.filter(c => !c.gone && PAIR_KINDS.has(c.kind)).length / 2;
export const live = (g, i) => { const c = g.cards[i]; return !!c && !c.gone; };
export const twinOf = (g, i) => g.cards.findIndex((c, k) => k !== i && !c.gone && c.face === g.cards[i].face);
export const canFlip = (g, i) => !g.over && live(g, i) && !g.cards[i].up;
const nextPlayer = g => (g.turn + 1) % g.players;

// the card and the face-down cards above, below and beside it
export function cross(g, i) {
  const x = i % g.cols, y = (i / g.cols) | 0;
  return [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]
    .filter(([dx, dy]) => x + dx >= 0 && x + dx < g.cols && y + dy >= 0 && y + dy < g.rows)
    .map(([dx, dy]) => i + dx + dy * g.cols)
    .filter(k => canFlip(g, k));
}

// ---------- flipping ----------

export function flip(g, i) {
  if (!canFlip(g, i)) return null;
  const p = g.turn, c = g.cards[i], ev = [];
  c.up = true;
  g.stats.flips[p]++;
  ev.push({ type: 'flip', at: i, p });

  if (c.kind === 'monkey') { monkey(g, i, ev); return ev; }
  if (c.kind === 'gift') {
    c.up = false; c.gone = true;
    const item = give(g, p);
    if (!item) g.pairs[p].push({ face: 'gift', pts: 1 });
    ev.push({ type: 'gift', at: i, p, item });
    return ev;
  }
  if (g.first < 0) {
    g.first = i;
    if (g.armed.magnet) {
      g.armed.magnet = false;
      ev.push({ type: 'wiggle', at: twinOf(g, i), p });
    }
    return ev;
  }

  const a = g.first, A = g.cards[a];
  g.first = -1;
  if (A.face === c.face) match(g, a, i, ev);
  else miss(g, a, i, ev);
  return ev;
}

function match(g, a, b, ev) {
  const p = g.turn, c = g.cards[b];
  const pts = (c.kind === 'gold' ? GOLD_POINTS : 1) * (g.armed.double ? 2 : 1);
  g.cards[a].up = c.up = false;
  g.cards[a].gone = c.gone = true;
  g.pairs[p].push({ face: c.face, pts });
  g.streak++;
  g.stats.matches[p]++;
  g.stats.best[p] = Math.max(g.stats.best[p], g.streak);
  ev.push({ type: 'match', p, a, b, face: c.face, kind: c.kind, pts, double: g.armed.double });

  if (c.kind === 'item') {
    const got = g.items[p].length < MAX_ITEMS;
    if (got) g.items[p].push(c.item);
    ev.push({ type: 'item', p, item: c.item, got, at: b });
  }
  if (g.surprises && g.streak % STREAK === 0) ev.push({ type: 'streak', p, n: g.streak, item: give(g, p) });

  if (pairsLeft(g) === 0) finish(g, ev);
  else ev.push({ type: 'again', p });
}

function miss(g, a, b, ev) {
  const p = g.turn;
  g.cards[a].up = g.cards[b].up = false;
  g.streak = 0;
  g.stats.misses[p]++;
  ev.push({ type: 'miss', p, a, b });
  if (g.armed.clover) {
    g.armed.clover = false;
    ev.push({ type: 'clover', p });
    return;
  }
  endTurn(g, ev);
}

// the monkey: any card already turned up goes back down, then every
// face-down card swaps places and the turn is over
function monkey(g, i, ev) {
  const back = g.first;
  if (back >= 0) g.cards[back].up = false;
  g.first = -1;
  g.cards[i].up = false;
  g.cards[i].gone = true;
  const spots = g.cards.map((c, k) => k).filter(k => !g.cards[k].gone);
  const to = shuffle(g, spots.slice());
  const table = g.cards.slice();
  spots.forEach((from, k) => { table[to[k]] = g.cards[from]; });
  g.cards = table;
  ev.push({ type: 'monkey', at: i, p: g.turn, back, moves: spots.map((from, k) => [from, to[k]]) });
  endTurn(g, ev);
}

function endTurn(g, ev) {
  g.armed = calm();
  g.streak = 0;
  if (g.players === 1) { ev.push({ type: 'turn', p: 0 }); return; }
  let p = g.turn;
  for (let guard = 0; guard < g.players * 2; guard++) {
    p = (p + 1) % g.players;
    if (!g.sleepy[p]) break;
    g.sleepy[p] = false;
    ev.push({ type: 'nap', p });
  }
  g.turn = p;
  ev.push({ type: 'turn', p });
}

function finish(g, ev) {
  g.over = true;
  const all = perPlayer(g.players, (_, p) => score(g, p)), top = Math.max(...all);
  g.winners = all.map((s, p) => (s === top ? p : -1)).filter(p => p >= 0);
  ev.push({ type: 'over', winners: g.winners.slice() });
}

// ---------- items ----------

// items are used between flips: on your turn, while no card is turned up
export const canUseItems = g => !g.over && g.first < 0;

export function targets(g, id) {
  const it = itemById(id);
  if (it.target === 'card') return g.cards.map((c, k) => k).filter(k => canFlip(g, k));
  if (it.target === 'rival') return perPlayer(g.players, (_, p) => p).filter(p => p !== g.turn && g.pairs[p].length);
  return [];
}

// why an item can't be used right now, or '' when it can
export function blocked(g, id) {
  const it = itemById(id);
  if (!canUseItems(g)) return 'Use items before you turn up a card';
  if (it.target !== 'none' && !targets(g, id).length) return it.target === 'rival' ? 'Nobody has a pair to take yet' : 'No cards to shine on';
  if (id === 'magnet' && g.armed.magnet) return 'Your magnet is already on';
  if (id === 'clover' && g.armed.clover) return 'Your clover is already on';
  if (id === 'double' && g.armed.double) return 'Double is already on';
  if (id === 'sleepy' && g.sleepy[nextPlayer(g)]) return 'They are already sleepy';
  return '';
}

export function useItem(g, slot, target) {
  const p = g.turn, id = g.items[p][slot];
  if (!id || blocked(g, id)) return null;
  if (itemById(id).target !== 'none' && !targets(g, id).includes(target)) return null;
  g.items[p].splice(slot, 1);
  g.stats.used[p]++;
  const ev = [{ type: 'use', p, item: id, slot }];
  switch (id) {
    case 'torch': ev.push({ type: 'peek', p, at: target, cells: cross(g, target) }); break;
    case 'magnet': g.armed.magnet = true; break;
    case 'clover': g.armed.clover = true; break;
    case 'double': g.armed.double = true; break;
    case 'raccoon': {
      const pair = g.pairs[target].pop();
      g.pairs[p].push(pair);
      ev.push({ type: 'steal', p, from: target, pair });
      break;
    }
    case 'sleepy': {
      const victim = nextPlayer(g);
      g.sleepy[victim] = true;
      ev.push({ type: 'sleepy', p, victim });
      break;
    }
  }
  return ev;
}
