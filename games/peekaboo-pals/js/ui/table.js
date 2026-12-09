// The cards on the page: one button per card, placed on a CSS grid. A card
// keeps its button for the whole game, so when the monkey shuffles them the
// buttons themselves slide to their new spots.

import { deckById, GOLD, MONKEY, GIFT } from '../data/decks.js';
import { itemById } from '../data/items.js';
import { GOLD_POINTS } from '../config.js';

// what a card looks like face up
export function faceOf(deckId, face) {
  if (face === 'gold') return { emoji: GOLD.emoji, label: GOLD.label, cls: 'gold', note: `+${GOLD_POINTS}`, hue: 45 };
  if (face === 'monkey') return { emoji: MONKEY.emoji, label: MONKEY.label, cls: 'monkey', note: 'Uh-oh!', hue: 30 };
  if (face === 'gift') return { emoji: GIFT.emoji, label: GIFT.label, cls: 'gift', note: 'Gift', hue: 340 };
  if (face.startsWith('item:')) {
    const it = itemById(face.slice(5));
    return { emoji: it.emoji, label: `${it.name} item`, cls: 'item', note: it.name, hue: 215 };
  }
  const f = deckById(deckId).faces.find(x => x.id === face);
  return { emoji: f.emoji, label: f.label, cls: '', note: '', hue: f.hue };
}

export function createTable(el, { onPick, onHover }) {
  let at = [], cols = 4, rows = 4, deck = 'forest';

  function place(b, i) {
    at[i] = b;
    b.dataset.i = i;
    b.style.gridColumn = (i % cols) + 1;
    b.style.gridRow = Math.floor(i / cols) + 1;
  }

  function label(b, up) {
    b.setAttribute('aria-label', up ? b.dataset.label : 'Face-down card');
  }

  el.addEventListener('click', e => {
    const b = e.target.closest('.pc');
    if (b) onPick(Number(b.dataset.i));
  });
  el.addEventListener('pointerover', e => { const b = e.target.closest('.pc'); onHover(b ? Number(b.dataset.i) : -1); });
  el.addEventListener('pointerleave', () => onHover(-1));
  el.addEventListener('focusin', e => { const b = e.target.closest('.pc'); if (b) onHover(Number(b.dataset.i)); });

  const api = {
    // lay out a fresh table; deal = cards drop in one after another
    build(g, dealt) {
      cols = g.cols; rows = g.rows; deck = g.deck;
      el.style.setProperty('--cols', cols);
      el.style.setProperty('--rows', rows);
      el.style.setProperty('--ar', (cols * 0.8 / rows).toFixed(4));
      el.innerHTML = '';
      at = [];
      g.cards.forEach((c, i) => {
        const f = faceOf(deck, c.face);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `pc ${f.cls}`;
        b.style.setProperty('--h', f.hue);
        b.dataset.label = f.label;
        b.dataset.uid = c.uid;
        b.innerHTML = `<span class="pc-in"><span class="pc-back"></span><span class="pc-face"><span class="emo">${f.emoji}</span>${f.note ? `<small>${f.note}</small>` : ''}</span></span>`;
        if (dealt) { b.classList.add('deal'); b.style.animationDelay = `${i * 28}ms`; }
        b.classList.toggle('up', c.up);
        b.classList.toggle('gone', c.gone);
        label(b, c.up);
        place(b, i);
        el.appendChild(b);
      });
      if (dealt) setTimeout(() => at.forEach(b => b && b.classList.remove('deal')), g.cards.length * 28 + 500);
    },

    // make the page match the game exactly (after animations, or a menu restart)
    sync(g) {
      const byUid = new Map([...el.children].map(b => [b.dataset.uid, b]));
      g.cards.forEach((c, i) => {
        const b = at[i] && at[i].dataset.uid === String(c.uid) ? at[i] : byUid.get(String(c.uid));
        if (!b) return;
        place(b, i);
        b.classList.toggle('up', c.up);
        b.classList.toggle('gone', c.gone);
        b.classList.remove('peek', 'found', 'wrong', 'lit');
        if (c.gone || (g.first < 0)) b.classList.remove('wiggle');
        b.tabIndex = c.gone ? -1 : 0;
        label(b, c.up);
      });
    },

    btn: i => at[i],
    rect: i => at[i].getBoundingClientRect(),
    center(i) { const r = at[i].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; },
    up(i, on) { at[i].classList.toggle('up', on); label(at[i], on); },
    gone(i) { at[i].classList.add('gone'); at[i].classList.remove('up', 'found', 'wiggle'); at[i].tabIndex = -1; },
    mark(i, cls, on = true) {
      const b = at[i];
      if (!b) return;
      if (on) { b.classList.remove(cls); void b.offsetWidth; b.classList.add(cls); } else b.classList.remove(cls);
    },
    clear(cls) { at.forEach(b => b && b.classList.remove(cls)); },
    peek(cells, on) { cells.forEach(i => { at[i].classList.toggle('peek', on); label(at[i], on); }); },

    // the monkey's shuffle: every [from, to] card slides to its new spot
    async shuffle(moves, ms = 700) {
      const before = moves.map(([from]) => at[from].getBoundingClientRect());
      const moved = moves.map(([from, to]) => [at[from], to]);
      moved.forEach(([b, to]) => place(b, to));
      const anims = moved.map(([b], k) => {
        const r0 = before[k], r1 = b.getBoundingClientRect();
        const dx = r0.left - r1.left, dy = r0.top - r1.top;
        if (!dx && !dy) return b.animate([{ transform: 'none' }, { transform: 'scale(1.08) rotate(6deg)' }, { transform: 'none' }], { duration: ms * 0.6, delay: k * 18 }).finished;
        const spin = (k % 2 ? 1 : -1) * 14;
        return b.animate([
          { transform: `translate(${dx}px, ${dy}px)` },
          { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 30}px) scale(1.12) rotate(${spin}deg)`, offset: 0.5 },
          { transform: 'none' }
        ], { duration: ms, delay: k * 18, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'backwards' }).finished;
      });
      await Promise.all(anims);
    },

    // arrow keys: move focus to the next card in that direction
    step(dir) {
      const cur = document.activeElement && document.activeElement.closest && document.activeElement.closest('.pc');
      let i = cur ? Number(cur.dataset.i) : -1;
      if (i < 0) { const first = at.findIndex(b => b && !b.classList.contains('gone')); if (first >= 0) at[first].focus(); return first >= 0; }
      const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[dir];
      let x = i % cols, y = Math.floor(i / cols);
      for (let k = 0; k < cols * rows; k++) {
        x += dx; y += dy;
        if (x < 0 || x >= cols || y < 0 || y >= rows) return true;
        const b = at[y * cols + x];
        if (b && !b.classList.contains('gone')) { b.focus(); return true; }
      }
      return true;
    }
  };
  return api;
}
