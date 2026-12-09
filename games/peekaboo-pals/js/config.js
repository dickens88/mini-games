// Numbers shared by the rules, the drawing and the menus.

export const MAX_PLAYERS = 3;
export const MAX_ITEMS = 2;              // items a player can hold at once
export const STREAK = 3;                 // matches in a row in one turn that earn a bonus item
export const GOLD_POINTS = 3;

export const SIDE = ['#FF5E8A', '#3D8BFF', '#2DB86A'];   // player 1 pink, 2 blue, 3 green

// cards on the table; pals = plain pairs, items = item pairs, singles = monkey + gift
export const SIZES = {
  small:  { id: 'small',  name: 'Small',  cols: 4, rows: 4, pals: 6,  items: 1, singles: false },
  medium: { id: 'medium', name: 'Medium', cols: 6, rows: 4, pals: 8,  items: 2, singles: true },
  large:  { id: 'large',  name: 'Big',    cols: 6, rows: 6, pals: 13, items: 3, singles: true }
};
// without surprises every card is a plain pair
export const PLAIN = { small: 8, medium: 12, large: 18 };

// solo: stars for few misses, as a share of the pairs on the table
export const STARS = [0.8, 1.5];         // ≤ pairs×0.8 misses → 3 stars, ≤ pairs×1.5 → 2 stars
export const starLines = pairs => [Math.floor(pairs * STARS[0]), Math.floor(pairs * STARS[1])];
export const starsFor = (misses, pairs) => { const [a, b] = starLines(pairs); return misses <= a ? 3 : misses <= b ? 2 : 1; };
