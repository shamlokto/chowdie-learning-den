# Chowdie's Hawker Stall: art list

The pictures for Game 1 in `docs/superpowers/specs/2026-12-08-den-maths-games-design.md`. Owner: the artwork team.

**Menu (story team):** chwee kueh, satay, roti prata, kopi, curry puff, ice kachang, chicken rice, char kway teow. The file is `dish-` + the id with underscores dropped.

**File names** are the software team's, under `games/hawker-stall/art/`, all `.webp`. The game draws a placeholder for any file that doesn't exist yet, so pictures can land one at a time.

**New art** comes from the owner's Pod B Studio job list (or xAI Grok). Never the old RunPod toolkit. The artwork team picks a variant, cuts the objects out to transparent, and checks every picture: no text, no real people, food that looks right.

## Style (in every prompt)

- **Look:** warm children's picture-book gouache, soft brush texture, gentle colours. This is the Den's look; see `img/cn/kopitiam.webp` and `img/obj/currypuff.webp`. Singapore hawker setting, friendly and calm.
- **No text in pictures:** no letters, numbers, prices, signboard writing or logos. Labels and prices are drawn by code.
- **Objects:** one item centred on a plain flat pale cream background, square, at least 1024 px (cut out afterwards).
- **Scenes:** 16:9, 1280x720.

## Already in `games/hawker-stall/art/` (made from Den art, no painting needed)

| file | from | notes |
|---|---|---|
| coin-5c, coin-10c, coin-20c, coin-50c, coin-1 | the Den's SVG `coin()` in `maths/p2-deck09.html`, rendered | transparent, 256 px square, exact values. Painted coins would need numbers, which the no-text rule forbids. |
| note-2, note-5, note-10, note-50 | the Den's SVG `note()`, rendered (note-50 in the blue of the real $50) | transparent, 400x211 |
| dish-satay | `img/cn/satay.webp` | a plate of satay sticks; padded to 512 square, transparent |
| dish-currypuff | `img/obj/currypuff.webp` | 512 square, transparent |
| dish-kopi | `img/cn/kopi.webp` | a cup of kopi, 512 square, transparent |
| deco-lantern | `img/cn/lantern.webp` | 512 square, transparent |
| cust-1 | `img/crew/wala.webp` | Wala, waist-up, 512 square |
| cust-2 | `img/crew/flamecharge.webp` | Flamecharge the Phoenix |
| cust-3 | `img/crew/mommy.webp` | Mommy the Elephant |
| cust-4 | `img/crew/flame.webp` | Flame the Eagle |
| cust-5 | `img/sci/kid-girl.webp` | Mei, head and shoulders |
| cust-6 | `img/obj/kid-indian.webp` | Arjun, head and shoulders |

Spare customers if the story team wants others: `img/sci/kid-boy.webp` (Zack), `img/obj/kid-malay.webp` (Hana), `img/crew/baddie.webp` (Baddie, as a tricky customer).

**Money note for the story team:** Singapore issues $2, $5, $10, $50 and $100 notes, but no ordinary $20 note (the only one was a 2007 commemorative). "Change from $20" should be paid as two $10 notes, or use $50 instead. note-50 is now included.

## To paint (Pod B Studio)

