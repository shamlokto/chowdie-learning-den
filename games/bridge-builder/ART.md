# Wala's Bridge Builder: art list

The pictures for Game 3 in `docs/superpowers/specs/2026-12-08-den-maths-games-design.md`. Owner: the artwork team.

**What the game shows:** Wala needs to cross a river. Gaps in the bridge show a target length, and the child drags planks whose lengths add up to the gap. A wrong plank wobbles and falls, and Wala tries again. There is no losing.

Plank lengths, numbers, the ruler and the number line are drawn by code, so they are always exact. The paintings only give the planks their wood look.

**File names** are proposed under `games/bridge-builder/art/` (to agree with the software team). The game draws placeholders until each file lands.

**Style (in every prompt):** warm children's picture-book gouache, soft brush texture, gentle colours, the Den's look. No text, no letters, no numbers, no logos. Objects are one item on a plain flat pale cream background (cut out afterwards); scenes are 1280x720.

## Already available (Den art)

| file to use | from | notes |
|---|---|---|
| wala.webp | `img/crew/wala.webp` | Wala the koala (with her leaf), transparent; the default until W7–W9 land |
| chowdie.webp | `img/crew/chowdie.webp` | Chowdie waiting on the far bank, transparent |

## To paint (Pod B Studio)

One river scene per river (the game has 5 rivers), each with a left bank, a right bank and open water between them, where the bridge is built by code.

| id | file | kind | prompt (the style text is added) | variants | notes |
|---|---|---|---|---|---|
| W1 | river-1.webp | scene 1280x720 | A calm, shallow jungle stream with a grassy bank on the left and a grassy bank on the right, the same height, and wide open water between them across the middle; a sturdy wooden post on the edge of each bank; ferns, smooth stones, dappled sunlight. | 3 | river 1 (number bonds to 10) |
| W2 | river-2.webp | scene 1280x720 | A gentle mangrove river with mud banks on the left and right at the same height and calm water between, wooden posts on each bank edge, mangrove roots and a heron far away. | 3 | river 2 |
| W3 | river-3.webp | scene 1280x720 | A wide garden river with lily pads and lotus flowers, neat grassy banks left and right at the same height, wooden posts on each bank edge, a pavilion far in the background. | 3 | river 3 |
| W4 | river-4.webp | scene 1280x720 | A rocky mountain stream with flat rock ledges on the left and right at the same height and clear water rushing gently between, wooden posts on each ledge, pine trees. | 3 | river 4 (measuring) |
| W5 | river-5.webp | scene 1280x720 | A wide river at golden sunset with sandy banks left and right at the same height, wooden posts on each bank edge, fireflies starting to glow. | 3 | river 5 (tens and ones to 100) |
| W6 | plank.webp | object, wide | One plain light wooden plank seen from the side, long and straight, with soft wood grain and rounded ends, evenly lit. | 3 | stretched or tiled by code to each length; numbers drawn by code |
| W7 | wala-walk.webp | object | Wala, the Den's little grey koala with a pink bow and a green leaf (match `img/crew/wala.webp`), walking happily to the right, full body. | 2 | crossing the bridge |
| W8 | wala-wobble.webp | object | The same little koala with arms out wide, balancing and wobbling, a surprised "oops" face but smiling, full body. | 2 | a wrong plank falls |
| W9 | wala-cheer.webp | object | The same little koala jumping with joy, both arms up, full body. | 2 | river crossed |
| W10 | splash.webp | object | A small friendly water splash with round droplets, light blue. | 2 | when a wrong plank falls in the water |

## One-line job list for Pod B Studio

Format: `id | image | prompt | variants | notes`.

```
W1 | games/bridge-builder/art/river-1.webp (1280x720, opaque) | Warm children's picture-book gouache, soft brush texture, gentle colours. A calm shallow jungle stream with a grassy bank on the left and a grassy bank on the right at the same height, wide open water between them across the middle, a sturdy wooden post on the edge of each bank, ferns, smooth stones, dappled sunlight. No text, no letters, no numbers, no logos, no people. | 3 | river 1; bridge drawn by code between the posts
W2 | games/bridge-builder/art/river-2.webp (1280x720, opaque) | Warm children's picture-book gouache, soft brush texture, gentle colours. A gentle mangrove river with mud banks on the left and right at the same height, calm water between, wooden posts on each bank edge, mangrove roots, a heron far away. No text, no letters, no numbers, no logos, no people. | 3 | river 2
W3 | games/bridge-builder/art/river-3.webp (1280x720, opaque) | Warm children's picture-book gouache, soft brush texture, gentle colours. A wide garden river with lily pads and lotus flowers, neat grassy banks left and right at the same height, wooden posts on each bank edge, a pavilion far in the background. No text, no letters, no numbers, no logos, no people. | 3 | river 3
W4 | games/bridge-builder/art/river-4.webp (1280x720, opaque) | Warm children's picture-book gouache, soft brush texture, gentle colours. A rocky mountain stream with flat rock ledges on the left and right at the same height, clear water rushing gently between, wooden posts on each ledge, pine trees. No text, no letters, no numbers, no logos, no people. | 3 | river 4
W5 | games/bridge-builder/art/river-5.webp (1280x720, opaque) | Warm children's picture-book gouache, soft brush texture, gentle colours. A wide river at golden sunset with sandy banks left and right at the same height, wooden posts on each bank edge, fireflies starting to glow. No text, no letters, no numbers, no logos, no people. | 3 | river 5
W6 | games/bridge-builder/art/plank.webp (wide, cut out) | Warm children's picture-book gouache, soft brush texture. One plain light wooden plank seen from the side, long and straight, soft wood grain, rounded ends, evenly lit, centred on a plain flat pale cream background. No text, no letters, no numbers, no markings. | 3 | stretched to each length by code
W7 | games/bridge-builder/art/wala-walk.webp (tall, cut out) | Warm children's picture-book gouache, soft brush texture. A little grey koala with a pink bow and a green leaf walking happily to the right, full body, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | match img/crew/wala.webp
W8 | games/bridge-builder/art/wala-wobble.webp (tall, cut out) | Warm children's picture-book gouache, soft brush texture. The same little grey koala with a pink bow, arms out wide, balancing and wobbling, surprised but smiling, full body, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | wrong plank
W9 | games/bridge-builder/art/wala-cheer.webp (tall, cut out) | Warm children's picture-book gouache, soft brush texture. The same little grey koala with a pink bow jumping with joy, both arms up, full body, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | river crossed
W10 | games/bridge-builder/art/splash.webp (square, cut out) | Warm children's picture-book gouache, soft brush texture. A small friendly light-blue water splash with round droplets, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | wrong plank falls in
```
