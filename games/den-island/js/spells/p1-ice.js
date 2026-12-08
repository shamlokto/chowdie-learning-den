/* P1 ice spells (Chinese): pinyin from chinese/py01 and py02, and P1 words from cn01-cn08. options[0] is the answer;
   pickItem shuffles. Tone items voice one character; their options (tone names) are voiced too. */
const TONE_HINT = 'Tap the speaker and listen. Is the voice flat, going up, dipping then rising, or falling fast?';
const tone = (n, ch, gloss, options) => ({ n, topic: 'tones', prompt: `Listen: ${ch}, ${gloss}. Which tone is it?`, options, hint: TONE_HINT, sayOptions: true, src: 'chinese/py01.html' });
const py = (n, topic, prompt, options, hint, src = 'chinese/py01.html') => ({ n, topic, prompt, options, hint, src });
const word = (n, prompt, pic, options, hint, src) => ({ n, topic: 'words', prompt, pic, options, hint, src });
const RAW = [
  tone(1, '马', 'the horse', ['third tone', 'first tone', 'fourth tone']),
  tone(2, '妈', 'mum', ['first tone', 'second tone', 'fourth tone']),
  tone(3, '鱼', 'the fish', ['second tone', 'third tone', 'first tone']),
  tone(4, '大', 'big', ['fourth tone', 'second tone', 'third tone']),
  tone(5, '水', 'water', ['third tone', 'second tone', 'fourth tone']),
  tone(6, '八', 'eight', ['first tone', 'third tone', 'fourth tone']),
  tone(7, '牛', 'the cow', ['second tone', 'first tone', 'fourth tone']),
  py(8, 'sounds', 'Which one is a single vowel, a 单韵母?', ['o', 'b', 'sh'], 'A single vowel is one open sound. You can sing it for a long time.'),
  py(9, 'sounds', 'Which one is a 声母, a starting sound?', ['m', 'a', 'e'], 'Vowels are 韵母. A 声母 comes before the vowel.'),
  py(10, 'sounds', 'Which one is a double vowel, a 复韵母?', ['ai', 'a', 'zh'], 'A 复韵母 is two vowel sounds slid together, like the vowels in 爱 and 猫.', 'chinese/py02.html'),
  py(11, 'sounds', 'Which one is a nose vowel, a 鼻韵母?', ['ang', 'ai', 'ü'], 'A 鼻韵母 ends with a sound in your nose, like the end of 山 and 方.', 'chinese/py02.html'),
  py(12, 'sounds', 'How many 声母 are there?', ['23', '21', '26'], 'Think of the three groups of 声母 we learned.'),
  py(13, 'sounds', 'Which one do we read whole, a 整体认读音节?', ['zhi', 'zhu', 'zha'], 'Some syllables are read whole. We do not split them into a 声母 and a 韵母.', 'chinese/py02.html'),
  py(14, 'sounds', 'Which spelling is right for 鱼, the fish?', ['yú', 'yǘ', 'yü'], 'After the starting sound of 衣, we drop the two dots.', 'chinese/py02.html'),
  py(15, 'sounds', 'Which one is not a 声母?', ['ü', 'zh', 'sh'], 'One of them is a vowel.'),
  word(16, 'Which word means horse?', '🐴', ['马', '鱼', '狗'], 'Look at the picture. Then look at the shape of each word.', 'chinese/cn01.html'),
  word(17, 'Which word means fish?', '🐟', ['鱼', '马', '猫'], 'Look at the picture. Then look at the shape of each word.', 'chinese/cn06.html'),
  word(18, 'Which word means cat?', '🐱', ['猫', '鱼', '马'], 'Look at the picture. Many animal words have the animal part 犭 on the left.', 'chinese/cn06.html'),
  word(19, 'Which word means banana?', '🍌', ['香蕉', '苹果', '葡萄'], 'Look at the picture. Say the word in Chinese, then find it.', 'chinese/cn04.html'),
  word(20, 'Which word means apple?', '🍎', ['苹果', '香蕉', '西瓜'], 'Look at the picture. Say the word in Chinese, then find it.', 'chinese/cn04.html'),
  word(21, 'Which word means elephant?', '🐘', ['大象', '猴子', '老虎'], 'Look at the picture. Say the animal\'s name in Chinese, then find it.', 'chinese/cn06.html'),
  word(22, 'Which word means monkey?', '🐒', ['猴子', '大象', '熊猫'], 'Look at the picture. Say the animal\'s name in Chinese, then find it.', 'chinese/cn06.html'),
  word(23, 'Which word means eyes?', '👀', ['眼睛', '耳朵', '鼻子'], 'Look at the picture. We use them to 看, to look.', 'chinese/cn07.html'),
  word(24, 'Which word means ears?', '👂', ['耳朵', '眼睛', '嘴巴'], 'Look at the picture. We use them to 听, to listen.', 'chinese/cn07.html'),
  word(25, 'Which word means raining?', '🌧️', ['下雨', '太阳', '月亮'], 'Look at the picture. What is falling from the clouds?', 'chinese/cn05.html'),
  word(26, 'Which word means teacher?', '👩‍🏫', ['老师', '同学', '朋友'], 'Look at the picture. Who stands at the board?', 'chinese/cn03.html'),
  word(27, 'Which word means pencil?', '✏️', ['铅笔', '书包', '球'], 'Look at the picture. We write with it.', 'chinese/cn03.html'),
  word(28, 'Which word means happy?', '😄', ['开心', '难过', '生气'], 'Look at the face. Is it smiling, crying or cross?', 'chinese/cn07.html'),
  word(29, 'Which word means goodbye?', '👋', ['再见', '你好', '谢谢'], 'What do you say when you go home after school?', 'chinese/cn01.html'),
  word(30, 'Which word means mooncake?', '🥮', ['月饼', '月亮', '雨伞'], 'Look at the picture. It is a food, so look for the food part on the left.', 'chinese/cn05.html'),
];
export default RAW.map(({ n, ...it }) => ({ id: 'p1-ice-' + String(n).padStart(2, '0'), kind: 'choose', answer: it.options[0], ...it }));
