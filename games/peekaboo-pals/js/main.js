// Peekaboo Pals: wires the rules, the cards, the panels and the overlay cards
// together. The real game (g) changes at once when someone acts; the page
// catches up one animation at a time from the events that action returned.
// `shown` is the copy of the game the panels draw from while that happens.

import { SIZES, PLAIN } from './config.js';
import { deckById, GIFT } from './data/decks.js';
import { itemById } from './data/items.js';
import { palById } from './data/pals.js';
import { newGame, flip, useItem, targets, blocked, canFlip, cross } from './core/game.js';
import { createTable, faceOf } from './ui/table.js';
import { createHud } from './ui/hud.js';
import { createOverlay } from './ui/overlay.js';
import { setupScreen, menuScreen, helpScreen, resultScreen } from './ui/screens.js';
import { burst, confetti, sparkle, word, fly } from './render/fx.js';
import { setSound, sfx } from './audio.js';
import { load, persist, bestKey } from './save.js';

const save = load();
setSound(save.sound);

const overlay = createOverlay(document.getElementById('overlay'));
const banner = document.getElementById('banner');
const soundBtn = document.getElementById('soundBtn');
const clone = o => structuredClone(o);
const wait = ms => new Promise(r => setTimeout(r, ms));

let g = null;            // the game being played (null behind the setup card)
let shown = null;        // what the panels show while animations catch up
let pals = [];           // the pals in this game, by seat
let solo = null;         // { pairs, best, newBest } when playing alone
let aim = null;          // { p, slot, id, rivals }: an item waiting for a target
let busy = false, queue = [], playId = 0, resultTimer = 0;

const table = createTable(document.getElementById('table'), { onPick: pick, onHover: hover });
const hud = createHud(document.getElementById('players'), document.getElementById('status'), {
  onSlot: pickItem,
  onPlayer: pickRival,
  onAct: act => (act === 'cancel' ? cancelAim() : act === 'result' ? showResult() : null)
});

const name = p => palById(pals[p]).name;
const sideColor = p => getComputedStyle(document.documentElement).getPropertyValue(`--p${p + 1}`).trim() || '#FF5E8A';
const pairsIn = o => (o.surprises ? SIZES[o.size].pals + 1 + SIZES[o.size].items : PLAIN[o.size]);

function applyDeck(id) {
  const d = deckById(id), root = document.documentElement.style;
  root.setProperty('--top', d.page[0]);
  root.setProperty('--bottom', d.page[1]);
  root.setProperty('--back1', d.back[0]);
  root.setProperty('--back2', d.back[1]);
}

// ---------- games ----------

function startGame(first) {
  clearTimeout(resultTimer);
  playId++;
  const opts = { players: save.players, size: save.size, deck: save.deck, surprises: save.surprises };
  g = newGame({ ...opts, first, seed: (Math.random() * 2 ** 31) | 0 });
  shown = clone(g);
  pals = save.pals.slice(0, g.players);
  solo = g.players === 1 ? { pairs: pairsIn(opts), best: save.best[bestKey(g.size, g.surprises)], newBest: false } : null;
  aim = null; busy = false; queue = [];
  applyDeck(g.deck);
  hud.setup({ n: g.players, pals, deck: g.deck, surprises: g.surprises, solo });
  table.build(g, true);
  g.cards.forEach((_, k) => setTimeout(sfx.deal, k * 28));
  document.body.classList.add('playing');
  hideBanner();
  overlay.hide();
  refresh();
}

function showSetup() {
  clearTimeout(resultTimer);
  playId++;
  g = null; aim = null; busy = false; queue = [];
  document.body.classList.remove('playing');
  hideBanner();
  preview();
  setupScreen(overlay, save, {
    onStart: () => { sfx.click(); persist(save); startGame(0); },
    onHelp: () => helpScreen(overlay, showSetup),
    onChange: () => { sfx.click(); persist(save); preview(); }
  });
}

// behind the setup card: a face-down table of the chosen deck and size
function preview() {
  applyDeck(save.deck);
  table.build(newGame({ players: save.players, size: save.size, deck: save.deck, surprises: save.surprises, seed: 20261209 }), false);
}

