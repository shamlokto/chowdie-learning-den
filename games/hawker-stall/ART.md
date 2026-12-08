# Chowdie's Hawker Stall: art list

The pictures for the game in `docs/superpowers/specs/2026-12-08-hawker-stall-game-design.md`. Owner: the artwork team.

- **New art:** painted through the owner's Pod B Studio job list (or xAI Grok). Never the old RunPod toolkit.
- **Reused art:** taken from the Den as it is.
- **Where the files go:**
  - New files go in `games/hawker-stall/img/`.
  - Reused files are referenced from the game as `../../img/...`, which works on GitHub Pages and keeps the repository from holding two copies.
  - If the build prefers a self-contained folder, the software team can copy them into `games/hawker-stall/img/` under the same names.

## Style (every prompt)

- **All pictures:** warm children's picture-book gouache, soft brush texture, gentle colours, the Den's look (see `img/cn/kopitiam.webp`, `img/obj/currypuff.webp`). Singapore hawker setting, friendly and calm.
- **No text:** no text, letters, numbers, prices, signboards or logos. Prices, labels and amounts are drawn by the game's code.
- **Objects** (`kind: object`): one item, centred, on a plain flat pale cream background so it can be cut out. Square, at least 1024 px. The artwork team cuts it out to a transparent, cropped webp, the same way as `img/obj/*`.
- **Scenes** (`kind: scene`): 16:9, 1280x720, opaque.
- **No real people.** Customers are Den characters; Chowdie the otter runs the stall.

## New pictures (Pod B Studio)

