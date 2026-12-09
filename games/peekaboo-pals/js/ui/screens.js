// The cards shown over the page: setup (players, pals, deck, size), the menu,
// how to play and the end of a game.

import { SIZES, MAX_ITEMS, STREAK, GOLD_POINTS, starLines, starsFor } from '../config.js';
import { PALS, palById } from '../data/pals.js';
import { DECKS, GOLD, MONKEY, GIFT } from '../data/decks.js';
import { ITEMS } from '../data/items.js';
import { drawPalHead } from '../render/pals.js';
import { score } from '../core/game.js';

function hidpi(cv) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = cv.clientWidth || 48, h = cv.clientHeight || 48;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  return { ctx, w, h };
}

export function paintHead(cv, palId, mood) {
  const { ctx, w, h } = hidpi(cv);
  const k = Math.min(w, h) / 76;
  drawPalHead(ctx, palById(palId), w / 2, h * 0.6 - 4 * k, k, mood);
}

const seg = (attr, label, options, value) => `
  <div class="seg" role="group" aria-label="${label}">${options.map(([v, text, sub]) => `
    <button type="button" data-${attr}="${v}" aria-pressed="${String(v) === String(value)}">${text}${sub ? `<small>${sub}</small>` : ''}</button>`).join('')}
  </div>`;

export function setupScreen(overlay, save, { onStart, onHelp, onChange }) {
  const n = save.players;
  overlay.show(`
    <h2 class="title">Peekaboo Pals</h2>
    <p>Turn up two cards at a time and find the <b>matching pairs</b>!</p>
    <div class="opts"><div>Players ${seg('players', 'Players', [[1, 'Just me'], [2, '2 players'], [3, '3 players']], n)}</div></div>
    <div class="setup" style="--n:${n}">${Array.from({ length: n }, (_, p) => `
      <section class="player-box" style="--side:var(--p${p + 1})">
        <h3><span class="dot"></span>${n > 1 ? `Player ${p + 1}${p === 0 ? ' <small>goes first</small>' : ''}` : 'Pick your pal'}</h3>
        <div class="pal-grid">${PALS.map(pal => `
          <button type="button" class="pal-pick" data-p="${p}" data-pal="${pal.id}" title="${pal.name}"><canvas aria-hidden="true"></canvas><span>${pal.name}</span></button>`).join('')}
        </div>
      </section>`).join('')}
    </div>
    <h3>Deck</h3>
    <div class="decks">${DECKS.map(d => `
      <button type="button" class="deck-pick${d.id === save.deck ? ' on' : ''}" data-deck="${d.id}" aria-pressed="${d.id === save.deck}" style="--t:${d.page[0]};--b:${d.page[1]}">
        <span class="fan" aria-hidden="true">${d.faces.slice(0, 4).map(f => `<i>${f.emoji}</i>`).join('')}</span>
        <b>${d.name}</b><small>${d.blurb}</small>
      </button>`).join('')}
    </div>
    <div class="opts"><div>Table ${seg('size', 'Table size', Object.values(SIZES).map(s => [s.id, s.name, `${s.cols * s.rows} cards`]), save.size)}</div></div>
    <div class="toggles">
      <label><input type="checkbox" data-opt="surprises" ${save.surprises ? 'checked' : ''}> Surprises: golden star, items, a gift and a cheeky monkey</label>
    </div>
    <div class="btn-row">
      <button class="cta big" type="button" data-act="start">Play!</button>
      <button class="cta ghost" type="button" data-act="help">How to play</button>
    </div>`, card => {
    card.querySelectorAll('.pal-pick').forEach(b => paintHead(b.querySelector('canvas'), b.dataset.pal));

    const refreshPals = () => card.querySelectorAll('.pal-pick').forEach(b => {
      const p = Number(b.dataset.p), on = save.pals[p] === b.dataset.pal;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
      b.disabled = save.pals.slice(0, n).some((id, k) => k !== p && id === b.dataset.pal);
    });
    refreshPals();
    card.querySelectorAll('.pal-pick').forEach(b => b.addEventListener('click', () => {
      const p = Number(b.dataset.p), k = save.pals.indexOf(b.dataset.pal);
      if (k >= 0 && k !== p) save.pals[k] = save.pals[p];   // swap with a player who isn't playing
      save.pals[p] = b.dataset.pal;
      refreshPals(); onChange();
    }));
    const pick = (attr, key, num, again) => card.querySelectorAll(`[data-${attr}]`).forEach(b => b.addEventListener('click', () => {
      save[key] = num ? Number(b.dataset[attr]) : b.dataset[attr];
      card.querySelectorAll(`[data-${attr}]`).forEach(x => {
        x.setAttribute('aria-pressed', x === b);
        x.classList.toggle('on', x === b);
      });
      onChange();
      if (again) setupScreen(overlay, save, { onStart, onHelp, onChange });
    }));
    pick('players', 'players', true, true); pick('deck', 'deck'); pick('size', 'size');
    card.querySelectorAll('[data-opt]').forEach(i => i.addEventListener('change', () => { save[i.dataset.opt] = i.checked; onChange(); }));
    card.querySelector('[data-act="start"]').addEventListener('click', onStart);
    card.querySelector('[data-act="help"]').addEventListener('click', onHelp);
  });
}

