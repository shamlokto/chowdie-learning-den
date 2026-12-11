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

## Fix round 1
- New `whyNot` reason `'support'` (order: wrong, filled, clash, support, type-mismatch wrong, empty). Allowed when the cell is on the site's bottom row (lowest y), or the site cell directly below is filled, or (no site cell below) a horizontally adjacent site cell is filled. A cell with no cell below AND no horizontal neighbour at all counts as supported (the "wall or edge" clause). I did NOT count a neighbour position outside the footprint as support for every edge cell: that would let the roof ridge ends float first. Chowdie line: `SUPPORT_LINE = 'That block needs something under it first.'` (exported; the brief has none, so this is the coordinator's wording).
- New `unfillCell(save, siteId, i) -> Save|null` (block back, counts +1, never touches coins or flags) and `whyNotUndo(save, siteId, i) -> null|'wrong'|'notfilled'|'done'|'holds'`. 'done' = the site is complete (house complete or finished, repair complete or thanked, bridge complete). 'holds' = a filled cell sits directly on it (my addition, so undo cannot leave a floating block).
- Tests: support refusals (ridge, middle planks, lintel, wall below), a "take the last allowed cell" adversary and 50 random orders finish both houses, the bridge and both repairs; undo refund, no farming, holds, done refusals.
- I weakened the brief's "dy === 0 or the cell below is in the blueprint" test, because the brief's own blueprints break it (door lintel, middle plank row, roof cap). The test now checks that every cell is on the ground, has a cell below, or is joined through same-level cells to one that does (a closure from the grounded cells, so floating pairs fail).
- Review minors: singular path tested ("1 more plank."), dead `one` removed, clash test now uses `migrate` and `removeAt` (refund, clashes [], whyNot null), repair test picks the stone cell by type.
- Integrator: map 'support' to SUPPORT_LINE in build.js, and wire an undo (tap a filled ghost cell while in take mode, say) to unfillCell, then rebuild voxels.
