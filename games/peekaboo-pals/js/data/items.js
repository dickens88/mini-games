// The items. Match an item pair (or open a gift, or make a streak) to get one;
// use it on your turn while no card is turned up. What each one does is in
// core/game.js.
//
// target: none   works at once (or waits for the right moment this turn)
//         card   pick a face-down card
//         rival  pick another player who has a pair
// solo: also turns up when playing alone

export const ITEMS = [
  { id: 'torch', name: 'Flashlight', emoji: '🔦', target: 'card', solo: true, weight: 3, color: '#FFB020',
    help: 'Shine on a card: it and the cards next to it peek up for a moment.' },
  { id: 'magnet', name: 'Magnet', emoji: '🧲', target: 'none', solo: true, weight: 3, color: '#FF4D5E',
    help: 'Turn up a card and its twin wiggles to show where it is.' },
  { id: 'clover', name: 'Clover', emoji: '🍀', target: 'none', solo: true, weight: 2, color: '#2DB86A',
    help: 'Lucky! If you miss this turn, you get another try.' },
  { id: 'double', name: 'Double', emoji: '⚡', target: 'none', solo: false, weight: 2, color: '#FFC21A',
    help: 'Every pair you match this turn scores double.' },
  { id: 'raccoon', name: 'Raccoon', emoji: '🦝', target: 'rival', solo: false, weight: 2, color: '#7A6585',
    help: 'Sneak the last pair a rival matched into your pile.' },
  { id: 'sleepy', name: 'Sleepy', emoji: '💤', target: 'none', solo: false, weight: 2, color: '#8C7CF0',
    help: 'Sprinkle sleepy dust: the next player naps and misses a turn.' }
];

export const itemById = id => ITEMS.find(it => it.id === id);
