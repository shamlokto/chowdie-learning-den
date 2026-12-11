/* Den Island remake, "The Friend Beacon": every saga line, word for word from
   docs/superpowers/specs/2026-12-11-den-island-remake.md section 2.1, and the scenes they make (pure: no DOM).
   who is the den-voices cast name (otter = Chowdie, baddie, daddy = Baddie Daddy, robodaddy, owl = Immortal Dash, mommy,
   robot = a Big Bot); name is who the child sees. A line with w/m has a Wala and a Flamecharge text ({hero} filled in, so
   two clips per line). No line carries a live value. */
const L = (who, text, name) => Object.freeze({ who, text, ...(name ? { name } : {}) });
const H = (who, text) => Object.freeze({ who, w: text.replace(/\{hero\}/g, 'Wala'), m: text.replace(/\{hero\}/g, 'Flamecharge') });

export const SAGA_LINES = Object.freeze({
  // the intro storybook
  'intro.1': L('otter', "Welcome to Den Island! See the tall tower on the hill? That's the Friend Beacon."),
  'intro.2': L('otter', 'Its warm light keeps every robot happy and helpful.'),
  'intro.3': L('daddy', 'Ho ho ho! I built a helper robot to polish the Beacon. Meet Robo-Daddy!'),
  'intro.4': L('robodaddy', 'Beep! Polish, polish… Ooh, what a shiny gold cane you have.'),
  'intro.5': L('robodaddy', "Ho-ho-BEEP! I want to be the REAL Baddie Daddy! I'm taking the four Spark Gems!"),
  'intro.6': L('otter', 'Oh no! He took the gems, and the Beacon went dark!'),
  'intro.7': L('baddie', 'Now the robots are all muddled. They spin and bump and forget their friends!'),
  'intro.8': L('otter', "They're not bad. They just need a reboot."),
  'intro.9': H('owl', '{hero}, answer well and your spells will be strong. Find the four gems and light the Beacon.'),
  'intro.10': L('otter', "Before the Lantern Festival! First, let's fix the bridge to the village. Come on!"),
  // chapter 1: Blossom Meadows
  'ch1.1': L('baddie', 'You fixed the bridge! Welcome to Sunny Village.'),
  'ch1.2': L('owl', 'Every wizard needs a staff. Choose one: Ice, Fire or Earth.'),
  'ch1.3': L('otter', "Chapter one! The meadows are full of muddled robots. Let's go!"),
  'ch1.b1': L('robot', 'BEEP. I am big. I am round. I am sitting on a gem.', 'Chonk King'),
  'ch1.b2': H('otter', 'Lots of spells, {hero}! Keep casting!'),
  'ch1.e1': L('robot', 'Whirr… I feel much better. Here, this gem was tickling me.', 'Chonk King'),
  'ch1.e2': L('otter', 'The Leaf Gem! Look, the Beacon is glowing green!'),
  'ch1.e3': L('baddie', "Next is Daddy's workshop. Uh-oh. It sounds very clanky over there."),
  // chapter 2: Gearwork Canyon
  'ch2.1': L('owl', 'Here is the Earth Staff. Earth spells love science questions.'),
  'ch2.2': L('daddy', 'My workshop robots are all in a muddle. Sorry, everyone!'),
  'ch2.b1': L('robot', 'BEEP! Everything sticks to me. Even gems!', 'Professor Magnet'),
  'ch2.b2': L('baddie', 'Earth spells! And walk away from his magnet!'),
  'ch2.e1': L('robot', 'Thank you! I will only pick up paper clips now.', 'Professor Magnet'),
  'ch2.e2': L('otter', 'The Gear Gem! Two gems back in the Beacon!'),
  'ch2.e3': L('baddie', 'The next gem went up to the snowy falls. Brrr!'),
  // chapter 3: Frostpeak Falls
  'ch3.1': L('owl', 'The Ice Staff. Ice spells love Chinese words.'),
  'ch3.b1': L('robot', "Brrr-BEEP! My snow is too cosy. I'm keeping the gem!", 'Snowglobe'),
  'ch3.b2': H('otter', 'Ice spells, {hero}! Watch out for his little snow bots.'),
  'ch3.e1': L('robot', 'Beep… that was fun. Thank you!', 'Snowglobe'),
  'ch3.e2': L('otter', 'The Snow Gem! Three gems. Just one more!'),
  'ch3.e3': L('baddie', 'I saw the last gem go to a pirate ship in the cove!'),
  // chapter 4: Inkwater Cove
  'ch4.1': L('owl', 'The Fire Staff. Fire spells love English words.'),
  'ch4.b1': L('robot', 'Ahoy-BEEP! My ink umbrella stops wobbly spells!', 'Captain Inkblot'),
  'ch4.b2': L('otter', 'Only spells right the first time get through. Take your time!'),
  'ch4.e1': L('robot', 'Thank you! My ink is all tidy now.', 'Captain Inkblot'),
  'ch4.e2': H('otter', 'All four gems! To the Beacon, {hero}!'),
  // the finale, after the Robo-Daddy fight
  'fin.1': L('owl', 'The four gems are home. The Friend Beacon shines again!'),
  'fin.2': L('mommy', 'Lanterns, everyone! The festival can begin!'),
  'fin.3': L('baddie', 'Can we have cookies now?'),
  'fin.4': L('robodaddy', 'Beep. May I be the Beacon polisher? Just polishing. No more gems.'),
  'fin.5': H('otter', '{hero}, you saved the island! The Robot Rumble and the Deep Mine are open for more adventures.'),
  // the chapter cards
  'card.1': L('otter', 'Chapter one! Blossom Meadows!'),
  'card.2': L('otter', 'Chapter two! Gearwork Canyon!'),
  'card.3': L('otter', 'Chapter three! Frostpeak Falls!'),
  'card.4': L('otter', 'Chapter four! Inkwater Cove!'),
  'card.fin': L('otter', "The Beacon! Let's climb!"),
  // small lines (toasts with voice, once each)
  'dash.have': L('owl', 'You have this staff already. Have some coins instead!'),
  'lair.locked': L('otter', 'A Big Bot lives here. Reboot more robots first!'),
  'lair.open': L('otter', 'The way to the Big Bot is open!'),
  'gem.got': L('otter', 'A Spark Gem! Back to the Beacon it goes!'),
  'region.wrong': L('otter', "These robots are tricky. Let's finish our chapter first!"),
  'beacon.far': L('otter', 'Look up! You can see the Beacon from here.'),
});

