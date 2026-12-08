# Stream report: sites.js

Files: games/den-island/js/sites.js, games/den-island/test/sites.test.mjs, games/den-island/test/sites-layout-stub.mjs (test-only stub, extra file under test/ as the brief allowed).

## Layout choice
sites.js statically imports `{ BRIDGE, REPAIRS, GATE }` from './layout.js' (exact Task 3 names). Layout.js is absent on this branch, so
sites.test.mjs registers a resolve hook that maps './layout.js' to test/sites-layout-stub.mjs ONLY while js/layout.js does not exist.
After merge the real layout.js is used automatically. Stub values: BRIDGE per brief; GATE.stone 10 (cells placeholder); REPAIRS 3 stone + 1 plank each (positions placeholder).
Tests read counts from the imported layout where possible, but allNeeds asserts the plan's numbers (bridge 6, repairs 3 stone + 1 plank each, gate 10), so tuning those would need the test updated.

## Exports (games/den-island/js/sites.js)
- `REPAIR_CENTS = 100`, `CHEST_CENTS = 200`
- `BLUEPRINTS = { cottage, tall }`, each `{ id, name, cells: [[dx,dy,dz,type]] }` (cottage 54 cells, tall 74), cell order: layer by layer (dy), cell 0 = stone at plot (0,0,0). Tall windows at dx 3 and 7, dz 5.
- `siteCells(save, siteId) -> [{i,x,y,z,type}]` ('house' | 'bridge' | 'repair:mango' | 'repair:toffee'; unknown -> [])
- `filledOf(save, siteId) -> number[]` (unique ints, in range only)
- `siteNeeds(save, siteId) -> {[type]: n}` (unfilled only, no zero keys), `siteDone(save, siteId) -> boolean`
- `allNeeds(save) -> {[type]: n}` (open house unless in house.done, bridge, repairs, gate stone until unlocks.gate)
- `whyNot(save, siteId, i, type) -> null|'wrong'|'empty'|'filled'|'clash'`. Order: bad index/site/type -> 'wrong'; filled; house plot-block clash; type mismatch -> 'wrong'; no block -> 'empty'.
- `fillCell(save, siteId, i, type) -> Save|null`
- `clashes(save) -> [[x,y,z,type]]` (old plot blocks on the current house's unfilled cells)
- `finishHouse(save) -> {save, firstTime}` (only acts if siteDone('house'); else firstTime false, unchanged)
- `finishRepair(save, id) -> {save, firstTime}` (id 'mango' or 'repair:mango'; needs the repair done; +100 cents, pushes thanked)
- `openGate(save) -> Save|null`, `openChest(save) -> {save, firstTime}`
- `checklist(save) -> [{type, need, have}]` (need = still unfilled count; order stone, brick, plank, glass, roof)
- `WHERE` (verbatim), `chowdieLine(save) -> string` (singular noun when n is 1; stone is never pluralised; if all blocks are held but house unfinished: 'You have all the blocks! Tap the ghost blocks to build your house.')
- Not exported: plural/singular names (ghost.js/build.js use BLOCK_NAMES for the 'This spot needs a ...' line).

All functions are pure and do not mutate input. Tests: 42 pass (sites + state).