| id | file (games/hawker-stall/img/) | kind | transparent | size | prompt (style text above is added to each) | variants | notes |
|---|---|---|---|---|---|---|---|
| H1 | bg-stall.webp | scene | no | 1280x720 | Front view of a cheerful Singapore hawker stall in a hawker centre: a long empty wooden counter across the lower third, a steel food display case with empty trays, tiled back wall, hanging lamps, warm daytime light. The counter top is clear for items to be placed on it. The left third behind the counter is empty, for the stall-keeper. Blank signboard with no writing. | 3 | Main play screen. Keep the counter clear; the game draws dishes and coins on it. |
| H2 | bg-title.webp | scene | no | 1280x720 | A Singapore hawker centre at golden early evening, rows of small stalls with steam rising, round tables, fairy lights, a calm happy mood, with a wide band of plain soft sky at the top for a title. | 3 | Title screen; the title is written by code in the top band. |
| H3 | chowdie-stall.webp | object | yes | 1024 tall | Chowdie the friendly brown river otter (match `img/crew/chowdie.webp`) standing behind a counter in a white apron and small white cook's cap, smiling, paws resting on the counter, seen from the waist up. | 3 | Stall-keeper. Same pose family as `img/crew/chowdie.webp`. |
| H4 | chowdie-think.webp | object | yes | 1024 tall | The same otter in the same apron and cap, one paw on his chin, kindly thinking, for giving a hint. | 2 | Shown with picture hints after a wrong answer. |
| H5 | chowdie-cheer.webp | object | yes | 1024 tall | The same otter in the same apron and cap, both paws up in a happy cheer. | 2 | Shown when a stage is finished. |
| D1 | satay-stick.webp | object | yes | 1024 sq | One single chicken satay stick: a bamboo skewer with four grilled pieces, lying flat diagonally. | 2 | Counted one by one in Megan's tables rounds (4 plates × 6 sticks). It must read clearly at small size. |
| D2 | chicken-rice.webp | object | yes | 1024 sq | One plate of Hainanese chicken rice: sliced poached chicken, fragrant rice, cucumber slices, a small dish of chilli. | 3 | Dish. |
| D3 | ice-kachang.webp | object | yes | 1024 sq | One bowl of ice kachang: a colourful shaved-ice mound with red and green syrup, a little sweetcorn on top, in a glass bowl. | 3 | Dish (dessert). |
| D4 | teh-cup.webp | object | yes | 1024 sq | One cup of teh (milk tea) in a thick white kopitiam cup and saucer, light brown tea. | 2 | Drink; pairs with the existing kopi cup. |
| D5 | tray.webp | object | yes | 1024 sq | One empty round brown plastic hawker serving tray, seen from slightly above. | 2 | Serving area: the child drags items onto it. |
| D6 | takeaway-box.webp | object | yes | 1024 sq | One closed white paper takeaway food box with a simple fold, no print. | 2 | Optional: "da bao" (takeaway) orders. |
| M1 | cash-tray.webp | object | yes | 1024 sq | One open wooden cash drawer with empty sections, seen from above, no money inside. | 2 | Where coins and notes are laid out; the coins and notes themselves are drawn by code. |
| R1 | orchid-pot.webp | object | yes | 1024 sq | One potted purple Vanda Miss Joaquim orchid (Singapore's national flower) in a small blue-and-white pot. | 2 | Unlockable decoration 1. |
| R2 | fairy-lights.webp | object | yes | 1024 wide | One string of warm round fairy lights hanging in a gentle curve. | 2 | Unlockable decoration 2 (hangs across the top of the stall). |
| R3 | bunting.webp | object | yes | 1024 wide | One string of small triangular cloth bunting flags in plain red, yellow, blue and green, no writing. | 2 | Unlockable decoration 3. |
| R4 | kopi-kettle.webp | object | yes | 1024 sq | One shiny brass long-spouted kopi pot (kettle) used at Singapore coffee stalls. | 2 | Unlockable decoration 4. |
| R5 | bird-cage.webp | object | yes | 1024 tall | One round bamboo songbird cage with a small yellow-and-green bird singing inside, hanging from a hook. | 2 | Unlockable decoration 5 (Singapore songbird corners). |
| R6 | potted-palm.webp | object | yes | 1024 tall | One small potted areca palm in a terracotta pot. | 2 | Unlockable decoration 6. |

18 pictures, about 42 variants. The artwork team picks one variant of each and checks it against the rules: no text, no real people, and accurate food.

## Reused Den art (no new painting)

| use | file | notes |
|---|---|---|
| dish: curry puff | `img/obj/currypuff.webp` | transparent |
| dish: plate of satay (menu icon) | `img/cn/satay.webp` | transparent; single sticks are D1 |
| dish: kaya toast | `img/cn/kayatoast.webp` | transparent |
| dish: char siew bao | `img/canto/obj/charsiubao.webp` | transparent |
| dish: egg tart | `img/canto/obj/eggtart.webp` | transparent |
| drink: kopi | `img/cn/kopi.webp` | transparent |
| drink: Milo | `img/cn/milo.webp` | transparent (bonus drink) |
| empty plate / bowl | `img/cn/plate.webp`, `img/cn/bowl.webp` | transparent |
| customer: Wala | `img/crew/wala.webp` | transparent portrait |
| customer: Flamecharge | `img/crew/flamecharge.webp` | transparent portrait |
| customer: Mommy the Elephant | `img/crew/mommy.webp` | transparent portrait |
| customer: Flame the Eagle | `img/crew/flame.webp` | transparent portrait |
| customer: Mei | `img/sci/kid-girl.webp` | transparent figure |
| customer: Arjun | `img/obj/kid-indian.webp` | transparent figure |
| spare customers | `img/sci/kid-boy.webp` (Zack), `img/obj/kid-malay.webp` (Hana), `img/crew/baddie.webp` (Baddie, as a tricky customer) | transparent |
| decoration: red lanterns | `img/cn/lantern.webp` | transparent (an extra unlock) |
| reward: trophy | `img/den/trophy.webp` | transparent, "best stall" at the end |
| coins and notes | SVG `coin()` and `note()` in `maths/p2-deck09.html` | drawn by code, so the values and numbers are exact. Copy the two helpers into the game. Painted coins would need numbers on them, which the no-text rule forbids. |

The eight dishes are curry puff, satay, kaya toast, char siew bao, egg tart, chicken rice (D2), ice kachang (D3) and kopi / teh (D4). The six customers are Wala, Flamecharge, Mommy, Flame, Mei and Arjun, with spares.

Customer moods (happy / unhappy) are shown by the game with a speech bubble and a face emoji drawn in code, so no extra mood paintings are needed.

## One-line job list for Pod B Studio

Format: `id | image | prompt | variants | notes`.

Each prompt carries the full style text, so the lines can be pasted as they are.

```
H1 | games/hawker-stall/img/bg-stall.webp (1280x720, opaque) | Warm children's picture-book gouache, soft brush texture, gentle colours. Front view of a cheerful Singapore hawker stall in a hawker centre: a long empty wooden counter across the lower third, a steel food display case with empty trays, tiled back wall, hanging lamps, warm daytime light; counter top clear; left third behind the counter empty; blank signboard. No text, no letters, no numbers, no logos, no people. | 3 | main play screen; keep counter clear
H2 | games/hawker-stall/img/bg-title.webp (1280x720, opaque) | Warm children's picture-book gouache, soft brush texture, gentle colours. A Singapore hawker centre at golden early evening, rows of small stalls with steam rising, round tables, fairy lights, calm happy mood, a wide band of plain soft sky at the top. No text, no letters, no numbers, no logos, no people. | 3 | title screen; title added by code
H3 | games/hawker-stall/img/chowdie-stall.webp (1024 tall, transparent after cut-out) | Warm children's picture-book gouache, soft brush texture. A friendly brown river otter (the Den's Chowdie) in a white apron and small white cook's cap, smiling, paws resting on a counter edge, waist up, centred on a plain flat pale cream background. No text, no letters, no numbers. | 3 | stall-keeper; match img/crew/chowdie.webp
H4 | games/hawker-stall/img/chowdie-think.webp (1024 tall, transparent after cut-out) | Warm children's picture-book gouache, soft brush texture. The same friendly brown otter in a white apron and cook's cap, one paw on his chin, kindly thinking, waist up, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | hint pose
H5 | games/hawker-stall/img/chowdie-cheer.webp (1024 tall, transparent after cut-out) | Warm children's picture-book gouache, soft brush texture. The same friendly brown otter in a white apron and cook's cap, both paws up in a happy cheer, waist up, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | stage complete
D1 | games/hawker-stall/img/satay-stick.webp (1024 square, transparent after cut-out) | Warm children's picture-book gouache, soft brush texture. One single chicken satay stick, a bamboo skewer with four grilled pieces, lying flat diagonally, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | counted singly; must read at small size
D2 | games/hawker-stall/img/chicken-rice.webp (1024 square, transparent after cut-out) | Warm children's picture-book gouache, soft brush texture. One plate of Hainanese chicken rice: sliced poached chicken, fragrant rice, cucumber slices, a small dish of chilli, centred on a plain flat pale cream background. No text, no letters, no numbers. | 3 | dish
D3 | games/hawker-stall/img/ice-kachang.webp (1024 square, transparent after cut-out) | Warm children's picture-book gouache, soft brush texture. One glass bowl of ice kachang: a colourful shaved-ice mound with red and green syrup and a little sweetcorn on top, centred on a plain flat pale cream background. No text, no letters, no numbers. | 3 | dish (dessert)
D4 | games/hawker-stall/img/teh-cup.webp (1024 square, transparent after cut-out) | Warm children's picture-book gouache, soft brush texture. One cup of teh (milk tea) in a thick white kopitiam cup and saucer, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | drink
D5 | games/hawker-stall/img/tray.webp (1024 square, transparent after cut-out) | Warm children's picture-book gouache, soft brush texture. One empty round brown plastic hawker serving tray seen from slightly above, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | serving area
D6 | games/hawker-stall/img/takeaway-box.webp (1024 square, transparent after cut-out) | Warm children's picture-book gouache, soft brush texture. One closed plain white paper takeaway food box, centred on a plain flat pale cream background. No text, no letters, no numbers, no print. | 2 | optional takeaway orders
M1 | games/hawker-stall/img/cash-tray.webp (1024 square, transparent after cut-out) | Warm children's picture-book gouache, soft brush texture. One open wooden cash drawer with empty sections seen from above, no money inside, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | coins/notes drawn by code
R1 | games/hawker-stall/img/orchid-pot.webp (1024 square, transparent after cut-out) | Warm children's picture-book gouache, soft brush texture. One potted purple Vanda Miss Joaquim orchid in a small blue-and-white pot, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | decoration 1
R2 | games/hawker-stall/img/fairy-lights.webp (1024 wide, transparent after cut-out) | Warm children's picture-book gouache, soft brush texture. One string of warm round fairy lights hanging in a gentle curve, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | decoration 2
R3 | games/hawker-stall/img/bunting.webp (1024 wide, transparent after cut-out) | Warm children's picture-book gouache, soft brush texture. One string of small triangular cloth bunting flags in plain red, yellow, blue and green, centred on a plain flat pale cream background. No text, no letters, no numbers, no writing on flags. | 2 | decoration 3
R4 | games/hawker-stall/img/kopi-kettle.webp (1024 square, transparent after cut-out) | Warm children's picture-book gouache, soft brush texture. One shiny brass long-spouted kopi pot used at Singapore coffee stalls, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | decoration 4
R5 | games/hawker-stall/img/bird-cage.webp (1024 tall, transparent after cut-out) | Warm children's picture-book gouache, soft brush texture. One round bamboo songbird cage with a small yellow-and-green bird singing inside, hanging from a hook, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | decoration 5
R6 | games/hawker-stall/img/potted-palm.webp (1024 tall, transparent after cut-out) | Warm children's picture-book gouache, soft brush texture. One small potted areca palm in a terracotta pot, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | decoration 6
```
