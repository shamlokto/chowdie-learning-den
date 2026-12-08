/* P1 earth spells: simple life science and music, written fresh for P1 (following science/sci-01, sci-03, sci-04 and
   sci-05 for the life science). Short, picture-led and read aloud, so the options are voiced too. The picture sets the
   scene; it never shows only the answer. options[0] is the answer; pickItem shuffles. */
const life = (n, topic, prompt, pic, options, hint) => ({ n, topic, prompt, pic, options, hint, sayOptions: true });
const music = (n, prompt, pic, options, hint) => ({ n, topic: 'music', prompt, pic, options, hint, sayOptions: true });
const CLAP = 'Say the word slowly and clap each part.';
const PLAY = 'Think about what your hands or mouth do to make the sound.';
const RAW = [
  life(1, 'living', 'Which one is alive?', '🪨 🌳 🚗', ['a tree', 'a rock', 'a toy car'], 'Living things grow and need water.'),
  life(2, 'living', 'Which one was never alive?', '🪨 🐱 🌳', ['a rock', 'a cat', 'a tree'], 'Living things grow, eat or drink, and make new ones like them.'),
  life(3, 'living', 'What do all living things need?', '💧 📺 🧸', ['water', 'a television', 'a toy'], 'Which one could you never live without?'),
  life(4, 'living', 'Which one grows into a new plant?', '🌱', ['a seed', 'a stone', 'a shell'], 'Think of what we plant in the soil.'),
  life(5, 'plants', 'Which part of a plant is under the ground?', '🌱', ['the roots', 'the leaves', 'the flower'], 'It holds the plant in the soil and drinks water.'),
  life(6, 'plants', 'What does a plant need to grow?', '🪴', ['water', 'a book', 'a hat'], 'Think of what we give a plant in a pot every day.'),
  life(7, 'plants', 'What do leaves need to make food?', '🍃', ['sunlight', 'sand', 'toys'], 'Plants grow best by a bright window.'),
  life(8, 'plants', 'Which part of a plant makes seeds?', '🌻', ['the flower', 'the root', 'the stem'], 'Bees visit this part. Then fruit and seeds grow there.'),
  life(9, 'animals', 'Where does a fish live?', '🐟', ['in water', 'in a tree', 'in the sand'], 'A fish breathes with gills and swims with fins.'),
  life(10, 'animals', 'Where does a bird lay its eggs?', '🐦', ['in a nest', 'in a pond', 'in the sea'], 'Birds keep their eggs up high, safe and warm.'),
  life(11, 'animals', 'What covers a bird\'s body?', '🐦', ['feathers', 'scales', 'fur'], 'Think of what helps a bird fly and keeps it warm.'),
  life(12, 'animals', 'What covers a fish\'s body?', '🐟', ['scales', 'feathers', 'fur'], 'Look closely at the picture. What would you feel if you touched it?'),
  life(13, 'animals', 'What covers a cat\'s body?', '🐱', ['fur', 'feathers', 'scales'], 'Think of how a cat feels when you stroke it.'),
  life(14, 'animals', 'A tadpole grows into a…', '💧', ['frog', 'fish', 'bird'], 'A tadpole grows legs, and its tail goes away.'),
  life(15, 'body', 'What do we see with?', '🌈', ['our eyes', 'our ears', 'our nose'], 'Close them, and everything goes dark.'),
  life(16, 'body', 'What do we hear with?', '🎵', ['our ears', 'our eyes', 'our hands'], 'Cover them, and sounds get quiet.'),
  life(17, 'body', 'What do we smell flowers with?', '🌸', ['our nose', 'our ears', 'our feet'], 'Sniff like a puppy. Which part do you use?'),
  life(18, 'body', 'What do we taste with?', '🍦', ['our tongue', 'our elbow', 'our knee'], 'Lick your lips. Which part did you use?'),
  music(19, 'Which one makes a loud sound?', '🔊', ['a big drum', 'a whisper', 'a feather'], 'Loud sounds are big and strong. Soft sounds are small and gentle.'),
  music(20, 'Which song is best for a sleepy baby?', '👶', ['soft and slow', 'loud and fast', 'loud and bangy'], 'A baby falls asleep to gentle sounds.'),
  music(21, 'Which animal makes a high sound?', '🎵', ['a mouse', 'a lion', 'a cow'], 'Small animals often make high, squeaky sounds.'),
  music(22, 'Which animal makes a low sound?', '🎵', ['a cow', 'a bird', 'a mouse'], 'Big animals often make deep, low sounds.'),
  music(23, 'Which one moves fast, like fast music?', '🏃', ['a rabbit', 'a snail', 'a turtle'], 'Think of who wins a race.'),
  music(24, 'Which one moves slowly, like slow music?', '🐾', ['a snail', 'a rabbit', 'a cheetah'], 'Think of who takes all day to cross the path.'),
  music(25, 'Which one do we play by blowing?', '🎶', ['a recorder', 'a drum', 'a triangle'], PLAY),
  music(26, 'Which one do we play by hitting?', '🎶', ['a drum', 'a recorder', 'a trumpet'], PLAY),
  music(27, 'Which one do we play by plucking its strings?', '🎶', ['a guitar', 'a drum', 'a recorder'], PLAY),
  music(28, 'How many claps are in banana?', '🍌', ['3', '2', '1'], CLAP),
  music(29, 'How many claps are in cat?', '🐱', ['1', '2', '3'], CLAP),
  music(30, 'How many claps are in tiger?', '🐯', ['2', '1', '3'], CLAP),
];
export default RAW.map(({ n, ...it }) => ({ id: 'p1-earth-' + String(n).padStart(2, '0'), kind: 'choose', answer: it.options[0], src: 'fresh', ...it }));
