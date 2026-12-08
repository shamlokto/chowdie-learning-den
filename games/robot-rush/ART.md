# Baddie's Robot Rush: art list

The pictures for Game 2 in `docs/superpowers/specs/2026-12-08-den-maths-games-design.md`. Owner: the artwork team.

**What the game shows:** Baddie's robots march along a path toward the Den. The child stops each one by answering the sum it carries; the sum is drawn by code on a blank panel on the robot's chest. Robots must be friendly-funny, never scary: round shapes, big eyes, wobbly walks, bright toy colours.

**File names** are proposed under `games/robot-rush/art/` (to agree with the software team). The game draws placeholders until each file lands.

**Style (in every prompt):** warm children's picture-book gouache, soft brush texture, gentle colours, the Den's look. No text, no letters, no numbers, no logos. Objects are one item on a plain flat pale cream background (cut out afterwards); scenes are 1280x720.

## Already available (Den art)

| file to use | from | notes |
|---|---|---|
| baddie.webp | `img/crew/baddie.webp` | Baddie the vampire, transparent; he watches from the side with a remote control drawn by code, or as is |
| chowdie.webp | `img/crew/chowdie.webp` | Chowdie cheering the child on, transparent |
| den-treehouse | `img/den/tree.webp` | the Den treehouse (tall, opaque); usable as a far-off goal on small screens until R1 lands |

## To paint (Pod B Studio)

| id | file | kind | prompt (the style text is added) | variants | notes |
|---|---|---|---|---|---|
| R1 | path.webp | scene 1280x720 | A sunny grassy hill with a cosy wooden treehouse (the Den, with round windows and a little rope ladder) on the far left. A winding dirt path runs from the right edge of the picture to the treehouse door. Gentle trees, soft clouds, calm and cheerful. | 3 | play screen; robots walk the path from right to left |
| R2 | title.webp | scene 1280x720 | The same cosy treehouse on a hill at golden afternoon, with a few cute toy robots peeking over a far hill, playful not scary, and plain soft sky across the top for a title. | 2 | title screen |
| R3 | robot-1.webp | object | A cute round wind-up tin robot toy in purple and silver, big friendly eyes, a little key on its back, tiny bat-wing antennae, waddling forward, with a blank flat panel on its chest. | 3 | basic robot; the sum goes on the chest panel |
| R4 | robot-2.webp | object | A cute bouncy robot on a big spring instead of legs, lime green and silver, round eyes, tiny bat-wing antennae, with a blank flat panel on its chest. | 3 | |
| R5 | robot-3.webp | object | A cute robot made from a round orange bucket body on little wheels, a funnel hat, big googly eyes, tiny bat-wing antennae, with a blank flat panel on its front. | 3 | |
| R6 | robot-4.webp | object | A cute tall wobbly robot on two stilts, sky blue and silver, small round head with a big smile, tiny bat-wing antennae, with a blank flat panel on its chest. | 3 | |
| R7 | robot-boss.webp | object | A big friendly boss robot toy, purple and gold, chunky and round with a cape like a vampire's, a little crown of bat wings, a goofy grin, with a large blank flat panel on its chest. Funny, not scary. | 3 | ends each stage with a word problem |
| R8 | robot-sleep.webp | object | A cute round purple toy robot sitting down fast asleep with its eyes closed and a happy face, powered down, little bat-wing antennae drooping. | 2 | shown when a robot is stopped; the game can also tint robot-1..4 grey |
| R9 | shield.webp | object | A round glowing soft-gold bubble shield, like a gentle soap bubble with sparkles. | 2 | drawn in front of the Den when the child answers; a calm "you stopped it" effect |

## One-line job list for Pod B Studio

Format: `id | image | prompt | variants | notes`.

```
R1 | games/robot-rush/art/path.webp (1280x720, opaque) | Warm children's picture-book gouache, soft brush texture, gentle colours. A sunny grassy hill with a cosy wooden treehouse with round windows and a little rope ladder on the far left; a winding dirt path runs from the right edge of the picture to the treehouse door; gentle trees, soft clouds, calm and cheerful. No text, no letters, no numbers, no logos, no people. | 3 | play screen; robots walk right to left
R2 | games/robot-rush/art/title.webp (1280x720, opaque) | Warm children's picture-book gouache, soft brush texture, gentle colours. A cosy wooden treehouse on a hill at golden afternoon, a few cute toy robots peeking over a far hill, playful not scary, plain soft sky across the top. No text, no letters, no numbers, no logos, no people. | 2 | title screen
R3 | games/robot-rush/art/robot-1.webp (square, cut out) | Warm children's picture-book gouache, soft brush texture. A cute round wind-up tin robot toy in purple and silver, big friendly eyes, a little key on its back, tiny bat-wing antennae, waddling forward, a blank flat panel on its chest, centred on a plain flat pale cream background. Friendly and funny, not scary. No text, no letters, no numbers. | 3 | sum drawn on chest panel by code
R4 | games/robot-rush/art/robot-2.webp (square, cut out) | Warm children's picture-book gouache, soft brush texture. A cute bouncy toy robot on a big spring instead of legs, lime green and silver, round eyes, tiny bat-wing antennae, a blank flat panel on its chest, centred on a plain flat pale cream background. Friendly and funny, not scary. No text, no letters, no numbers. | 3 |
R5 | games/robot-rush/art/robot-3.webp (square, cut out) | Warm children's picture-book gouache, soft brush texture. A cute toy robot with a round orange bucket body on little wheels, a funnel hat, big googly eyes, tiny bat-wing antennae, a blank flat panel on its front, centred on a plain flat pale cream background. Friendly and funny, not scary. No text, no letters, no numbers. | 3 |
R6 | games/robot-rush/art/robot-4.webp (square, cut out) | Warm children's picture-book gouache, soft brush texture. A cute tall wobbly toy robot on two stilts, sky blue and silver, a small round head with a big smile, tiny bat-wing antennae, a blank flat panel on its chest, centred on a plain flat pale cream background. Friendly and funny, not scary. No text, no letters, no numbers. | 3 |
R7 | games/robot-rush/art/robot-boss.webp (square, cut out) | Warm children's picture-book gouache, soft brush texture. A big friendly boss robot toy in purple and gold, chunky and round, a little cape like a vampire's, a small crown of bat wings, a goofy grin, a large blank flat panel on its chest, centred on a plain flat pale cream background. Funny, not scary. No text, no letters, no numbers. | 3 | stage boss
R8 | games/robot-rush/art/robot-sleep.webp (square, cut out) | Warm children's picture-book gouache, soft brush texture. A cute round purple toy robot sitting down fast asleep, eyes closed, happy face, powered down, little bat-wing antennae drooping, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | stopped robot
R9 | games/robot-rush/art/shield.webp (square, cut out) | Warm children's picture-book gouache, soft brush texture. A round glowing soft-gold bubble shield like a gentle soap bubble with small sparkles, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | calm "stopped" effect
```
