// The last setup you played and the best solo scores, in localStorage.
// Storage can be missing or full, so every access is wrapped and the game
// still works without it.

import { PALS } from './data/pals.js';
import { DECKS } from './data/decks.js';
import { SIZES, MAX_PLAYERS } from './config.js';

const KEY = 'peekaboo-pals-v1';

function defaults() {
  return { sound: true, players: 2, pals: ['bunny', 'fox', 'panda'], deck: 'forest', size: 'medium', surprises: true, best: {} };
}

export function load() {
  const d = defaults();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (!raw || typeof raw !== 'object') return d;
    const pals = Array.isArray(raw.pals) ? raw.pals.filter(id => PALS.some(p => p.id === id)) : [];
    const best = {};
    if (raw.best && typeof raw.best === 'object') {
      for (const [k, v] of Object.entries(raw.best)) if (Number.isInteger(v) && v >= 0) best[k] = v;
    }
    return {
      sound: raw.sound !== false,
      players: Number.isInteger(raw.players) && raw.players >= 1 && raw.players <= MAX_PLAYERS ? raw.players : d.players,
      pals: pals.length === MAX_PLAYERS && new Set(pals).size === MAX_PLAYERS ? pals : d.pals,
      deck: DECKS.some(x => x.id === raw.deck) ? raw.deck : d.deck,
      size: SIZES[raw.size] ? raw.size : d.size,
      surprises: raw.surprises !== false,
      best
    };
  } catch (e) {
    return d;
  }
}

export function persist(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* private mode or full */ }
}

// fewest misses clearing the table alone, per size and with/without surprises
export const bestKey = (size, surprises) => `${size}${surprises ? '' : '-plain'}`;