export const SAGA_SPEAKERS = { otter: 'Chowdie', baddie: 'Baddie', daddy: 'Baddie Daddy', owl: 'Immortal Dash', mommy: 'Mommy', robodaddy: 'Robo-Daddy', robot: 'Robot' };
const HERO = { wala: 'Wala', flamecharge: 'Flamecharge' };
export function sagaLineText(id, hero) {
  const l = SAGA_LINES[id];
  if (!l) return '';
  return l.text !== undefined ? l.text : (hero === 'flamecharge' ? l.m : l.w);
}
export const sagaSpeaker = id => { const l = SAGA_LINES[id]; return l ? (l.name || SAGA_SPEAKERS[l.who] || '') : ''; };
export const heroName = hero => HERO[hero === 'flamecharge' ? 'flamecharge' : 'wala'];

/* the chapter cards: what the card says (shown) and the line Chowdie says (voiced) */
export const CARDS = Object.freeze({
  1: { kicker: 'Chapter 1', name: 'Blossom Meadows', goal: 'Reboot 3 robots', line: 'card.1', region: 'meadows', icon: 'leaf', art: 'ch1' },
  2: { kicker: 'Chapter 2', name: 'Gearwork Canyon', goal: 'Reboot 4 robots', line: 'card.2', region: 'gear', icon: 'cog', art: 'ch2' },
  3: { kicker: 'Chapter 3', name: 'Frostpeak Falls', goal: 'Reboot 4 robots', line: 'card.3', region: 'frost', icon: 'snow', art: 'ch3' },
  4: { kicker: 'Chapter 4', name: 'Inkwater Cove', goal: 'Reboot 5 robots', line: 'card.4', region: 'ink', icon: 'drop', art: 'ch4' },
  fin: { kicker: 'Finale', name: 'Light the Beacon', goal: 'Climb Beacon Hill', line: 'card.fin', region: 'beacon', icon: 'lamp', art: 'beacon' },
  newstory: { kicker: 'Den Island', name: 'The island has a new story!', goal: 'The Friend Beacon', line: null, region: 'beacon', icon: 'lamp', art: 'beacon' },
});
/* the card line as the child reads it: "Chapter 1 · Blossom Meadows · Reboot 3 robots" */
export const cardText = k => { const c = CARDS[k]; return c ? [c.kicker, c.name, c.goal].join(' · ') : ''; };