function showMenu() {
  if (!g) return;
  cancelAim();
  menuScreen(overlay, {
    onResume: () => overlay.hide(),
    onRestart: () => startGame(g.starter),
    onSetup: showSetup,
    onHelp: () => helpScreen(overlay, showMenu)
  });
}

function finish() {
  if (solo) {
    const key = bestKey(g.size, g.surprises), m = g.stats.misses[0];
    if (save.best[key] === undefined || m < save.best[key]) {
      solo.newBest = save.best[key] !== undefined;
      save.best[key] = m;
      persist(save);
    }
  }
  resultTimer = setTimeout(showResult, 1700);
}

function showResult() {
  clearTimeout(resultTimer);
  if (!g || !g.over) return;
  if (solo) setTimeout(() => [1, 2, 3].forEach(k => setTimeout(() => sfx.star(k), k * 250)), 100);
  resultScreen(overlay, { d: g, pals, pairs: solo && solo.pairs, best: solo && solo.best, newBest: solo && solo.newBest }, {
    onNext: () => { sfx.click(); startGame((g.starter + 1) % g.players); },
    onSetup: showSetup
  });
}

// ---------- what the players do ----------

const canPlay = () => g && !g.over && !busy && !overlay.isOpen();

function pick(i) {
  if (!canPlay()) return;
  if (aim) {
    if (aim.id !== 'torch') return;
    const ev = useItem(g, aim.slot, i);
    if (!ev) return;
    aim = null;
    table.clear('lit');
    play(ev);
    return;
  }
  const ev = flip(g, i);
  if (ev) play(ev);
}

function pickItem(p, slot) {
  if (!canPlay() || p !== g.turn) return;
  const id = g.items[p][slot];
  if (!id) return;
  if (aim && aim.slot === slot) { cancelAim(); return; }
  const why = blocked(g, id);
  if (why) {
    const [x, y] = hud.panelCenter(p);
    word(x, y, why, '#7A6585', 1.05);
    sfx.full();
    return;
  }
  const it = itemById(id);
  if (it.target === 'none') { aim = null; play(useItem(g, slot)); return; }
  aim = { p, slot, id, rivals: it.target === 'rival' ? targets(g, id) : [] };
  sfx.pick();
  refresh();
}

function pickRival(p) {
  if (!canPlay() || !aim || aim.id !== 'raccoon' || !aim.rivals.includes(p)) return;
  const ev = useItem(g, aim.slot, p);
  aim = null;
  if (ev) play(ev);
}

function cancelAim() {
  if (!aim) return;
  aim = null;
  table.clear('lit');
  refresh();
}

function hover(i) {
  table.clear('lit');
  if (aim && aim.id === 'torch' && g && i >= 0 && canFlip(g, i)) cross(g, i).forEach(k => table.btn(k).classList.add('lit'));
}

function refresh() {
  if (!g) return;
  hud.update(shown, busy, aim);
  table.clear('target');
  if (aim && aim.id === 'torch' && !busy) targets(g, 'torch').forEach(i => table.btn(i).classList.add('target'));
}

// ---------- playing back what happened ----------

function play(ev) {
  const snap = clone(g);
  queue.push(...ev.map(e => ({ ...e, snap })));
  if (!busy) run();
}

async function run() {
  const id = playId;
  busy = true;
  refresh();
  while (queue.length) {
    await show(queue.shift());
    if (id !== playId) return;
  }
  busy = false;
  shown = clone(g);
  table.sync(g);
  refresh();
  if (g.over) finish();
}

// the panels catch up with the game as it was after this action
function reveal(e) { shown = e.snap; refresh(); }

function showBanner(emoji, title, text, ms) {
  banner.innerHTML = `<span class="emo" aria-hidden="true">${emoji}</span><div><b>${title}</b><small>${text}</small></div>`;
  banner.hidden = false;
  banner.classList.remove('show'); void banner.offsetWidth; banner.classList.add('show');
  clearTimeout(showBanner.t);
  showBanner.t = setTimeout(hideBanner, ms);
}
function hideBanner() { banner.hidden = true; banner.classList.remove('show'); }

const ITEM_SOUND = { magnet: 'magnet', clover: 'clover', double: 'double' };

