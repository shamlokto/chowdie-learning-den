/* Chowdie's Hawker Stall: words and menu. Owned by the story team: edit the text in place and keep the keys.
   Prices are in cents ($0.60 to $6). Placeholder version from the software team. */
window.HAWKER_CONTENT = {
  dishes: [
    { id: 'satay',       name: 'Satay',            unit: 'satay stick',  plural: 'satay sticks',  price: 80 },
    { id: 'currypuff',   name: 'Curry puff',       unit: 'curry puff',   plural: 'curry puffs',   price: 150 },
    { id: 'kaya',        name: 'Kaya toast',       unit: 'kaya toast',   plural: 'kaya toasts',   price: 120 },
    { id: 'chicken',     name: 'Chicken wing',     unit: 'chicken wing', plural: 'chicken wings', price: 140 },
    { id: 'prata',       name: 'Roti prata',       unit: 'prata',        plural: 'pratas',        price: 130 },
    { id: 'laksa',       name: 'Laksa',            unit: 'bowl of laksa', plural: 'bowls of laksa', price: 550 },
    { id: 'ice-kachang', name: 'Ice kachang',      unit: 'ice kachang',  plural: 'ice kachangs',  price: 300 },
    { id: 'chendol',     name: 'Chendol',          unit: 'chendol',      plural: 'chendols',      price: 280 },
  ],
  customers: [
    { id: 1, name: 'Auntie Mei' }, { id: 2, name: 'Uncle Raj' }, { id: 3, name: 'Hana' },
    { id: 4, name: 'Zack' }, { id: 5, name: 'Grandpa Tan' }, { id: 6, name: 'Mrs Lim' },
  ],
  lines: {
    welcome: 'Welcome to our hawker stall! Let\'s serve our customers.',
    happy: ['Thank you! Just right!', 'Shiok! That\'s exactly what I wanted.', 'Perfect, thank you!'],
    sad: ['Oh dear, that\'s not what I ordered.', 'Hmm, never mind. Maybe next time!'],
    second: 'Let\'s try once more. Look at the picture.',
    passed: 'Stall closed! You served them well.',
    notYet: 'Good try! Serve at least 6 customers right to open the next stage.',
  },
};
