/* P3 ice spells (Chinese): radicals and 形声字 from chinese/p3cn01, measure words and AABB/ABB words from p3cn02,
   sentence patterns from p3cn03 (and megan-cn). Four options; options[0] is the answer and pickItem shuffles.
   Measure-word items use nouns with one standard 量词 at P3, and never offer a second one that also works. */
const RAD = 'The radical on the left or top is a clue to the meaning. What is the word about?';
const rad = (n, prompt, options, hint = RAD) => ({ n, topic: 'radicals', prompt, options, hint, src: 'chinese/p3cn01.html' });
const MW = 'Number, then measure word, then the thing. Think about what kind of thing it is.';
const mw = (n, noun, gloss, options) => ({ n, topic: 'measure', prompt: `Which measure word fits? 一___${noun} (${gloss})`, say: `Which measure word fits the gap? It is ${gloss}.`, options, hint: MW, src: 'chinese/p3cn02.html' });
const dup = (n, prompt, say, options, hint) => ({ n, topic: 'doubles', prompt, say, options, hint, src: 'chinese/p3cn02.html' });
const PAT = 'Is it a reason and a result, two things at the same time, or one thing after another?';
const pat = (n, prompt, say, options, src = 'chinese/p3cn03.html') => ({ n, topic: 'patterns', prompt, say, options, hint: PAT, src });
const RAW = [
  rad(1, '河 means a river. Which radical gives the clue to its meaning?', ['氵', '口', '木', '扌'], 'A river is full of something. Which radical stands for it?'),
  rad(2, '吃 means to eat. Which radical gives the clue to its meaning?', ['口', '氵', '木', '亻'], 'Which part of your body do you eat with?'),
  rad(3, '说 means to speak. Which radical gives the clue to its meaning?', ['讠', '木', '扌', '氵'], 'Look at the left side of 说. Which radical is about words and speech?'),
  rad(4, '钟 means a clock or a bell. Which radical gives the clue to its meaning?', ['钅', '木', '氵', '口'], 'Bells are made of something hard and shiny. Look at the left side of 钟.'),
  rad(5, '花 means a flower. Which radical gives the clue to its meaning?', ['艹', '氵', '扌', '口'], 'Flowers grow like grass. Look at the top of 花.'),
  rad(6, 'Which character means sunny?', ['晴', '清', '请', '情'], 'All four sound like 青. The left side tells the meaning. Which one has the sun on the left?'),
  rad(7, 'Which character means to run?', ['跑', '抱', '饱', '泡'], 'All four sound like 包. The left side tells the meaning. We run with our feet.'),
  rad(8, 'Which character means full after eating?', ['饱', '抱', '跑', '泡'], 'All four sound like 包. The left side tells the meaning. Which one has the food part?'),
  mw(9, '书', 'a book', ['本', '条', '朵', '辆']),
  mw(10, '鱼', 'a fish', ['条', '本', '朵', '辆']),
  mw(11, '花', 'a flower', ['朵', '辆', '本', '双']),
  mw(12, '树', 'a tree', ['棵', '张', '杯', '双']),
  mw(13, '自行车', 'a bicycle', ['辆', '朵', '本', '碗']),
  mw(14, '鞋', 'a pair of shoes', ['双', '条', '朵', '杯']),
  mw(15, '纸', 'a sheet of paper', ['张', '朵', '辆', '双']),
  mw(16, '衣服', 'a piece of clothing', ['件', '棵', '碗', '辆']),
  dup(17, 'Make 高兴 (happy) into AABB.', 'Make 高兴, happy, into A A B B.', ['高高兴兴', '高兴高兴', '兴兴高高', '高高兴'], 'Say the first character twice, then the second character twice.'),
  dup(18, 'Make 干净 (clean) into AABB.', 'Make 干净, clean, into A A B B.', ['干干净净', '干净干净', '净净干干', '干净净'], 'Say the first character twice, then the second character twice.'),
  dup(19, 'The apple is bright red. 苹果___的。', 'The apple is bright red. Which word fits the gap?', ['红彤彤', '绿油油', '黄澄澄', '毛茸茸'], 'Look at the first character of each word. It tells the colour.'),
  dup(20, 'The grass is fresh and green. 小草___的。', 'The grass is fresh and green. Which word fits the gap?', ['绿油油', '红彤彤', '黄澄澄', '胖乎乎'], 'Look at the first character of each word. It tells the colour.'),
  pat(21, '妹妹___唱歌，___跳舞。 (She sings and dances at the same time.)', 'My sister sings and dances at the same time. Which pattern fits the gaps?', ['一边…一边…', '因为…所以…', '先…再…', '有的…有的…']),
  pat(22, '弟弟___刷牙，___睡觉。 (He brushes his teeth first, then sleeps.)', 'My brother brushes his teeth first, then goes to sleep. Which pattern fits the gaps?', ['先…再…', '一边…一边…', '因为…所以…', '有的…有的…']),
  pat(23, '___天气很热，___我们去游泳。 (It is hot, so we go swimming.)', 'The weather is hot, so we go swimming. Which pattern fits the gaps?', ['因为…所以…', '先…再…', '一边…一边…', '有的…有的…']),
  pat(24, '我们___洗手，___吃饭。 (We wash our hands first, then eat.)', 'We wash our hands first, then eat. Which pattern fits the gaps?', ['先…再…', '因为…所以…', '一边…一边…', '有的…有的…']),
  pat(25, 'Which word fits? ___天气很冷，所以我穿外套。', 'Because the weather is cold, I wear a jacket. Which word fits the gap?', ['因为', '一边', '先', '再']),
  pat(26, 'Which word fits? 他先吃饭，___看电视。', 'He eats first, then watches television. Which word fits the gap?', ['再', '所以', '因为', '一边']),
  pat(27, 'Which word fits both gaps? 弟弟___走路，___吃苹果。', 'My brother walks and eats an apple at the same time. Which word fits both gaps?', ['一边', '所以', '先', '因为']),
  pat(28, 'Which word fits? 因为我生病了，___我没有去上学。', 'Because I was ill, I did not go to school. Which word fits the gap?', ['所以', '一边', '先', '再']),
  pat(29, 'Which pattern means doing two things at the same time?', undefined, ['一边…一边…', '因为…所以…', '先…再…', '先…然后…'], 'chinese/megan-cn.html'),
  pat(30, 'Which pattern gives a reason and then a result?', undefined, ['因为…所以…', '一边…一边…', '先…再…', '先…然后…'], 'chinese/megan-cn.html'),
];
export default RAW.map(({ n, ...it }) => ({ id: 'p3-ice-' + String(n).padStart(2, '0'), kind: 'choose', answer: it.options[0],
  ...Object.fromEntries(Object.entries(it).filter(([, v]) => v !== undefined)) }));