| id | file | kind | prompt (the style text above is added) | variants | notes |
|---|---|---|---|---|---|
| H1 | stall.webp | scene 1280x720 | Front view of a cheerful Singapore hawker stall in a hawker centre: a long empty wooden counter across the lower third with clear space at bottom-centre, a steel food display case with empty trays, tiled back wall, hanging lamps, warm daytime light; blank signboard. | 3 | backdrop; the game puts dishes and coins on the counter |
| H2 | dish-chickenrice.webp | object | One plate of Hainanese chicken rice: sliced poached chicken, fragrant rice, cucumber slices, a small dish of chilli. | 3 | |
| H3 | dish-charkwayteow.webp | object | One plate of Singapore char kway teow: flat rice noodles stir-fried dark and glossy with sweet soy, bean sprouts, Chinese sausage slices, cockles and a little egg. | 3 | |
| H4 | dish-rotiprata.webp | object | One plate of two golden crispy roti prata with a small bowl of fish curry beside them. | 3 | |
| H5 | dish-icekachang.webp | object | One glass bowl of ice kachang: a colourful shaved-ice mound with red and green syrup and a little sweetcorn on top. | 3 | |
| H6 | dish-chweekueh.webp | object | One plate of four chwee kueh: small round white steamed rice cakes in little dishes, each topped with savoury chai poh (diced preserved radish), with a small dish of chilli. | 3 | |
| H7 | deco-plant.webp | object | One potted purple Vanda Miss Joaquim orchid (Singapore's national flower) in a small blue-and-white pot. | 2 | decoration |
| H8 | deco-signboard.webp | object | One blank wooden stall signboard with a carved frame and a plain cream panel, nothing written on it. | 2 | decoration; the stall name is added by code |
| H9 | deco-fairy-lights.webp | object | One string of warm round fairy lights hanging in a gentle curve. | 2 | decoration |
| H10 | chowdie.webp | object | Chowdie, the friendly brown river otter of the Den (match `img/crew/chowdie.webp`), in a white apron and a small white cook's cap, smiling, paws resting on a counter edge, waist up. | 3 | optional; without it the game uses the SVG Chowdie |

Optional extras, if the game wants them later: dish-satay-stick (one satay stick, for counting singly), deco-bunting, deco-kettle (brass kopi pot), deco-birdcage. The prompts follow the same pattern.

## One-line job list for Pod B Studio

Format: `id | image | prompt | variants | notes`.

```
H1 | games/hawker-stall/art/stall.webp (1280x720, opaque) | Warm children's picture-book gouache, soft brush texture, gentle colours. Front view of a cheerful Singapore hawker stall in a hawker centre: a long empty wooden counter across the lower third with clear space at bottom-centre, a steel food display case with empty trays, tiled back wall, hanging lamps, warm daytime light, blank signboard. No text, no letters, no numbers, no logos, no people. | 3 | backdrop; counter kept clear
H2 | games/hawker-stall/art/dish-chickenrice.webp (square, cut out) | Warm children's picture-book gouache, soft brush texture. One plate of Hainanese chicken rice: sliced poached chicken, fragrant rice, cucumber slices, a small dish of chilli, centred on a plain flat pale cream background. No text, no letters, no numbers. | 3 | dish
H3 | games/hawker-stall/art/dish-charkwayteow.webp (square, cut out) | Warm children's picture-book gouache, soft brush texture. One plate of Singapore char kway teow: flat rice noodles stir-fried dark and glossy with sweet soy, bean sprouts, Chinese sausage slices, cockles and a little egg, centred on a plain flat pale cream background. No text, no letters, no numbers. | 3 | dish
H4 | games/hawker-stall/art/dish-rotiprata.webp (square, cut out) | Warm children's picture-book gouache, soft brush texture. One plate of two golden crispy roti prata with a small bowl of fish curry beside them, centred on a plain flat pale cream background. No text, no letters, no numbers. | 3 | dish
H5 | games/hawker-stall/art/dish-icekachang.webp (square, cut out) | Warm children's picture-book gouache, soft brush texture. One glass bowl of ice kachang: a colourful shaved-ice mound with red and green syrup and a little sweetcorn on top, centred on a plain flat pale cream background. No text, no letters, no numbers. | 3 | dish (dessert)
H6 | games/hawker-stall/art/dish-chweekueh.webp (square, cut out) | Warm children's picture-book gouache, soft brush texture. One plate of four chwee kueh: small round white steamed rice cakes in little dishes, each topped with savoury chai poh (diced preserved radish), with a small dish of chilli, centred on a plain flat pale cream background. No text, no letters, no numbers. | 3 | dish
H7 | games/hawker-stall/art/deco-plant.webp (square, cut out) | Warm children's picture-book gouache, soft brush texture. One potted purple Vanda Miss Joaquim orchid in a small blue-and-white pot, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | decoration
H8 | games/hawker-stall/art/deco-signboard.webp (wide, cut out) | Warm children's picture-book gouache, soft brush texture. One blank wooden stall signboard with a carved frame and a plain cream panel, nothing written on it, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | decoration; name added by code
H9 | games/hawker-stall/art/deco-fairy-lights.webp (wide, cut out) | Warm children's picture-book gouache, soft brush texture. One string of warm round fairy lights hanging in a gentle curve, centred on a plain flat pale cream background. No text, no letters, no numbers. | 2 | decoration
H10 | games/hawker-stall/art/chowdie.webp (tall, cut out) | Warm children's picture-book gouache, soft brush texture. A friendly brown river otter in a white apron and a small white cook's cap, smiling, paws resting on a counter edge, waist up, centred on a plain flat pale cream background. No text, no letters, no numbers. | 3 | optional stall-keeper; match img/crew/chowdie.webp
```
