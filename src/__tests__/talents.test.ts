import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
	buyTalent,
	canBuy,
	describeTalentRequirements,
	requirementFulfilled,
	talentVisible,
} from '../game_logic/talentLogic';
import { initialGameState, store, updateGameState } from '../store/store.svelte';
import { talentTree } from '../types/talent';

describe('Talent discovery', () => {
	const [clickyClara, passivePeter] = talentTree.levels[0].talents;
	const [clickGod, friendOfTheHourglass] = talentTree.levels[1].talents;
	const [aquaticBlessing, fingerFury, bargainingBarry, allRounder] = talentTree.levels[2].talents;
	const [blessedCropWater, patientFarmer] = talentTree.levels[3].talents;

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

	it.each([
		[blessedCropWater, aquaticBlessing],
		[blessedCropWater, fingerFury],
		[patientFarmer, allRounder],
		[patientFarmer, bargainingBarry],
	])('unlocks $0.name with $1.name', (talent, prerequisite) => {
		store.gameState.current.talents = [prerequisite.name];
		expect(requirementFulfilled(talent)).toBe(true);
		expect(talentVisible(talent)).toBe(true);
		expect(canBuy(talent)).toBe(true);
		buyTalent(talent);
		expect(store.gameState.current.talents).toContain(talent.name);
	});

	it.each([blessedCropWater, patientFarmer])('keeps $name locked without either prerequisite', (talent) => {
		store.gameState.current.talents = [clickGod.name];
		expect(requirementFulfilled(talent)).toBe(false);
		expect(talentVisible(talent)).toBe(false);
		expect(canBuy(talent)).toBe(false);
	});

	it.each([
		[blessedCropWater, aquaticBlessing, fingerFury],
		[patientFarmer, allRounder, bargainingBarry],
	])('allows $0.name when both alternatives are owned', (talent, first, second) => {
		store.gameState.current.talents = [first.name, second.name];
		expect(canBuy(talent)).toBe(true);
	});

	it('shows alternative requirements without revealing hidden talents', () => {
		store.gameState.harvested.talents.push(blessedCropWater.name);
		expect(describeTalentRequirements(blessedCropWater)).toBe('one of its prerequisites');

		store.gameState.current.talents = [clickGod.name];
		expect(describeTalentRequirements(blessedCropWater)).toBe('one of Aquatic Blessing or Finger Fury');
		expect(describeTalentRequirements(patientFarmer)).toBe('one of its prerequisites');

		store.gameState.current.talents.push(friendOfTheHourglass.name);
		expect(describeTalentRequirements(patientFarmer)).toBe('one of All rounder or Bargaining Barry');
	});
});
