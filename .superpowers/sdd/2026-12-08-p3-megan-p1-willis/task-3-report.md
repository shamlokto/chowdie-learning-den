# Task 3 report: Hub levels and the P2 archive

## Changes
- `tools/den-levels.py` (new, idempotent): tags every `section.curriculum-section` with `data-level` (existing values kept; otherwise the majority level of its cards from `levels.json`, ties go to `all`). A mixed section is split: minority-level cards move into a new section right after it. Only one such case today: `chinese/tx-p2.html` sat in the Spelling nest, now `#spelling-nest-p2` (badges recounted 4 -> 3 and 1 lesson). Then every panel's p2 sections are wrapped in `<details class="level-archive"><summary>Primary 2 archive</summary>` placed last in the panel; no p2 sections, no archive (Science, Music, Stories, Bible, Grown-ups have none). Existing archive wrappers are unwrapped and rebuilt on each run.
- `index.html`: CSS makes each subject panel a flex column; `order` gives p1, p3, all, archive (non-section children such as banner and sub-nav stay on top); `body[data-user-level=p1|p3]` moves that level first. `const USER_LEVEL={willis:'p1',megan:'p3'}` sets/clears `body.dataset.userLevel` inside the sign-in `render()` (runs on load, sign-in and Switch). Search `filter()` opens an archive that contains a hit (hides it when it has none) and closes it again when the search is cleared (only if it opened it). `#p2-...` hash targets and sub-nav links (Chinese has P2 links) open the enclosing archive.
- `tools/den-map.py`: UPDATED removed from abacus, desk, microscope, nest (lantern was not in the set); map re-run.
- `tools/den-check.js`: `--hub` mode (starts a small local http server because `stickers.html` fetches `index.html`, which `file://` blocks; blocks script.google.com).

## The five --hub checks
1. Order: for willis, megan, daddy and no user, on the search view (all panels), per panel the visual order (by bounding-box top) of visible sections + archive. Child: first section is their level whenever the panel has one (Chinese for Willis, Science for Megan today; Maths too once it has p1/p3 sections); rest in p1,p3,all,archive. Others: non-decreasing rank everywhere; archive last. Also asserts `body[data-user-level]`. Fails if no panel was checkable.
2. Archive: closed by default (`open` property and attribute) on `#maths`, last child of its panel, every section has a valid `data-level`, every live p2 manifest path has a card inside an archive and none outside, nothing non-p2 inside.
3. Stars: seeds `denStars:willis` with a first-try attempt event and a deck bonus event for `maths/p2-deck01.html` (format read from stars.js); `bank.html` history must contain the deck title (Google script blocked so it uses the local log); `stickers.html` must list a non-locked sticker with that title.
4. Search "fractions": a visible card inside the archive, archive open, clicking navigates to the deck URL; clearing the search closes the archive again.
5. `index.html#maths`: Maths panel shown, subject view, no other panels, archive exists, closed, summary visible.

Note: the brief's check 1 names the Maths panel, but Maths has no P1/P3 sections until later tasks; the test checks every panel that has the child's level, so it covers Maths automatically once those exist.

## Evidence
- Before the hub change (original index.html): `--hub` FAILED (no data-level, no archive, no user level).
- After: `hub: 5 checks, 0 failures`; `--self-test`: `self-test passed`.
- Idempotency: first run "updated" md5 280334e4e3ddeb04d4ac66b1bf52aa56; second run "unchanged", same md5; re-run again after CSS/JS edits and den-map: "unchanged".
- Screenshots (viewed): /tmp/claude-0/-home-user-chowdie-learning-den/baa9310a-46ae-5e78-b279-ad6fd6b6e56f/scratchpad/task3/{willis,megan}-{chinese,science,den,chinese-open}-{1280,390}.png. Willis Chinese: P1 first, Cantonese, closed archive; Megan Science: P3 first; opened Chinese archive shows P2 sections cleanly at 390.
- Full run: `node tools/den-check.js` -> 96 decks, 0 failures.
