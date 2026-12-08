# P3 for Megan, P1 for Willis, P2 Archived: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Singapore-curriculum Primary 3 decks for Megan and Primary 1 decks for Willis, show each child their own level first on the hub, and move the Primary 2 decks into an archive that still works.

**Architecture:** The Den stays a static site of self-contained deck files. A new manifest (`docs/curriculum/levels.json`) lists every deck with its level and subject; a new checker (`tools/den-check.js`) fails until each manifest deck exists, passes its slide and quiz checks, and has a hub card. The hub tags each section with a level, puts the signed-in child's level first, and folds P2 sections into a collapsed "Primary 2 archive" block without moving any file.

**Tech Stack:** Plain HTML/CSS/JS decks (640x400 SVG stage, no build step), GitHub Pages, Node 22 + Playwright (`/opt/node-tools/node_modules/playwright`) for checks, Python 3 for the existing `tools/*.py`, xAI TTS via `tools/den-voices.js`.

**Spec:** No separate spec exists. The request, verbatim: "I want to add P3 content for Megan and P1 content for Willis. Both are Singapore curriculum. The legacy content (P2) can be archived." The decisions below fill what the request leaves open; the owner confirms them before execution.

## Decisions this plan makes (owner to confirm)

1. **Archive means hidden, not deleted or moved.** P2 deck files keep their paths. Stars (`stars.js` keys by `folder/file.html`) and stickers (`stickers.html` reads hub cards) depend on those paths and cards, so P2 cards stay in `index.html` inside a collapsed block.
2. **Subjects.** P1 (Willis): Maths, English, Chinese (the 8 existing P1 Chinese decks stay; 2 Hanyu Pinyin decks are added), Spelling/听写. P3 (Megan): Maths, English, Chinese, Higher Chinese, Science, Spelling/听写. Music, Stories, Bible, Cantonese and Grown-ups are level-free and unchanged.
3. **Syllabus source.** Topics follow the MOE primary syllabuses (Maths 2021, Science 2023, English 2020, Chinese 2015 with 欢乐伙伴). Task 2 checks every deck list below against the published MOE documents before any deck is written. School 听写 and spelling lists come from the owner; until then the decks use syllabus-level word sets.
4. **Order of delivery.** Term 1 topics first (decks numbered 01–04 in each subject), so both children have material when school starts in January 2027.
5. **Art and voices.** Reuse existing art first (`img/obj`, `img/eng`, `img/scene`, `img/maths`, `img/sci`). New pictures and clips come from the owner's new RunPod setup (Pod B Studio), run the way the "AI tools development 2.0" session specifies and within the budget the owner sets; until that session answers, xAI Grok images at $0.02 each, at most 3 per deck. Voices through `tools/den-voices.js` (xAI) as today.
6. **Existing "Life Science for Kids" decks (`science/sci-01`–`sci-08`)** stay as level-free enrichment, and the microbes deck gains *Staphylococcus aureus* and *Escherichia coli* (Task 7b). P3 Science gets its own syllabus decks.

Confirmed by the owner on 2026-12-08: 1 hidden; 2 yes; 3 check against MOE; 4 ok; 5 and 6 as written above. Execution: subagent-driven.

## Global Constraints

- No file under `maths/`, `english/`, `chinese/`, `science/`, `spelling/`, `stories/`, `bible/`, `misc/`, `music/` is moved, renamed or deleted.
- Every deck is one self-contained `.html` file, copied from the named template deck, with `<script src="../stars.js" defer></script>` as the last script.
- After creating or editing a deck, run `python3 tools/den-polish.py` and `python3 tools/voice-tune.py`; both must print `ok` for the deck and leave other decks unchanged.
- Voices: run `node tools/den-voices.js <deck>` after the text is final; never print or commit API keys.
- Tests block `https://script.google.com/**` so nothing reaches the family sheet.
- Singapore context and British spelling; MOE terms (number bond, bar model, 听写, 看图作文); characters Chowdie, Wala (Willis's), Flamecharge (Megan's), Immortal Dash, Baddie, Baddie Daddy, Mommy Elephant; children in examples are Mei, Zack, Arjun, Hana.
- No real person's face in art. No model identifiers in commits, PRs or code.
- Each task ends with a commit on `claude/gifted-lamport-kledoa`, a PR to `main` and a merge (use `gh api` REST; the GitHub MCP server is retired).
- Quizzes: the answer is one of the options, no two options are both correct, the `why` and `hint` match the answer.

