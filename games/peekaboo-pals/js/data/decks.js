// The four decks. Each has 18 faces, enough for the big table with no
// surprises. Faces are emoji on a pastel tile; the tile colour is spread
// around the colour wheel so neighbours in the list never look alike.
// page: the page background (top, bottom); back: the card back colours.

const deck = (id, name, blurb, icon, page, back, faces) => ({
  id, name, blurb, icon, page, back,
  faces: faces.map(([emoji, label], k) => ({ id: `${id}${k}`, emoji, label, hue: Math.round((k * 137.5) % 360) }))
});

export const DECKS = [
  deck('forest', 'Forest Friends', 'Foxes, owls and hedgehogs', '🌳', ['#C9F0B0', '#86CF84'], ['#5DBB63', '#3E9A4A'], [
    ['🦊', 'Fox'], ['🐻', 'Bear'], ['🐰', 'Bunny'], ['🦔', 'Hedgehog'], ['🦉', 'Owl'], ['🐿️', 'Chipmunk'],
    ['🐺', 'Wolf'], ['🐸', 'Frog'], ['🐌', 'Snail'], ['🦋', 'Butterfly'], ['🐞', 'Ladybird'], ['🐝', 'Bee'],
    ['🦌', 'Deer'], ['🐗', 'Boar'], ['🐭', 'Mouse'], ['🍄', 'Mushroom'], ['🐛', 'Caterpillar'], ['🐦', 'Bird']
  ]),
  deck('ocean', 'Ocean Party', 'Octopus, crabs and whales', '🐚', ['#A8E6FF', '#5FB8F0'], ['#3D9BE9', '#2672C4'], [
    ['🐙', 'Octopus'], ['🦀', 'Crab'], ['🐠', 'Tropical fish'], ['🐡', 'Pufferfish'], ['🐳', 'Whale'], ['🐬', 'Dolphin'],
    ['🦈', 'Shark'], ['🐢', 'Turtle'], ['🐧', 'Penguin'], ['🦑', 'Squid'], ['🦐', 'Shrimp'], ['🐚', 'Shell'],
    ['🐟', 'Fish'], ['🦞', 'Lobster'], ['🐊', 'Crocodile'], ['⚓️', 'Anchor'], ['⛵️', 'Sailboat'], ['🏝️', 'Island']
  ]),
  deck('farm', 'Happy Farm', 'Cows, pigs and tractors', '🌻', ['#FFE9A8', '#F5BE6B'], ['#F0A033', '#D07A1C'], [
    ['🐮', 'Cow'], ['🐷', 'Pig'], ['🐔', 'Hen'], ['🐴', 'Horse'], ['🐑', 'Sheep'], ['🐐', 'Goat'],
    ['🐶', 'Puppy'], ['🐱', 'Kitty'], ['🐤', 'Chick'], ['🦆', 'Duck'], ['🦃', 'Turkey'], ['🐭', 'Mouse'],
    ['🌻', 'Sunflower'], ['🚜', 'Tractor'], ['🥕', 'Carrot'], ['🌽', 'Corn'], ['🥚', 'Egg'], ['🍎', 'Apple']
  ]),
  deck('sweets', 'Sweet Treats', 'Cupcakes, fruit and lollies', '🍭', ['#FFD3E8', '#E9A6F0'], ['#E965A8', '#C2468A'], [
    ['🍓', 'Strawberry'], ['🍉', 'Watermelon'], ['🍌', 'Banana'], ['🍇', 'Grapes'], ['🍒', 'Cherries'], ['🍍', 'Pineapple'],
    ['🍋', 'Lemon'], ['🍩', 'Doughnut'], ['🍪', 'Cookie'], ['🧁', 'Cupcake'], ['🍭', 'Lolly'], ['🍦', 'Ice cream'],
    ['🍰', 'Cake'], ['🍫', 'Chocolate'], ['🍬', 'Sweetie'], ['🍑', 'Peach'], ['🥝', 'Kiwi'], ['🍿', 'Popcorn']
  ])
];

export const deckById = id => DECKS.find(d => d.id === id) || DECKS[0];

// the special cards, the same in every deck
export const GOLD = { emoji: '🌟', label: 'Golden star' };
export const MONKEY = { emoji: '🐒', label: 'Monkey' };
export const GIFT = { emoji: '🎁', label: 'Gift' };
