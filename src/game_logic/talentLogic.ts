import { store, updateGameState } from '../store/store.svelte';
import { talentTree, type Talent } from '../types/talent';
import { BASE_COST_TALENT } from '../util/constants';

export function getTalentCost() {
	return BASE_COST_TALENT * Math.pow(10, 0 + store.gameState.current.talents.length);
}

export function talentOwned(talent: Talent): boolean {
	return store.gameState.current.talents.includes(talent.name);
}

export function talentRequirements(talent: Talent): string[] {
	if (!talent.requires) {
		return [];
	}
	return typeof talent.requires === 'string' ? [talent.requires] : talent.requires;
}

export function requirementFulfilled(talent: Talent): boolean {
	const requirements = talentRequirements(talent);
	return requirements.length === 0 || requirements.some((name) => store.gameState.current.talents.includes(name));
}

export function talentVisible(talent: Talent): boolean {
	return requirementFulfilled(talent) || store.gameState.harvested.talents.includes(talent.name);
}

export function describeTalentRequirements(talent: Talent): string {
	const requirements = talentRequirements(talent);
	const talents = talentTree.levels.flatMap((level) => level.talents);
	const hasHiddenRequirement = requirements.some((name) => {
		const required = talents.find((candidate) => candidate.name === name);
		if (!required) {
			throw new Error(`Unknown prerequisite talent: ${name}`);
		}
		return !talentVisible(required);
	});
	if (hasHiddenRequirement) {
		return requirements.length > 1 ? 'one of its prerequisites' : 'a prerequisite talent';
	}
	return `${requirements.length > 1 ? 'one of ' : ''}${requirements.join(' or ')}`;
}

export function canBuy(talent: Talent): boolean {
	if (store.gameState.current.talents.includes(talent.name)) {
		return false;
	}
	const cost = getTalentCost();
	if (cost > store.gameState.current.seeds) {
		return false;
	}
	if (!requirementFulfilled(talent)) {
		return false;
	}
	return true;
}

export function buyTalent(talent: Talent) {
	if (!canBuy(talent)) {
		console.warn(`Can not buy talent ${talent.name}!`);
		return;
	}
	const cost = getTalentCost();
	let newGameState = store.gameState;
	newGameState.current.talents.push(talent.name);
	updateGameState({
		...newGameState,
		current: {
			...newGameState.current,
			seeds: newGameState.current.seeds - cost,
		},
	});
}