## Review Focus

1. A child signed in as neither Megan nor Willis (Daddy, Mommy, or nobody) opens the hub: all levels must show in order P1, P3, then the archive; nothing is hidden beyond the archive. Pinned in Task 3.
2. A star earned on a P2 deck before the archive: still counted in the Star Bank and its sticker still shows. Pinned in Task 3.
3. Hub search for a P2 topic (for example "fractions"): the archived card is found and opens. Pinned in Task 3.
4. A deep link to `index.html#maths` or a Den-map spot tap: the panel opens with the child's level first and the archive collapsed. Pinned in Task 3.
5. A manifest deck whose file exists but has a broken quiz (answer not in options): the checker must fail, not pass on file presence alone. Pinned in Task 1.

---

## File Structure

| File | Responsibility |
|---|---|
| `docs/curriculum/levels.json` (new) | The list of decks by level and subject: the source of truth for what must exist |
| `docs/curriculum/sources.md` (new) | MOE documents checked, date checked, and any change made to the deck lists |
| `tools/den-check.js` (new) | One checker: manifest vs files vs hub cards, slide walk, quiz sanity |
| `tools/den-levels.py` (new) | Tags hub sections with `data-level`, builds the P2 archive block, orders sections for the signed-in child; re-runnable |
| `index.html` (modify) | New P1/P3 sections and cards; archive block; level ordering script |
| `maths/p1-deck01..15.html`, `maths/boss-p1-maths.html` (new) | P1 Maths |
| `english/p1-eng01..09.html`, `english/boss-p1-eng.html` (new) | P1 English |
| `chinese/py01.html`, `chinese/py02.html` (new) | P1 Hanyu Pinyin |
| `maths/p3-deck01..15.html`, `maths/boss-p3-maths.html` (new) | P3 Maths |
| `english/p3-eng01..10.html`, `english/boss-p3-eng.html` (new) | P3 English |
| `chinese/p3cn01..08.html`, `chinese/p3hcl01..03.html`, `chinese/boss-p3cn.html` (new) | P3 Chinese and Higher Chinese |
| `science/p3-sci01..10.html` (new), `science/boss-sci-p3.html` (modify) | P3 Science |
| `spelling/wordlists.html`, `spelling/tingxie.html`, `spelling/spell-eng.html` (modify) | P1 and P3 word lists |

---

### Task 1: Manifest and checker

**Files:**
- Create: `docs/curriculum/levels.json`, `tools/den-check.js`
- Test: `tools/den-check.js --self-test`

**Interfaces:**
- Produces: `levels.json` shape `{"decks":[{"path":"maths/p1-deck01.html","level":"p1"|"p2"|"p3"|"all","subject":"maths"|"english"|"chinese"|"science"|"spelling","title":"…","status":"live"|"planned"}]}`.
- Produces: CLI `node tools/den-check.js [--planned] [--self-test] [deck paths…]`. Exit 0 when every checked deck passes. With no paths it checks all `status:"live"` decks; `--planned` also requires `planned` decks to exist. Output: one line per failure, `FAIL <path> <check> <detail>`, then `N decks, M failures`.
- Checks per deck: `exists`; `hub-card` (an `<a class="deck-card" href="<path>">` in `index.html`); `slides` (every slide at 1280 and 375 wide, reduced motion, no page errors, no SVG text outside the stage, no failed local file requests); `quiz` (every `options:[…],answer:'…'` literal has the answer in the options and no duplicate options); `stars-last`.