async function show(e) {
  switch (e.type) {
    case 'flip': {
      table.up(e.at, true);
      sfx.flip();
      const b = table.btn(e.at);
      if (b.classList.contains('gold')) sparkle(...table.center(e.at));
      const settles = queue.length && (queue[0].type === 'match' || queue[0].type === 'miss');
      return wait(settles ? 450 : 160);
    }
    case 'wiggle': {
      if (e.at >= 0) table.btn(e.at).classList.add('wiggle');
      sfx.magnet();
      return wait(120);
    }
    case 'match': {
      table.mark(e.a, 'found'); table.mark(e.b, 'found');
      const [x1, y1] = table.center(e.a), [x2, y2] = table.center(e.b);
      const gold = e.kind === 'gold';
      sparkle(x1, y1); sparkle(x2, y2);
      if (gold) { sfx.gold(); burst(x2, y2, ['#FFE27A', '#FFC21A', '#fff'], 30, 320, 6, { kind: 'star', g: 120 }); } else sfx.match();
      const text = e.pts > 1 ? `+${e.pts}${e.double ? ' Double!' : gold ? ' Golden!' : ''}` : 'Pair!';
      word(x2, y2 - 20, g.players > 1 || gold ? text : 'Pair!', g.players > 1 ? sideColor(e.p) : '#FF5E8A', gold ? 2 : 1.7);
      await wait(520);
      const f = faceOf(g.deck, e.face), to = hud.pileRect(e.p);
      const ra = table.rect(e.a), rb = table.rect(e.b);
      table.gone(e.a); table.gone(e.b);
      await Promise.all([
        fly(ra, to, f.emoji, { cls: f.cls, hue: f.hue }),
        fly(rb, to, f.emoji, { cls: f.cls, hue: f.hue, delay: 90 })
      ]);
      reveal(e);
      return;
    }
    case 'item': {
      const [x, y] = hud.panelCenter(e.p), it = itemById(e.item);
      if (e.got) { word(x, y, `+ ${it.emoji} ${it.name}!`, it.color, 1.4); sfx.gift(); }
      else { word(x, y, 'Pockets full!', '#7A6585', 1.2); sfx.full(); }
      reveal(e);
      return wait(500);
    }
    case 'streak': {
      const it = e.item && itemById(e.item);
      showBanner('🔥', `${e.n} in a row!`, it ? `Bonus item: ${it.emoji} ${it.name}` : 'Bonus item — but your pockets are full!', 1500);
      sfx.streak();
      reveal(e);
      return wait(1200);
    }
    case 'again': {
      reveal(e);
      if (g.players > 1) { const [x, y] = hud.panelCenter(e.p); word(x, y + 18, 'Go again!', sideColor(e.p), 1.1); }
      return wait(150);
    }
    case 'miss': {
      table.mark(e.a, 'wrong'); table.mark(e.b, 'wrong');
      sfx.miss();
      await wait(1150);
      table.up(e.a, false); table.up(e.b, false);
      table.clear('wrong'); table.clear('wiggle');
      return wait(380);
    }
    case 'clover': {
      showBanner('🍀', 'Lucky clover!', 'That miss doesn’t count — have another try.', 1400);
      sfx.lucky();
      reveal(e);
      return wait(1100);
    }
    case 'monkey': {
      sfx.monkey();
      showBanner('🐒', 'Monkey business!', 'The monkey is mixing up all the cards!', 2200);
      table.mark(e.at, 'wrong');
      await wait(900);
      if (e.back >= 0) table.up(e.back, false);
      table.clear('wiggle');
      const [x, y] = table.center(e.at);
      burst(x, y, ['#F5B46B', '#8B5A2B', '#FFE6C4'], 16, 260, 5);
      table.gone(e.at);
      sfx.shuffle();
      await table.shuffle(e.moves);
      return wait(350);
    }
    case 'gift': {
      const [x, y] = table.center(e.at), it = e.item && itemById(e.item);
      burst(x, y, ['#FF6B8E', '#FFD23F', '#fff', '#3D8BFF'], 22, 260, 5, { kind: 'paper', g: 300, up: 80 });
      sfx.gift();
      word(x, y - 30, it ? `+ ${it.emoji} ${it.name}!` : 'Pockets full! +1 point', it ? it.color : '#7A6585', 1.3);
      await wait(550);
      const r = table.rect(e.at);
      table.gone(e.at);
      if (it) await fly(r, hud.slotRect(e.p, shown.items[e.p].length), it.emoji, { cls: 'item' });
      else await fly(r, hud.pileRect(e.p), GIFT.emoji, { cls: 'item' });
      reveal(e);
      return wait(120);
    }
    case 'use': {
      const it = itemById(e.item), [x, y] = hud.panelCenter(e.p);
      reveal(e);
      if (ITEM_SOUND[e.item]) {
        sfx[ITEM_SOUND[e.item]]();
        sparkle(x, y, [it.color, '#fff'], 14);
        word(x, y, `${it.emoji} ${it.name} on!`, it.color, 1.3);
        return wait(600);
      }
      return wait(100);
    }
    case 'peek': {
      sfx.torch();
      table.peek(e.cells, true);
      e.cells.forEach(i => sparkle(...table.center(i), ['#FFE27A', '#fff'], 6));
      await wait(1700);
      table.peek(e.cells, false);
      return wait(400);
    }
    case 'steal': {
      const f = faceOf(g.deck, e.pair.face), from = hud.pileRect(e.from);
      const src = new DOMRect(from.left - 25, from.top, from.width, from.height);
      sfx.steal();
      const [vx, vy] = hud.panelCenter(e.from);
      word(vx, vy, 'Snatched!', '#7A6585', 1.3);
      await fly(src, hud.pileRect(e.p), f.emoji, { cls: f.cls, hue: f.hue, dur: 800 });
      reveal(e);
      return wait(200);
    }
    case 'sleepy': {
      sfx.sleepy();
      const [x, y] = hud.panelCenter(e.victim);
      sparkle(x, y, ['#B9A8FF', '#fff', '#8C7CF0'], 18);
      word(x, y, 'Zzz…', '#8C7CF0', 1.5);
      reveal(e);
      return wait(800);
    }
    case 'nap': {
      showBanner('💤', `${name(e.p)} is napping!`, 'Sleepy dust — they miss this turn.', 1600);
      sfx.snore();
      return wait(1600);
    }
    case 'turn': {
      reveal(e);
      if (g.players > 1) sfx.turn();
      return wait(200);
    }
    case 'over': {
      reveal(e);
      confetti();
      sfx.win();
      return wait(400);
    }
  }
}