export function menuScreen(overlay, { onResume, onRestart, onSetup, onHelp }) {
  overlay.show(`
    <h2>Menu</h2>
    <div class="btn-col">
      <button class="cta" type="button" data-act="resume">Keep playing</button>
      <div class="btn-row">
        <button class="cta ghost" type="button" data-act="restart">Deal again</button>
        <button class="cta ghost" type="button" data-act="setup">Change pals or deck</button>
        <button class="cta ghost" type="button" data-act="help">How to play</button>
      </div>
    </div>`, card => {
    const on = { resume: onResume, restart: onRestart, setup: onSetup, help: onHelp };
    card.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => on[b.dataset.act]()));
  }, onResume);
}

const power = (emoji, name, text) => `<li><span class="emo" aria-hidden="true">${emoji}</span><span><b>${name}</b> ${text}</span></li>`;

export function helpScreen(overlay, onClose) {
  overlay.show(`
    <h2>How to play</h2>
    <div class="how">
      <ul>
        <li>On your turn, turn up <b>two cards</b>.</li>
        <li>If they <b>match</b>, you keep the pair and go again!</li>
        <li>If they don’t, look closely and remember them — they turn back over and it’s the next player’s turn.</li>
        <li>When every pair is found, the player with the most <b>points</b> wins.</li>
        <li>Playing alone? Find every pair with as few misses as you can to earn ★★★.</li>
      </ul>
      <h3>Surprises</h3>
      <p class="small">Turn these off in the setup for a plain game of pairs.</p>
      <ul class="powers">
        ${power(GOLD.emoji, 'Golden star', `A shiny pair worth ${GOLD_POINTS} points.`)}
        ${power('🎒', 'Item pairs', 'Match them to put that item in your pocket.')}
        ${power(GIFT.emoji, 'Gift', 'A card with no twin: a free item, then keep turning cards.')}
        ${power(MONKEY.emoji, 'Monkey', 'A card with no twin: it mixes up every face-down card and your turn ends!')}
      </ul>
      <p class="small">Match <b>${STREAK} pairs in a row</b> in one turn for a bonus item. You can hold ${MAX_ITEMS} items. Use them on your turn before you turn up a card.</p>
      <h3>Items</h3>
      <ul class="powers">${ITEMS.map(it => power(it.emoji, it.name, it.help + (it.solo ? '' : ' <small>(2–3 players)</small>'))).join('')}</ul>
      <p class="small">Esc opens the menu · M turns the sound on and off · arrow keys and Enter pick cards · 1 and 2 use items.</p>
    </div>
    <div class="btn-row"><button class="cta" type="button" data-act="close">Got it!</button></div>`, card => {
    card.querySelector('[data-act="close"]').addEventListener('click', onClose);
  }, onClose);
}