/* the scenes: storybook pages. A page: { id, art (art.js id), region (fallback colour), lines, clip (art.js id) }.
   after: what follows the last page ('card:<k>'); action on a line: something the game does after that line shows. */
const P = (id, art, region, lines, extra) => Object.freeze({ id, art, region, lines: Object.freeze(lines), ...extra });
export const SCENES = Object.freeze({
  intro: { title: 'The Friend Beacon', pages: [
    P('intro-1', 'intro-1', 'beacon', ['intro.1', 'intro.2']),
    P('intro-2', 'intro-2', 'gear', ['intro.3', 'intro.4']),
    P('intro-3', 'intro-3', 'dusk', ['intro.5', 'intro.6'], { clip: 'dark' }),
    P('intro-4', 'intro-4', 'meadows', ['intro.7', 'intro.8']),
    P('intro-5', 'intro-5', 'dawn', ['intro.9', 'intro.10']),
  ] },
  newstory: { title: 'A new story', pages: [], after: 'card:newstory' },
  'ch1.open': { title: 'Chapter 1 begins', pages: [P('ch1-open', 'ch1', 'meadows', ['ch1.1', 'ch1.2', 'ch1.3'])], actions: { 'ch1.2': 'pickStaff' }, after: 'card:1' },
  'ch1.boss': { title: 'Chonk King', pages: [P('ch1-boss', 'boss-chonk', 'meadows', ['ch1.b1', 'ch1.b2'], { cut: true })] },
  'ch1.end': { title: 'The Leaf Gem', pages: [P('ch1-end', 'boss-chonk', 'meadows', ['ch1.e1', 'ch1.e2', 'ch1.e3'], { cut: true, gem: 'leaf' })] },
  'ch2.open': { title: 'Chapter 2 begins', pages: [P('ch2-open', 'ch2', 'gear', ['ch2.1', 'ch2.2'])], after: 'card:2' },
  'ch2.boss': { title: 'Professor Magnet', pages: [P('ch2-boss', 'boss-magnet', 'gear', ['ch2.b1', 'ch2.b2'], { cut: true })] },
  'ch2.end': { title: 'The Gear Gem', pages: [P('ch2-end', 'boss-magnet', 'gear', ['ch2.e1', 'ch2.e2', 'ch2.e3'], { cut: true, gem: 'gear' })] },
  'ch3.open': { title: 'Chapter 3 begins', pages: [P('ch3-open', 'ch3', 'frost', ['ch3.1'])], after: 'card:3' },
  'ch3.boss': { title: 'Snowglobe', pages: [P('ch3-boss', 'boss-snowglobe', 'frost', ['ch3.b1', 'ch3.b2'], { cut: true })] },
  'ch3.end': { title: 'The Snow Gem', pages: [P('ch3-end', 'boss-snowglobe', 'frost', ['ch3.e1', 'ch3.e2', 'ch3.e3'], { cut: true, gem: 'snow' })] },
  'ch4.open': { title: 'Chapter 4 begins', pages: [P('ch4-open', 'ch4', 'ink', ['ch4.1'])], after: 'card:4' },
  'ch4.boss': { title: 'Captain Inkblot', pages: [P('ch4-boss', 'boss-inkblot', 'ink', ['ch4.b1', 'ch4.b2'], { cut: true })] },
  'ch4.end': { title: 'The Ink Gem', pages: [P('ch4-end', 'boss-inkblot', 'ink', ['ch4.e1', 'ch4.e2'], { cut: true, gem: 'ink' })], after: 'card:fin' },
  fin: { title: 'The Beacon shines', pages: [
    P('fin-1', 'beacon', 'night', ['fin.1'], { clip: 'relight' }),
    P('fin-2', 'festival', 'night', ['fin.2', 'fin.3']),
    P('fin-3', 'polisher', 'dawn', ['fin.4', 'fin.5']),
  ] },
});
export const SCENE_IDS = Object.keys(SCENES);
/* the order "Story so far" lists them in */
export const STORY_ORDER = ['intro', 'ch1.open', 'ch1.boss', 'ch1.end', 'ch2.open', 'ch2.boss', 'ch2.end', 'ch3.open', 'ch3.boss', 'ch3.end',
  'ch4.open', 'ch4.boss', 'ch4.end', 'fin'];
/* every line id a scene uses, in order */
export const sceneLines = id => (SCENES[id] ? SCENES[id].pages.flatMap(p => p.lines) : []);
