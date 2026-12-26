import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buyTalent, talentVisible } from '../game_logic/talentLogic';
import { initialGameState, store, updateGameState } from '../store/store.svelte';
import { talentTree } from '../types/talent';

describe('Talent discovery', () => {
	const [clickyClara, passivePeter] = talentTree.levels[0].talents;
	const [clickGod, friendOfTheHourglass] = talentTree.levels[1].talents;
	const [aquaticBlessing, fingerFury] = talentTree.levels[2].talents;
	const [blessedCropWater] = talentTree.levels[3].talents;

	beforeEach(() => {
		const gameState = structuredClone(initialGameState);
		gameState.current.seeds = 1_000_000_000_000;
		updateGameState(gameState);
	});

	afterEach(() => updateGameState(structuredClone(initialGameState)));

	it('reveals only children of purchased talents', () => {
		expect(talentVisible(clickyClara)).toBe(true);
		expect(talentVisible(passivePeter)).toBe(true);
		expect(talentVisible(clickGod)).toBe(false);

		buyTalent(clickyClara);
		expect(talentVisible(clickGod)).toBe(true);
		expect(talentVisible(aquaticBlessing)).toBe(false);
		expect(talentVisible(friendOfTheHourglass)).toBe(false);

		buyTalent(clickGod);
		expect(talentVisible(aquaticBlessing)).toBe(true);
		expect(talentVisible(fingerFury)).toBe(true);
		expect(talentVisible(blessedCropWater)).toBe(false);
	});

	it('keeps previously owned talents visible without revealing their hidden children', () => {
		store.gameState.harvested.talents.push(clickGod.name);
		expect(talentVisible(clickGod)).toBe(true);
		expect(talentVisible(aquaticBlessing)).toBe(false);
	});
});
