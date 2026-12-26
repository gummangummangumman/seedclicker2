import { initialGameState } from '../store/store.svelte';
import type { GameState } from '../types/gameState';
import { initialSettings, type Settings } from '../types/settings';
import { getSave, loadSave } from '../util/save';

const LOCALSTORAGE_GAME_NAME = 'save';
const LOCALSTORAGE_SETTINGS_NAME = 'settings';
let autosaveBlocked = true;

export function saveGameToLocalStorage(gameState: GameState) {
	if (typeof window === 'undefined' || autosaveBlocked) {
		return;
	}
	const save = getSave(gameState);
	localStorage.setItem(LOCALSTORAGE_GAME_NAME, save);
}

export function resumeGameAutosave(gameState: GameState) {
	localStorage.setItem(LOCALSTORAGE_GAME_NAME, getSave(gameState));
	autosaveBlocked = false;
}

export function loadGameFromLocalStorage(): { gameState: GameState; failedSave: string | null } {
	if (typeof window === 'undefined') {
		return { gameState: initialGameState, failedSave: null };
	}
	autosaveBlocked = true;
	const save = localStorage.getItem(LOCALSTORAGE_GAME_NAME);
	if (save == null) {
		console.log('No save found in browser - starting new game');
		autosaveBlocked = false;
		return { gameState: initialGameState, failedSave: null };
	}
	try {
		const gameState = loadSave(save);
		autosaveBlocked = false;
		return { gameState, failedSave: null };
	} catch (e) {
		console.error('Could not load save from browser');
		console.error(e);
		return { gameState: initialGameState, failedSave: save };
	}
}

export function saveSettingsToLocationStorage(settings: Settings) {
	if (typeof window === 'undefined') {
		return;
	}
	localStorage.setItem(LOCALSTORAGE_SETTINGS_NAME, JSON.stringify(settings));
}

export function loadSettingsFromLocalStorage(): Settings {
	if (typeof window === 'undefined') {
		return initialSettings;
	}
	const settings = localStorage.getItem(LOCALSTORAGE_SETTINGS_NAME);
	if (settings == null || settings == '') {
		console.log('No settings found in browser - using default settings');
		return initialSettings;
	}
	try {
		return JSON.parse(settings!);
	} catch (e: any) {
		console.error('Could not load settings from browser');
		console.error(e);
		return initialSettings;
	}
}