- [ ] **Step 1: Write `levels.json`** with every deck that exists today (104 hub cards): P2 decks `level:"p2"`, `chinese/cn0*.html` and `boss-cn`/`daddy-cn` `level:"p1"`, everything else `level:"all"`, all `status:"live"`.
- [ ] **Step 2: Write the self-test first.** `--self-test` builds two temp decks from `maths/p2-deck01.html`: one unchanged, one with a quiz answer replaced by a string not in its options. Assert the first passes and the second prints `FAIL … quiz` and exits 1.
- [ ] **Step 3: Run `node tools/den-check.js --self-test`.** Expected: fails (checker not written).
- [ ] **Step 4: Implement `tools/den-check.js`** (Playwright; route-abort `https://script.google.com/**` and `https://cdn.jsdelivr.net/**`).
- [ ] **Step 5: Run `--self-test` (expect PASS) and `node tools/den-check.js`** (expect `104 decks, 0 failures`; fix the manifest, not the decks, if a path is wrong).
- [ ] **Step 6: Commit** `Add curriculum manifest and den-check`.

### Task 2: Confirm the deck lists against MOE

**Files:**
- Create: `docs/curriculum/sources.md`
- Modify: `docs/curriculum/levels.json`

- [ ] **Step 1:** Fetch the MOE syllabus pages for Primary Mathematics (2021), Science (2023), English Language (2020) and Chinese Language, and read the P1 and P3 content.
- [ ] **Step 2:** Compare with the deck tables in Tasks 4–11. Record in `sources.md`: each document's URL, the date read, and every topic added, dropped or moved to another level, with the reason.
- [ ] **Step 3:** Add all new decks to `levels.json` with `status:"planned"`, using the corrected lists and the exact paths from the File Structure table.
- [ ] **Step 4:** Run `node tools/den-check.js` (expect 0 failures, planned decks ignored) and `node tools/den-check.js --planned` (expect one `FAIL … exists` per planned deck).
- [ ] **Step 5: Commit** `Curriculum: P1 and P3 deck lists checked against MOE`.

### Task 3: Hub levels and the P2 archive

**Files:**
- Create: `tools/den-levels.py`
- Modify: `index.html`
- Test: `tools/den-check.js` gains `--hub`

**Interfaces:**
- Consumes: `levels.json`.
- Produces: every `<section class="curriculum-section">` carries `data-level` (`p1`, `p2`, `p3`, `all`). Inside each subject panel, P2 sections sit in `<details class="level-archive"><summary>Primary 2 archive</summary>…</details>` placed last. `const USER_LEVEL={willis:'p1',megan:'p3'}`; on sign-in or switch the body gets `data-user-level`, and CSS `order` puts that level's sections first. Other users see P1, P3, level-free, archive.
- Produces: `node tools/den-check.js --hub` checks the five Review Focus items.

- [ ] **Step 1: Write the `--hub` tests** (Playwright, `file://`):
  - as `willis`, in the Maths panel the first visible section has `data-level="p1"`; as `megan`, `p3`; as `daddy` or no user, sections appear in the order p1, p3, all.
  - `details.level-archive` is closed by default and contains every `p2` card from the manifest.
  - with a stored star event for `maths/p2-deck01.html` in localStorage, `bank.html` shows it and `stickers.html` lists that deck's sticker.
  - hub search for `fractions` returns a card inside the archive, and clicking it navigates to the deck.
  - `index.html#maths` opens the Maths panel with the archive closed.
- [ ] **Step 2: Run `node tools/den-check.js --hub`.** Expected: FAIL (no `data-level`).
- [ ] **Step 3: Implement `tools/den-levels.py`** (idempotent: a second run leaves `index.html` byte-identical) and the small ordering script and CSS in `index.html`. Search must open the archive `<details>` when a hit is inside it.
- [ ] **Step 4:** Update `tools/den-map.py` badges: remove UPDATED from Maths, English, Chinese, Science, Spelling; run it.
- [ ] **Step 5: Run `--hub` (PASS) and `node tools/den-check.js` (0 failures).** Screenshot the hub at 1280 and 390 as Willis and as Megan and look at them.
- [ ] **Step 6: Commit** `Hub: levels per child, Primary 2 archive`.

> **Superseded tables (2026-12-08, after Task 2):** the deck tables in Tasks 4–11 were checked against the MOE syllabuses and corrected. Where they differ, `docs/curriculum/levels.json` (paths and titles) and `docs/curriculum/sources.md` (what each deck must teach, with the syllabus wording) are the authority. Notable changes: P1 Maths has 15 decks (`p1-deck15.html` Money; deck 13 is Telling Time to 5 minutes with a.m./p.m.); P1 length is measured in cm; P3 Time adds the 24-hour clock; P3 Science follows the four P3 topics of the 2023 syllabus; Chinese follows the 2024 syllabus with 《欢乐伙伴2.0》, and 虽然…但是 moves from p3cn03 to p3cn04.

