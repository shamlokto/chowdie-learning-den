/* Island life's save fields (farm, fish, pets, errands, stickers): defaults, copy and salvage, for state.js.
   Each field is salvaged on its own, so an old save (with none of them) loads with nothing lost. Imports nothing from state.js. */
import { FARM_DEFAULT, cloneFarm, salvageFarm } from './farm.js';
import { FISH_DEFAULT, cloneFish, salvageFish } from './fishing.js';
import { PETS_DEFAULT, clonePets, salvagePets } from './pets.js';
import { ERRANDS_DEFAULT, salvageErrands } from './errands.js';

export const LIFE_KEYS = ['farm', 'fish', 'pets', 'errands', 'stickers'];
export const lifeEmpty = () => ({ farm: FARM_DEFAULT(), fish: FISH_DEFAULT(), pets: PETS_DEFAULT(), errands: ERRANDS_DEFAULT(), stickers: { looked: [] } });
export const lifeClone = s => ({
  farm: s.farm ? cloneFarm(s.farm) : FARM_DEFAULT(),
  fish: s.fish ? cloneFish(s.fish) : FISH_DEFAULT(),
  pets: s.pets ? clonePets(s.pets) : PETS_DEFAULT(),
  errands: s.errands ? { date: s.errands.date, list: s.errands.list.map(x => ({ ...x })), done: s.errands.done || 0 } : ERRANDS_DEFAULT(),
  stickers: { looked: s.stickers ? s.stickers.looked.slice() : [] },
});
export const lifeSalvage = s => ({
  farm: salvageFarm(s.farm), fish: salvageFish(s.fish), pets: salvagePets(s.pets), errands: salvageErrands(s.errands),
  stickers: { looked: s.stickers && Array.isArray(s.stickers.looked) ? [...new Set(s.stickers.looked.filter(v => typeof v === 'string' && v.length < 64))] : [] },
});