const SOLO_TITLES = ['', 'All pairs found!', 'Great memory!', 'Super memory!'];

// o: { d, pals, pairs, best, newBest }
export function resultScreen(overlay, o, { onNext, onSetup }) {
  const { d, pals } = o, st = d.stats;
  const name = p => palById(pals[p]).name;
  let html;
  if (d.players === 1) {
    const m = st.misses[0], stars = starsFor(m, o.pairs), [three, two] = starLines(o.pairs);
    html = `
      <div class="podium"><canvas class="champ" data-p="0" data-mood="happy" aria-hidden="true"></canvas></div>
      <div class="stars" aria-label="${stars} stars">${[1, 2, 3].map(k => `<i class="${k <= stars ? 'on' : ''}">★</i>`).join('')}</div>
      <h2 class="title">${SOLO_TITLES[stars]}</h2>
      <p>You found all ${o.pairs} pairs with <b>${m} miss${m === 1 ? '' : 'es'}</b>. ${o.newBest ? '<span class="best">New best!</span>' : o.best !== undefined ? `Your best is ${o.best}.` : ''}</p>
      <p class="small">★★★ up to ${three} misses · ★★ up to ${two}</p>
      <table class="stats"><tbody>
        <tr><th>Cards turned</th><td>${st.flips[0]}</td></tr>
        <tr><th>Longest streak</th><td>${st.best[0]}</td></tr>
        ${d.surprises ? `<tr><th>Items used</th><td>${st.used[0]}</td></tr>` : ''}
      </tbody></table>`;
  } else {
    const order = Array.from({ length: d.players }, (_, p) => p).sort((a, b) => score(d, b) - score(d, a));
    const tie = d.winners.length > 1;
    const title = tie ? `It’s a tie between ${d.winners.map(name).join(' and ')}!` : `${name(d.winners[0])} wins!`;
    const cols = Array.from({ length: d.players }, (_, p) => p);
    const row = (label, f) => `<tr><th>${label}</th>${cols.map(p => `<td>${f(p)}</td>`).join('')}</tr>`;
    html = `
      <div class="podium">${order.map(p => `<canvas class="${d.winners.includes(p) ? 'champ' : ''}" data-p="${p}" data-mood="${d.winners.includes(p) ? 'happy' : 'sad'}" aria-hidden="true"></canvas>`).join('')}</div>
      <h2 class="title">${title}</h2>
      <table class="stats">
        <thead><tr><th></th>${cols.map(p => `<td><span class="dot" style="--side:var(--p${p + 1})"></span> ${name(p)}</td>`).join('')}</tr></thead>
        <tbody>
          ${row('Points', p => score(d, p))}
          ${row('Pairs', p => d.pairs[p].filter(x => x.face !== 'gift').length)}
          ${row('Longest streak', p => st.best[p])}
          ${row('Misses', p => st.misses[p])}
          ${d.surprises ? row('Items used', p => st.used[p]) : ''}
        </tbody>
      </table>
      <p>${name((d.starter + 1) % d.players)} goes first next time.</p>`;
  }
  overlay.show(`${html}
    <div class="btn-row">
      <button class="cta" type="button" data-act="next">Play again!</button>
      <button class="cta ghost" type="button" data-act="look">See the table</button>
      <button class="cta ghost" type="button" data-act="setup">Change pals or deck</button>
    </div>`, card => {
    card.querySelectorAll('.podium canvas').forEach(cv => paintHead(cv, pals[Number(cv.dataset.p)], cv.dataset.mood));
    card.querySelector('[data-act="next"]').addEventListener('click', onNext);
    card.querySelector('[data-act="setup"]').addEventListener('click', onSetup);
    card.querySelector('[data-act="look"]').addEventListener('click', () => overlay.hide());
  });
}