### Deck recipe (used by Tasks 4–11)

Each deck is built the same way; the task tables give what differs.

- [ ] Copy the named template deck to the new path; keep its engine, replace the `S=[…]` slides and the title.
- [ ] Structure: 6–8 learn slides, 3 try-it activities, 5 quiz questions, a finish slide; a "Maths around us" style opening scene where a suitable picture exists.
- [ ] Set the manifest entry to `status:"live"`, add the hub card with a `new-sticker` in the right section (re-run `tools/den-levels.py`).
- [ ] Run `python3 tools/den-polish.py`, `python3 tools/voice-tune.py`, `node tools/den-voices.js <deck>`.
- [ ] Run `node tools/den-check.js <deck>`: expect 0 failures.
- [ ] A second reader fact-checks every number, answer, wrong option, grammar rule, character, pinyin and science fact, and plays every quiz to a win.
- [ ] Commit, PR, merge. One PR per group of up to 4 decks.

### Task 4: P1 Maths, Term 1 (Willis)

Template: `maths/p2-deck01.html`. Hub section: "P1 Maths" (`id="p1-maths"`, `data-level="p1"`).

| Path | Title | Must teach |
|---|---|---|
| `maths/p1-deck01.html` | Numbers to 10 | count, read, write 0–10; more/fewer; number order |
| `maths/p1-deck02.html` | Number bonds | bonds within 10; part-whole |
| `maths/p1-deck03.html` | Adding within 10 | add by counting on and bonds; number stories |
| `maths/p1-deck04.html` | Subtracting within 10 | take away, bonds; fact families |

- [ ] Build the four decks with the recipe. Commit `P1 Maths 01–04`.

### Task 5: P3 Maths, Term 1 (Megan)

Template: `maths/p2-deck03.html`. Hub section: "P3 Maths" (`id="p3-maths"`, `data-level="p3"`).

| Path | Title | Must teach |
|---|---|---|
| `maths/p3-deck01.html` | Numbers to 10 000 | place value, compare, order, patterns |
| `maths/p3-deck02.html` | Adding and subtracting to 10 000 | column method with regrouping; estimate to check |
| `maths/p3-deck03.html` | Times tables 6, 7, 8, 9 | build from known tables; commutative pairs |
| `maths/p3-deck04.html` | Multiplying by a 1-digit number | 2- and 3-digit × 1-digit with regrouping |

- [ ] Build with the recipe. Commit `P3 Maths 01–04`.

### Task 6: P1 English and Hanyu Pinyin, Term 1 (Willis)

Templates: `english/p2-eng01.html`, `chinese/cn01.html`.

| Path | Title | Must teach |
|---|---|---|
| `english/p1-eng01.html` | Letter sounds | consonant and short-vowel sounds; blend c-v-c words |
| `english/p1-eng02.html` | Words I know by sight | 40 high-frequency words in sentences |
| `english/p1-eng03.html` | Naming words | nouns; a / an; one and many (-s) |
| `english/p1-eng04.html` | My first sentences | capital letter, full stop, word order |
| `chinese/py01.html` | 汉语拼音 1 | 声母, 单韵母, four tones |
| `chinese/py02.html` | 汉语拼音 2 | 复韵母, 整体认读音节, spelling syllables |

- [ ] Build with the recipe (Chinese decks: `den-voices` in `zh`). Commit `P1 English 01–04, Pinyin 01–02`.

### Task 7: P3 English, Chinese and Science, Term 1 (Megan)

Templates: `english/p2-eng05.html`, `chinese/p2cn01.html`, `science/sci-08.html`.

