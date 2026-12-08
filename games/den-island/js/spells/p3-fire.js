/* P3 fire spells (English): past and present from english/p3-eng01, "is it happening now?" from p3-eng02, subject-verb
   agreement from p3-eng03, and answering in full sentences from p3-eng04. Each is one sentence with a gap and four forms
   of one verb, or four answers of which only one is a full, correct sentence. options[0] is the answer. */
const TENSE = 'Look for the clue words. Is it finished, or does it happen again and again?';
const NOW = 'Look for the clue words. Is it happening right now, or was it in progress in the past?';
const AGREE = 'Find the subject. Is it one, or more than one?';
const FULL = 'A full answer starts with words from the question, uses the right tense, begins with a capital letter and ends with a full stop.';
const g = (n, topic, prompt, options, hint, src) => ({ n, topic, prompt, options, hint, src });
const t = (n, prompt, options) => g(n, 'tense', prompt, options, TENSE, 'english/p3-eng01.html');
const w = (n, prompt, options, hint = NOW) => g(n, 'now', prompt, options, hint, 'english/p3-eng02.html');
const a = (n, prompt, options, hint = AGREE) => g(n, 'agreement', prompt, options, hint, 'english/p3-eng03.html');
const f = (n, prompt, options) => g(n, 'answers', prompt + ' Which answer is a full, correct sentence?', options, FULL, 'english/p3-eng04.html');
const RAW = [
  t(1, 'Yesterday, Mei ___ to the beach with Dad.', ['went', 'goes', 'go', 'going']),
  t(2, 'Zack ___ football every Saturday, and he loves it.', ['plays', 'played', 'play', 'playing']),
  t(3, 'Last night, Arjun ___ a big bowl of noodles.', ['ate', 'eats', 'eat', 'eating']),
  t(4, 'Mei ___ her teeth every morning, and she likes the minty taste.', ['brushes', 'brushed', 'brush', 'brushing']),
  t(5, 'Two days ago, Hana ___ a rainbow over the park.', ['saw', 'sees', 'see', 'seeing']),
  g(6, 'tense', 'Did you ___ the bus to school this morning?', ['take', 'took', 'takes', 'taking'], 'Did already shows the past. After did, the verb goes back to its plain form.', 'english/p3-eng01.html'),
  t(7, 'Last week, the boys ___ late for school.', ['were', 'was', 'are', 'is']),
  t(8, 'My brother ___ to school by bus every day, and he sits at the front.', ['goes', 'went', 'go', 'going']),
  w(9, 'Look! The ducks ___ in the pond.', ['are swimming', 'swam', 'is swimming', 'swims']),
  w(10, 'Listen! Mei ___ a song in the next room.', ['is singing', 'sang', 'are singing', 'sing']),
  w(11, 'Right now, I ___ a book about sharks.', ['am reading', 'is reading', 'are reading', 'reads']),
  w(12, 'At the moment, Zack and Arjun ___ football.', ['are playing', 'is playing', 'played', 'plays']),
  w(13, 'While Arjun ___, the lights went out.', ['was reading', 'is reading', 'reads', 'were reading']),
  w(14, 'Hana ___ laksa. It is her favourite food.', ['likes', 'is liking', 'are liking', 'liked'], 'Like is a feeling word. Feeling words stay simple, even now.'),
  w(15, 'Look! The baby ___ in her cot.', ['is sleeping', 'slept', 'are sleeping', 'sleep']),
  a(16, 'The dog ___ at the postman every day.', ['barks', 'bark', 'barking', 'are barking']),
  a(17, 'The children ___ two pet rabbits.', ['have', 'has', 'having', 'is having']),
  a(18, 'Everyone ___ here today.', ['is', 'are', 'were', 'be'], 'Words like everyone and each talk about one at a time.'),
  a(19, 'Each child ___ a new book.', ['has', 'have', 'having', 'are having'], 'Words like everyone and each talk about one at a time.'),
  a(20, 'There ___ three ducks in the pond.', ['are', 'is', 'was', 'be'], 'Look at the noun that comes after the gap. Is it one, or more than one?'),
  a(21, 'The box of pencils ___ on the desk.', ['is', 'are', 'were', 'be'], 'Find the real subject: the thing on the desk, not the word next to the gap.'),
  a(22, 'Mei and Zack ___ good friends.', ['are', 'is', 'was', 'am'], 'Two names joined by and make more than one.'),
  a(23, 'She ___ not like durian.', ['does', 'do', 'doing', 'done']),
  f(24, 'Where did Zack stand?', ['Zack stood at the school gate.', 'At the school gate.', 'Zack stand at the school gate.', 'zack stood at the school gate.']),
  f(25, 'How did Zack feel?', ['Zack felt worried.', 'Worried.', 'Zack feel worried.', 'Zack felt worried']),
  f(26, 'What colour was Mei\'s umbrella?', ['Mei\'s umbrella was yellow.', 'Yellow.', 'Mei\'s umbrella is yellow', 'Mei umbrella was yellow.']),
  f(27, 'Why did Zack feel worried?', ['Zack felt worried because he had forgotten his umbrella.', 'Because he had forgotten his umbrella.', 'Zack felt worried because he forgets his umbrella.', 'Zack felt worried because he had forgotten his umbrella']),
  f(28, 'Where did Zack and Mei walk to?', ['They walked to the bus stop.', 'To the bus stop.', 'They walk to the bus stop.', 'they walked to the bus stop.']),
  f(29, 'What did Zack give Mei?', ['Zack gave Mei a packet of kaya biscuits.', 'A packet of kaya biscuits.', 'Zack give Mei a packet of kaya biscuits.', 'Zack gave Mei a packet of kaya biscuits']),
  f(30, 'When did it rain heavily?', ['It rained heavily on Monday afternoon.', 'On Monday afternoon.', 'It rains heavily on Monday afternoon.', 'it rained heavily on Monday afternoon.']),
];
export default RAW.map(({ n, ...it }) => ({ id: 'p3-fire-' + String(n).padStart(2, '0'), kind: 'choose', answer: it.options[0], ...it }));