// ---------- buttons and keys ----------

document.getElementById('helpBtn').addEventListener('click', () => {
  cancelAim();
  helpScreen(overlay, () => (g ? (g.over ? showResult() : overlay.hide()) : showSetup()));
});
document.getElementById('menuBtn').addEventListener('click', () => (g ? showMenu() : showSetup()));
function setSoundOn(on) {
  save.sound = on; setSound(on); persist(save);
  soundBtn.setAttribute('aria-pressed', on);
}
soundBtn.addEventListener('click', () => setSoundOn(!save.sound));
soundBtn.setAttribute('aria-pressed', save.sound);

addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Escape') {
    if (aim) cancelAim();
    else if (overlay.isOpen()) overlay.close();
    else showMenu();
    return;
  }
  if (e.code === 'KeyM') { setSoundOn(!save.sound); return; }
  if (e.code === 'KeyH' && !overlay.isOpen()) { document.getElementById('helpBtn').click(); return; }
  if (!g || overlay.isOpen()) return;
  if (e.code === 'Digit1' || e.code === 'Digit2') pickItem(g.turn, Number(e.code.slice(-1)) - 1);
  else if (e.code.startsWith('Arrow') && table.step(e.code)) e.preventDefault();
});

// for automated checks: ?debug lets the test tools look at and steer the game
if (/[?&]debug\b/.test(location.search)) {
  window.peekaboo = {
    get game() { return g; }, get busy() { return busy; },
    pick, pickItem, pickRival,
    give(p, id) { g.items[p].push(id); shown = clone(g); refresh(); },
    twin(i) { return g.cards.findIndex((c, k) => k !== i && !c.gone && c.face === g.cards[i].face); }
  };
}

showSetup();