| Path | Title | Must teach |
|---|---|---|
| `english/p3-eng01.html` | Past and present | simple present and past, regular and irregular verbs |
| `english/p3-eng02.html` | Is it happening now? | present and past continuous |
| `english/p3-eng03.html` | Subject and verb agree | singular/plural agreement, is/are/was/were, has/have |
| `english/p3-eng04.html` | Answering in full sentences | open-ended comprehension: find, lift, rephrase |
| `chinese/p3cn01.html` | 部首和形声字 | radicals, sound and meaning parts |
| `chinese/p3cn02.html` | 量词和形容词 | measure words, AABB/ABB adjectives |
| `chinese/p3cn03.html` | 句型一 | 因为…所以…, 虽然…但是…, 一边…一边… |
| `science/p3-sci01.html` | Living and non-living things | characteristics; classifying |
| `science/p3-sci02.html` | Plants | flowering and non-flowering; parts and functions |
| `science/p3-sci03.html` | Animals | groups by body covering, movement, reproduction |

- [ ] Build with the recipe. Commit in two PRs: English+Chinese, then Science.

### Task 7b: Life Science: two named bacteria

**Files:**
- Modify: `science/sci-06.html` (Microbes for Kids)

- [ ] **Step 1:** Add two learn slides after the bacteria slide, and one quiz question for each:
  - *Staphylococcus aureus* ("staph"): round bacteria in clusters like grapes; lives on skin and in the nose of many healthy people; can cause skin infections if it gets into a cut; wash hands and keep cuts clean and covered.
  - *Escherichia coli* (*E. coli*): rod-shaped; most kinds live harmlessly in the gut of people and animals and help there; some kinds cause food poisoning; wash hands, cook food well, wash fruit and vegetables.
  - Check each fact against a public-health source (WHO, CDC or Singapore's HealthHub/SFA) and cite it in a code comment.
- [ ] **Step 2:** Italicise the scientific names; show the short names kids can say. Reuse `img/sci/mic-coccus.webp` and `img/sci/mic-rod.webp`.
- [ ] **Step 3:** Run polish, voice-tune, den-voices and `node tools/den-check.js science/sci-06.html`: expect 0 failures.
- [ ] **Step 4:** Mark the hub card UPDATED. Commit `Life Science: S. aureus and E. coli`.

### Task 8: P1 Maths 05–14 and boss (Willis)

| Path | Title | Must teach |
|---|---|---|
| `maths/p1-deck05.html` | Shapes and patterns | circle, square, rectangle, triangle; repeating patterns |
| `maths/p1-deck06.html` | First, second, third | ordinal numbers, left/right, before/after |
| `maths/p1-deck07.html` | Numbers to 20 | tens and ones; compare and order |
| `maths/p1-deck08.html` | Adding and subtracting within 20 | make ten; subtract from ten |
| `maths/p1-deck09.html` | Length | longer/shorter/taller; measure in units and cm |
| `maths/p1-deck10.html` | Numbers to 100 | tens and ones; number patterns |
| `maths/p1-deck11.html` | Adding and subtracting within 100 | without and with regrouping |
| `maths/p1-deck12.html` | Groups and sharing | multiplication as equal groups; sharing equally |
| `maths/p1-deck13.html` | Time and money | o'clock and half past; coins and notes |
| `maths/p1-deck14.html` | Picture graphs | read and make simple picture graphs |
| `maths/boss-p1-maths.html` | Beat Baddie: P1 Maths | template `maths/boss-maths.html`; 8 lies from decks 01–14 |

- [ ] Build with the recipe, three PRs (05–08, 09–12, 13–14 + boss).

### Task 9: P3 Maths 05–15 and boss (Megan)

| Path | Title | Must teach |
|---|---|---|
| `maths/p3-deck05.html` | Dividing with remainders | 2- and 3-digit ÷ 1-digit; quotient and remainder |
| `maths/p3-deck06.html` | Two-step word problems | bar models; choosing the operation |
| `maths/p3-deck07.html` | Money | add and subtract in dollars and cents |
| `maths/p3-deck08.html` | Length, mass and volume | km and m, kg and g, ℓ and mℓ; compound units |
| `maths/p3-deck09.html` | Time | hours and minutes, seconds, duration, start and end |
| `maths/p3-deck10.html` | Equivalent fractions | equivalent, simplest form, compare and order |
| `maths/p3-deck11.html` | Adding and subtracting fractions | related fractions within one whole |
| `maths/p3-deck12.html` | Angles | angles as turning; right angles, greater and smaller |
| `maths/p3-deck13.html` | Perpendicular and parallel lines | identify and draw |
| `maths/p3-deck14.html` | Area and perimeter | cm² and m²; rectangles and squares |
| `maths/p3-deck15.html` | Bar graphs | read scales; solve problems from graphs |
| `maths/boss-p3-maths.html` | Beat Baddie: P3 Maths | 8 lies from decks 01–15 |

- [ ] Build with the recipe, three PRs.

### Task 10: P1 English 05–09, boss, and P1 word lists (Willis)

| Path | Title | Must teach |
|---|---|---|
| `english/p1-eng05.html` | Doing words | verbs; am / is / are |
| `english/p1-eng06.html` | Describing words | adjectives; opposites |
| `english/p1-eng07.html` | Where is it? | in, on, under, beside, behind |
| `english/p1-eng08.html` | Asking questions | who, what, where; question mark |
| `english/p1-eng09.html` | Read and tell | a short story; show-and-tell sentences |
| `english/boss-p1-eng.html` | Beat Baddie: P1 English | template `english/boss-eng.html` |
| `spelling/wordlists.html`, `spelling/tingxie.html`, `spelling/spell-eng.html` | P1 lists | add a P1 list picker; lists from the owner, else syllabus-level sets |

- [ ] Build with the recipe, two PRs.

### Task 11: P3 English 05–10, Chinese 04–08, Higher Chinese, Science 04–10, bosses, P3 word lists (Megan)

| Path | Title | Must teach |
|---|---|---|
| `english/p3-eng05.html` | Pronouns and whose | subject, object, possessive |
| `english/p3-eng06.html` | Adjectives and adverbs | comparatives, superlatives, -ly adverbs |
| `english/p3-eng07.html` | Joining ideas | because, although, so, when, while |
| `english/p3-eng08.html` | Speech marks | direct speech punctuation |
| `english/p3-eng09.html` | Planning a composition | four pictures; beginning, problem, solution, ending |
| `english/p3-eng10.html` | Reading aloud and talking | oral: pace, expression, stimulus-based conversation |
| `english/boss-p3-eng.html` | Beat Baddie: P3 English | 8 lies |
| `chinese/p3cn04.html` | 句型二 | 把字句, 被字句, 不但…而且… |
| `chinese/p3cn05.html` | 标点符号 | ，。？！：“”、 |
| `chinese/p3cn06.html` | 阅读理解 | find the answer, answer in a full sentence |
| `chinese/p3cn07.html` | 看图作文 | four pictures: 时间, 地点, 人物, 起因, 经过, 结果 |
| `chinese/p3cn08.html` | 口试 | 朗读, 看图说话, 会话 |
| `chinese/p3hcl01..03.html` | 高华 1–3 | 阅读理解, 词语宝库, 写作 (templates `chinese/hcl01..03.html`) |
| `chinese/boss-p3cn.html` | Beat Baddie: P3 华文 | 8 lies |
| `science/p3-sci04.html` | Fungi and bacteria | what they are, helpful and harmful |
| `science/p3-sci05.html` | Materials | properties and uses |
| `science/p3-sci06.html` | Life cycles of animals | 3-stage and 4-stage cycles |
| `science/p3-sci07.html` | Life cycles of plants | seed to adult; what seeds need |
| `science/p3-sci08.html` | Magnets | poles, attract and repel, magnetic materials |
| `science/p3-sci09.html` | Making and using magnets | stroke and electrical methods; uses |
| `science/p3-sci10.html` | Answering science questions | claim, evidence, reasoning; key words |
| `science/boss-sci-p3.html` | Beat Baddie: P3 Science | add lies from the new decks |
| spelling files | P3 lists | P3 English spelling and 听写 lists |

- [ ] Build with the recipe, one PR per subject group of up to 4 decks.

### Task 12: Finish

- [ ] Run `node tools/den-check.js --planned` and `--hub`: expect 0 failures and no deck left `planned`.
- [ ] Update `README.md`: levels, the manifest, the checker, the archive.
- [ ] On the hub, change `new-sticker` to none on decks older than 3 weeks.
- [ ] Final commit, PR, merge.
