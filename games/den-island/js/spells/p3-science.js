/* P3 earth spells (Science): living and non-living from science/p3-sci01, plants from p3-sci02, animals from p3-sci03.
   Four options; options[0] is the answer and pickItem shuffles. Science words are read aloud, options too. */
const s = (n, topic, src) => (prompt, options, hint) => ({ n, topic, prompt, options, hint, sayOptions: true, src });
const L = n => s(n, 'living', 'science/p3-sci01.html'), P = n => s(n, 'plants', 'science/p3-sci02.html'), A = n => s(n, 'animals', 'science/p3-sci03.html');
const CHECK = 'Use the checklist: living things need air, food and water, grow, reproduce and respond to changes.';
const RAW = [
  L(1)('Which of these is a characteristic of all living things?', ['They grow and reproduce.', 'They can walk from place to place.', 'They have fur or feathers.', 'They are always green.'], 'Think of a plant. It cannot walk and has no fur, but it is alive.'),
  L(2)('Zack plays near a toy car, a mynah, a mimosa plant and a cat. Which one is non-living?', ['the toy car', 'the mynah', 'the mimosa plant', 'the cat'], 'Which one does not grow or have young?'),
  L(3)('Mei touches a mimosa plant, and its leaves fold up. Which characteristic does this show?', ['It responds to changes.', 'It reproduces.', 'It needs food.', 'It grows.'], 'The plant did something because it was touched.'),
  L(4)('Which one shows that a living thing can reproduce?', ['A hen\'s eggs hatch into chicks.', 'A puppy gets bigger every month.', 'A plant droops without water.', 'A cat drinks some milk.'], 'Reproducing means making more of the same kind.'),
  L(5)('Which list has only living things?', ['mynah, gecko, durian tree', 'mynah, rock, durian tree', 'gecko, toy car, fern', 'fern, cloud, cat'], 'Cross out any list with something that does not grow or reproduce.'),
  L(6)('A puppy gets bigger every month. Which characteristic does this show?', ['It grows.', 'It reproduces.', 'It responds to changes.', 'It needs air.'], 'Getting bigger is not making more puppies.'),
  L(7)('What do all living things need to stay alive?', ['air, food and water', 'air, toys and water', 'sunlight, sand and toys', 'food, music and air'], 'Cross out anything you could live without.'),
  L(8)('Which one is non-living?', ['a stone', 'a fern', 'a gecko', 'a mushroom'], CHECK),
  L(9)('A plant droops when it gets no water. Which characteristic does this show?', ['It needs water.', 'It reproduces.', 'It moves from place to place.', 'It has fur.'], 'What did the plant not get? What happened to it?'),
  L(10)('Which of these can reproduce?', ['a mango tree', 'a robot', 'a ball', 'a bicycle'], CHECK),
  P(11)('Which of these plants makes flowers?', ['a rose', 'a fern', 'a pine tree', 'a moss'], 'Ferns and mosses make spores, and pine trees make cones.'),
  P(12)('How does a fern make new plants?', ['with spores', 'with flowers', 'with cones', 'with seeds in fruits'], 'Look for the brown dots under a fern\'s leaves.'),
  P(13)('A tree has needle-like leaves and woody cones. What is it?', ['a non-flowering plant', 'a flowering plant', 'a fern', 'an animal'], 'The tree has cones and no flowers. Is it a fern? Ferns have no cones.'),
  P(14)('Which list has only non-flowering plants?', ['fern, moss, pine tree', 'fern, rose, pine tree', 'moss, durian tree, fern', 'hibiscus, moss, fern'], 'Cross out any list with a plant that makes flowers.'),
  P(15)('A plant makes flowers. Later, fruits with seeds grow. Which group is it in?', ['flowering plants', 'ferns', 'mosses', 'conifers'], 'Which plants make flowers? Ferns, mosses and conifers do not.'),
  P(16)('How does a pine tree make new plants?', ['with seeds in cones', 'with spores', 'with seeds in fruits', 'with flowers'], 'A pine tree is a conifer. Think about what hangs on its branches.'),
  P(17)('Where does a fern grow its spores?', ['under its leaves', 'inside its fruits', 'inside its cones', 'inside its flowers'], 'A fern has no fruits, cones or flowers.'),
  P(18)('Which plant is small and soft, and grows like a green carpet on damp walls?', ['moss', 'fern', 'rose', 'pine tree'], 'Think of the tiniest plant we met in the Botanic Gardens.'),
  P(19)('Which of these is a flowering plant?', ['a durian tree', 'a fern', 'a moss', 'a pine tree'], 'Ferns and mosses make spores, and pine trees make cones.'),
  P(20)('What grows from the flower of a flowering plant?', ['fruits with seeds', 'spores', 'cones', 'needles'], 'Think of a durian or a mango. What comes after the flower?'),
  A(21)('Mei sees an animal with feathers and two wings. Which group is it in?', ['birds', 'mammals', 'reptiles', 'insects'], 'Which group has feathers?'),
  A(22)('Which of these animals is a mammal?', ['a dolphin', 'a goldfish', 'a turtle', 'a frog'], 'One of these breathes air and feeds its babies milk.'),
  A(23)('How many legs does an insect have?', ['six', 'four', 'eight', 'ten'], 'Count the legs on a beetle or an ant.'),
  A(24)('A bat can fly, but it has fur. Which group is a bat in?', ['mammals', 'birds', 'insects', 'reptiles'], 'Which group has hair or fur?'),
  A(25)('Hana finds a gecko with dry, scaly skin and four legs. Which group is it in?', ['reptiles', 'amphibians', 'insects', 'fish'], 'Amphibians have smooth, damp skin. Insects have six legs.'),
  A(26)('A frog has smooth, damp skin and lays its eggs in water. Which group is it in?', ['amphibians', 'reptiles', 'mammals', 'birds'], 'Reptiles have dry, scaly skin. Which group has smooth, damp skin?'),
  A(27)('Which animal breathes with gills?', ['a goldfish', 'a whale', 'a dolphin', 'a turtle'], 'Whales, dolphins and turtles come up to breathe air.'),
  A(28)('Which animal feeds its babies milk?', ['a cat', 'a hen', 'a gecko', 'a goldfish'], 'Only mammals make milk for their babies.'),
  A(29)('Which of these is an insect?', ['a beetle', 'a spider', 'a snail', 'a gecko'], 'Count the legs. An insect has three body parts and a set number of legs.'),
  A(30)('Which group has scales and fins, and lives in water?', ['fish', 'amphibians', 'mammals', 'birds'], 'Which group breathes with gills?'),
];
export default RAW.map(({ n, ...it }) => ({ id: 'p3-science-' + String(n).padStart(2, '0'), kind: 'choose', answer: it.options[0], ...it }));
