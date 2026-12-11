# Chowdie's Learning Den

Interactive, clickable lesson decks for young learners, starring **Chowdie** the otter (Chris + Claudie), his friend **Wala the Koala**, **Flamecharge the Phoenix** (a spelling and 听写 champion), and **Baddie Vampire**, a villainous crocodile who always lies.

**Live site:** https://shamlokto.github.io/chowdie-learning-den/

The Den follows the Singapore MOE primary syllabuses. **Willis is in Primary 1 and Megan in Primary 3**; the Primary 2 decks they used last year are kept in an archive.

- **P1 (Willis)**: Maths (15 decks and a boss, MOE 2021 syllabus), English (9 decks and a boss), Chinese (8 lesson-theme decks, 2 Hanyu Pinyin decks and a boss)
- **P3 (Megan)**: Maths (15 decks and a boss), English (10 decks and a boss), Chinese (8 decks and a boss, 2024 syllabus with 《欢乐伙伴2.0》), Higher Chinese (3 decks), Science (10 decks and a boss, 2023 syllabus)
- **Primary 2 archive**: the P2 Maths, English, Chinese, Higher Chinese and 听写 decks, and the three P2 maths games. Their files and links have not moved, and stars and stickers earned on them still count. On the hub they sit in a closed "Primary 2 archive" box at the end of each subject, and hub search still finds them.
- **Flamecharge's Spelling Nest**: Spelling Tricks (English, with P1 and P3 rounds), 听写 Dojo with animated stroke order and stroke-by-stroke tracing (with a P1 round), and My Word Lists, where parents type in the week's school list or load a ready-made P1 or P3 list
- **For every level**: Life Science for Kids (ages 6 to 12, 8 decks from "What is alive?" to "Think like a scientist"), Stories, Bible stories, Music, Cantonese, and The Disciplined Life (for grown-ups)

**Levels on the hub.** Each subject's sections carry a level. Signed in as Willis, his P1 sections come first; as Megan, her P3 sections come first; anyone else sees P1, then P3, then the sections for every level, then the archive.

Maths, English and Chinese at every level, P2 Higher Chinese, P3 Science and Life Science each have a **Beat Baddie** boss level where kids catch and correct Baddie's lies.

**Hidden boss: Baddie Daddy**, Baddie's father, waits behind a secret door after each Beat Baddie round (and after the last P1 Chinese deck). He only *sometimes* lies, so kids must decide truth or lie **and explain why**, plus type answers, tap mistakes, pick all correct options and put things in order.

**Family login and Star Bank**: the hub asks who is learning (Daddy, Mommy, Willis or Megan; no passwords). Willis, Megan, Daddy and Mommy (both beta testers) bank a star for every question answered right on the **first try**. A miss, or any question answered in the last 7 days, earns nothing, so replaying decks can't farm stars; after 7 days a question can earn a review star. Finishing a deck, beating Baddie or Baddie Daddy and finishing a story earn one-time bonuses. Grown-ups swap stars for rewards on [`bank.html`](bank.html). Stars sync through a Google Sheet ([setup](stars-backend/SETUP.md)); without one they stay on each device. The shared logic lives in `stars.js`, which every deck loads.

Every deck is a single self-contained HTML file with Learn / Try it / Quiz sections, read-aloud, and no build step. The 听写 pages load stroke data for each character from the hanzi-writer-data CDN, so they need an internet connection for stroke animations.

## New this December (for parents)

**Island time: lessons first, then Den Island.** Den Island is now a reward. Each different Den lesson a child finishes today gives **10 minutes** of island time, **up to 30 minutes a day**. A lesson counts when all its Star checks are answered right (or all of Baddie's lies are caught in a Beat Baddie round); doing the same lesson again the same day gives nothing more, and games never earn time. The minutes start again each morning (by the device's date). On the island a small clock shows the time left, with a warning at 5 minutes and at 1 minute; when time is up the island is saved and closes for the day.

Grown-ups control it from the **Parents** panel: the "Parents: island time" link on the hub, or "Parents" on the island's lock and time's-up screens. The first time, you choose a **PIN** (4 to 8 digits); after that the panel asks for it. For Willis, Megan or a guest you can add 10 minutes, unlock the island for the rest of today, or lock it now, and for everyone you can change the minutes per lesson and the daily most, switch the limit off, or change the PIN. Island time lives in the browser on each device, so it is a speed bump, not a lock: clearing the browser or changing the device's clock gets round it.

**The Christmas look.** From 1 December to 5 January (the device's date) the Den front page turns into an ice house: snowy paintings, twinkling lights, falling snow, and the crew in winter hats. Add `?xmas=0` to the address to switch it off (`?xmas=1` switches it on at any time of year). Snow and twinkling stop when the device asks for reduced motion.

**NEW stickers** on hub cards now disappear by themselves 3 weeks after the card was added.

## For builders

- **The manifest**, `docs/curriculum/levels.json`, lists every deck with its path, level (`p1`, `p2`, `p3` or `all`), subject, title and status (`live` or `planned`). `docs/curriculum/sources.md` records which MOE syllabus each deck follows.
- **The checker**: `node tools/den-check.js` checks every live deck in the manifest (file exists, hub card, every slide loads at phone and laptop width, quiz answers are among the options, `stars.js` is the last script, and every line the deck says has a voice clip). `--planned` also checks planned decks, `--hub` checks the level ordering and the archive, and a deck path checks just that deck.
- **The archive and levels**: `python3 tools/den-levels.py` tags the hub's sections with their level, builds the Primary 2 archive box and dates new NEW stickers. Run it after adding a hub card; it is safe to run again.
- **Voices**: `node tools/den-voices.js <deck>` makes the character voice clips (`DRY=1` first to see the cost). A quiz round whose turns need exact taps (spelling tiles, 听写 self-marking, counters) needs a `plan` on its slide, or the tool only reaches its first turn.
