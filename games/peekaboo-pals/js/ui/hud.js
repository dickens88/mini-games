// The player panels (face, points, the pairs they've won, items, sleepy and
// power-up badges) and the line above the table saying what to do next.

import { MAX_ITEMS, starLines } from '../config.js';
import { itemById } from '../data/items.js';
import { palById } from '../data/pals.js';
import { score } from '../core/game.js';
import { faceOf } from './table.js';
import { paintHead } from './screens.js';

const PILE_SHOWN = 12;

export function createHud(players, status, { onSlot, onPlayer, onAct }) {
  const say = status.querySelector('[data-hud="say"]');
  let panels = [], o = {}, shown = [];
  const q = (p, k) => panels[p].querySelector(`[data-k="${k}"]`);

  players.addEventListener('click', e => {
    const slot = e.target.closest('.slot');
    if (slot) { onSlot(Number(slot.closest('.pl').dataset.p), Number(slot.dataset.slot)); return; }
    const pl = e.target.closest('.pl.target');
    if (pl) onPlayer(Number(pl.dataset.p));
  });
  players.addEventListener('keydown', e => {
    const pl = e.target.closest && e.target.closest('.pl.target');
    if (pl && e.target === pl && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); onPlayer(Number(pl.dataset.p)); }
  });
  status.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) onAct(b.dataset.act); });

  return {
    // o: { n, pals, deck, surprises, solo: { pairs, best } | null }
    setup(opts) {
      o = opts;
      players.innerHTML = Array.from({ length: o.n }, (_, p) => `
        <section class="pl" data-p="${p}" style="--side:var(--p${p + 1})" aria-label="Player ${p + 1}">
          <div class="badges" data-k="badges"></div>
          <div class="who">
            <canvas class="face" aria-hidden="true"></canvas>
            <div class="names"><b data-k="name">${palById(o.pals[p]).name}</b><small>${o.n > 1 ? `Player ${p + 1}` : 'Solo'}</small></div>
            <div class="pts"><b data-k="pts">0</b><small>${o.n > 1 ? 'points' : 'pairs'}</small></div>
          </div>
          <div class="flag" data-k="flag"></div>
          ${o.n > 1 ? '<div class="pile" data-k="pile"></div>' : '<div class="solo-line" data-k="solo"></div>'}
          <div class="items">${Array.from({ length: MAX_ITEMS }, (_, k) => `
            <button type="button" class="slot" data-slot="${k}"><span class="emo"></span><span></span><kbd>${k + 1}</kbd></button>`).join('')}
          </div>
        </section>`).join('');
      panels = [...players.children];
      shown = panels.map(() => ({ items: [], pts: -1, pile: null, mood: '-' }));
      players.classList.toggle('plain', !o.surprises);
    },

    // d: the game as shown; busy: animations playing; aim: { p, slot, id } | null
    update(d, busy, aim) {
      const over = d.over;
      panels.forEach((el, p) => {
        const mine = !over && d.turn === p, s = shown[p];
        el.classList.toggle('active', mine);
        el.classList.toggle('won', over && d.winners.includes(p));

        const mood = over ? (d.winners.includes(p) ? 'happy' : 'sad') : d.sleepy[p] ? 'dizzy' : mine ? 'happy' : '';
        if (s.mood !== mood) { s.mood = mood; paintHead(el.querySelector('.face'), o.pals[p], mood || null); }

        const pts = d.players > 1 ? score(d, p) : d.pairs[0].filter(x => x.face !== 'gift').length;
        if (s.pts !== pts) {
          const b = q(p, 'pts');
          b.textContent = pts;
          if (s.pts >= 0) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
          s.pts = pts;
        }

        q(p, 'flag').textContent = over ? (d.winners.includes(p) ? (d.players > 1 && d.winners.length > 1 ? 'Tie!' : 'Winner!') : '')
          : mine ? (d.first >= 0 ? 'Find its twin!' : 'Your turn!') : d.sleepy[p] ? 'Sleepy…' : '';

        const badges = [];
        if (mine && d.armed.magnet) badges.push('<span title="Magnet is on">🧲</span>');
        if (mine && d.armed.clover) badges.push('<span title="Clover is on">🍀</span>');
        if (mine && d.armed.double) badges.push('<span title="Double points this turn">⚡</span>');
        if (d.sleepy[p]) badges.push('<span class="nap" title="Will nap through the next turn">💤</span>');
        const bh = badges.join('');
        if (q(p, 'badges').innerHTML !== bh) q(p, 'badges').innerHTML = bh;

        if (d.players > 1) {
          const pile = d.pairs[p], key = pile.map(x => x.face).join();
          if (s.pile !== key) {
            s.pile = key;
            const tail = pile.slice(-PILE_SHOWN);
            q(p, 'pile').innerHTML = pile.length
              ? (pile.length > PILE_SHOWN ? `<span class="more">+${pile.length - PILE_SHOWN}</span>` : '')
                + tail.map(x => { const f = faceOf(o.deck, x.face); return `<i class="${f.cls}" style="--h:${f.hue}" title="${f.label} · ${x.pts} point${x.pts > 1 ? 's' : ''}">${f.emoji}</i>`; }).join('')
              : '<span class="none">No pairs yet</span>';
          }
        } else {
          const [three, two] = starLines(o.solo.pairs), m = d.stats.misses[0];
          q(p, 'solo').innerHTML = `Misses <b>${m}</b> · ★★★ up to ${three}, ★★ up to ${two}`
            + (o.solo.best !== undefined ? ` · best <b>${o.solo.best}</b>` : '');
        }

        el.querySelectorAll('.slot').forEach((b, k) => {
          const id = d.items[p][k] || '';
          if (s.items[k] !== id) {
            const fresh = !!id && s.items[k] !== undefined;
            s.items[k] = id;
            b.querySelector('.emo').textContent = id ? itemById(id).emoji : '';
            b.querySelector('span:last-of-type').textContent = id ? itemById(id).name : 'empty';
            b.title = id ? itemById(id).help : 'Match an item pair or open a gift to get an item';
            if (fresh) { b.classList.remove('new'); void b.offsetWidth; b.classList.add('new'); }
          }
          b.classList.toggle('full', !!id);
          b.classList.toggle('aiming', !!(aim && aim.p === p && aim.slot === k));
          b.disabled = !id || !mine || busy;
        });

        const rival = !!(aim && aim.id === 'raccoon' && aim.rivals.includes(p));
        el.classList.toggle('target', rival);
        el.tabIndex = rival ? 0 : -1;
        if (rival) el.setAttribute('role', 'button'); else el.removeAttribute('role');
      });

      const who = p => `<i class="dot" style="--side:var(--p${p + 1})"></i><b>${palById(o.pals[p]).name}</b>`;
      if (over) {
        const head = d.players === 1 ? '<b>All pairs found!</b>'
          : d.winners.length > 1 ? `<b>It’s a tie!</b>` : `<span>${who(d.winners[0])} wins!</span>`;
        say.innerHTML = `${head} <button type="button" class="mini" data-act="result">See results</button>`;
      } else if (aim) {
        const it = itemById(aim.id);
        const what = aim.id === 'torch' ? 'pick a card to shine on' : 'pick a rival to sneak a pair from';
        say.innerHTML = `<span><b>${it.emoji} ${it.name}:</b> ${what}</span> <button type="button" class="mini" data-act="cancel">Cancel</button>`;
      } else if (d.players === 1) {
        say.innerHTML = d.first >= 0 ? '<span>Now find its <b>twin</b>!</span>' : '<span>Turn up two cards to find a <b>pair</b></span>';
      } else {
        say.innerHTML = `<span>${who(d.turn)}’s turn${d.first >= 0 ? ' — find its twin!' : ''}</span>`;
      }
    },

    // where a won pair lands, and where items and words appear
    pileRect(p) {
      const pile = d => d && d.offsetParent ? d : null;
      const el = pile(panels[p] && q(p, 'pile'));
      if (el) {
        const last = el.querySelector('i:last-of-type');
        const r = (last || el).getBoundingClientRect();
        return new DOMRect(last ? r.right + 3 : r.left, r.top, 22, 26);
      }
      const r = q(p, 'pts').getBoundingClientRect();
      return new DOMRect(r.left + r.width / 2 - 11, r.top + r.height / 2 - 13, 22, 26);
    },
    slotRect(p, k) { return panels[p].querySelectorAll('.slot')[Math.min(k, MAX_ITEMS - 1)].getBoundingClientRect(); },
    panelCenter(p) { const r = panels[p].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.4]; }
  };
}
