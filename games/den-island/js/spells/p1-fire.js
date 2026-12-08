/* P1 fire spells (English): from english/p1-eng01 (letter sounds), p1-eng02 (sight words), p1-eng03 (naming words) and
   p1-eng04 (first sentences). options[0] is the answer; pickItem shuffles. Sight-word items are 'find' items: the voice
   names the word (say) the way a teacher would, the screen does not, and options are never voiced. */
const SLOW = 'Say the word slowly. Listen to the very first sound.';
const snd = (n, prompt, say, pic, options, hint = SLOW) => ({ n, topic: 'sounds', prompt, say, pic, options, hint, src: 'english/p1-eng01.html' });
const sight = (n, w, options) => ({ n, topic: 'sight', kind: 'find', prompt: 'Listen. Tap the word you hear.', say: `Find the word ${w}.`, options: [w, ...options],
  hint: 'Tap the speaker to hear it again. Check every letter, from the start to the end.', src: 'english/p1-eng02.html' });
const nm = (n, prompt, options, hint, pic) => ({ n, topic: 'naming', prompt, options, hint, ...(pic ? { pic } : {}), src: 'english/p1-eng03.html' });
const sen = (n, prompt, options, hint) => ({ n, topic: 'sentences', prompt, options, hint, src: 'english/p1-eng04.html' });
const RAW = [
  snd(1, 'What is the first sound of this word?', 'Bus. What is the first sound of bus?', '🚌', ['b', 'p', 'd']),
  snd(2, 'What is the first sound of this word?', 'Fish. What is the first sound of fish?', '🐟', ['f', 'v', 'h']),
  snd(3, 'What is the first sound of this word?', 'Sun. What is the first sound of sun?', '☀️', ['s', 'z', 'm']),
  snd(4, 'What is the first sound of this word?', 'Moon. What is the first sound of moon?', '🌙', ['m', 'n', 'w']),
  snd(5, 'Which vowel is in the middle of this word?', 'Hat. Which vowel is in the middle of hat?', '🎩', ['a', 'o', 'u'], 'Say the word slowly. Listen to the sound in the middle.'),
  snd(6, 'Which vowel is in the middle of this word?', 'Pig. Which vowel is in the middle of pig?', '🐷', ['i', 'e', 'o'], 'Say the word slowly. Listen to the sound in the middle.'),
  snd(7, 'Which word ends with the sound tuh?', undefined, undefined, ['cat', 'cap', 'can'], 'Say each word. Which one finishes with the tuh sound?'),
  snd(8, 'Blend the sounds: duh, short o, guh. Which word is it?', undefined, undefined, ['dog', 'dig', 'dug'], 'The middle sound is the short o. Which word has the vowel o?'),
  sight(9, 'said', ['sad', 'say']),
  sight(10, 'was', ['saw', 'as']),
  sight(11, 'they', ['then', 'the']),
  sight(12, 'have', ['has', 'had']),
  sight(13, 'one', ['on', 'once']),
  sight(14, 'look', ['lock', 'like']),
  sight(15, 'come', ['came', 'cone']),
  sight(16, 'here', ['her', 'there']),
  nm(17, 'Which word is a naming word, a noun?', ['cat', 'sad', 'big'], 'A noun names a person, an animal, a place or a thing.'),
  nm(18, 'Which word names a place?', ['school', 'dog', 'ball'], 'A place is somewhere we can go.'),
  nm(19, 'Which word names a person?', ['teacher', 'cup', 'garden'], 'A person is someone, like you or me.'),
  nm(20, 'Which word names an animal?', ['hen', 'bag', 'book'], 'An animal is alive and can move about on its own.'),
  nm(21, 'I have ___ egg. Which word fits?', ['an', 'a', 'two'], 'Egg starts with a vowel sound. Read the sentence with each word.'),
  nm(22, 'Look at the picture. Which word means many?', ['balls', 'ball', 'a ball'], 'Count them. More than one needs an s at the end.', '⚽⚽⚽'),
  nm(23, 'Which word is a name, so it starts with a capital letter?', ['Zack', 'dog', 'ball'], 'Which word is the name of one special person?'),
  sen(24, 'Which sentence is written right?', ['Zack can sleep.', 'zack can sleep.', 'Zack can sleep'], 'Check the first letter and the end of the sentence.'),
  sen(25, 'What goes at the end of a sentence?', ['a full stop', 'a capital letter', 'a space'], 'It is a small dot.'),
  sen(26, 'Which one has the words in the right order?', ['Hana can swim.', 'Swim can Hana.', 'Can swim Hana.'], 'Say who first. Then say what they do.'),
  sen(27, 'Which sentence is written right?', ['Mei and I play.', 'Mei and i play.', 'mei and I play.'], 'Names start with a capital letter. The word I is always a capital too.'),
  sen(28, 'Which one is a sentence?', ['Mei can see Zack.', 'the big red', 'on the bus'], 'Which one says who and what they do?'),
  sen(29, 'Arjun ___ a book. Which word fits?', ['reads', 'happy', 'book'], 'Read the sentence with each word. Which one tells what Arjun does?'),
  sen(30, 'Which sentence ends the right way?', ['Mei sings.', 'Mei sings', 'Mei sings,'], 'Look at the very end. What does a sentence end with?'),
];
export default RAW.map(({ n, ...it }) => ({ id: 'p1-fire-' + String(n).padStart(2, '0'), kind: 'choose', answer: it.options[0],
  ...Object.fromEntries(Object.entries(it).filter(([, v]) => v !== undefined)) }));
