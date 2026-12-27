// Christmas Eve — a garland of baubles wound round a giant Christmas tree:
// zigzag up the branches, each row a little shorter, to the star on top.

const ROWS = [90, 75, 60, 45, 30, 15];
const HALF = [42, 37, 31, 25, 18, 11];   // half the width of each row: the tree narrows as you climb
const SAG = 3;                            // the garland droops a little between the ends of a row
const route = [];
ROWS.forEach((y, r) => {
  const w = HALF[r], n = Math.max(2, Math.round(w / 10) + 1);
  const row = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    row.push({ x: 50 - w + 2 * w * t, y: y + Math.sin(Math.PI * t) * SAG });
  }
  if (r % 2) row.reverse();
  route.push(...row);
  // swing round the tip of a branch up to the next row
  if (r < ROWS.length - 1) {
    const side = r % 2 ? -1 : 1;
    route.push({ x: 50 + side * ((w + HALF[r + 1]) / 2 + 4), y: (y + ROWS[r + 1]) / 2 });
  }
});
route.push({ x: 50, y: 5 });

export default {
  id: 'christmas',
  name: 'Christmas Eve',
  icon: '🎄',
  blurb: 'Climb the Christmas tree on reindeer, dodge snowstorms and meet Santa!',
  cells: 60,
  smooth: true,
  route,
  start: { name: 'Toy workshop', icon: '🧸' },
  goal: { name: 'Treetop star', icon: '⭐' },
  kinds: {
    ladder:  { name: 'Reindeer ride', icon: '🦌', desc: 'Hop on and fly up the tree!' },
    slide:   { name: 'Toboggan run',  icon: '🛷', desc: 'Whee — sledge back down.' },
    portal:  { name: 'Elf door',      icon: '🧝', desc: 'The elves pop you out of the other door.' },
    trap:    { name: 'Snowman hug',   icon: '☃️', desc: 'A big snowy hug — miss a turn.' },
    boost:   { name: 'Ice skates',    icon: '⛸️', desc: 'Glide 3 cells ahead.' },
    setback: { name: 'Snowstorm',     icon: '🌨️', desc: 'Brrr! Blown back 3.' },
    box:     { name: 'Present',       icon: '🎁', desc: 'Win an item.' },
    again:   { name: 'Jingle bell',   icon: '🔔', desc: 'Roll again.' },
    santa:   { name: 'Santa',         icon: '🎅', desc: 'Ho ho ho! Presents for everyone, and whoever is last rides the sleigh 4 cells ahead.' }
  },
  features: [
    ['ladder', 4, 15], ['ladder', 18, 31], ['ladder', 33, 46], ['ladder', 40, 52],
    ['slide', 25, 14], ['slide', 30, 19], ['slide', 47, 36], ['slide', 57, 49],
    ['portal', 8, 29],
    ['trap', 17], ['trap', 53],
    ['boost', 6], ['boost', 21], ['boost', 34],
    ['setback', 13], ['setback', 51],
    ['box', 2], ['box', 11], ['box', 24], ['box', 35], ['box', 44], ['box', 55],
    ['again', 27], ['again', 43],
    ['santa', 28], ['santa', 38]
  ]
};
