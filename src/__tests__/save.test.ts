import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { loadGameFromLocalStorage, resumeGameAutosave, saveGameToLocalStorage } from '../game_logic/browserStorage';
import { initialGameState } from '../store/store.svelte';
import { getSave, loadSave } from '../util/save';
import type { GameState } from '../types/gameState';

describe('Saving and loading', () => {
	it('Saved string is unreadable', () => {
		const saveString = getSave(initialGameState);
		expect(saveString.includes('clicks')).toBe(false);
		expect(saveString.includes('seeds')).toBe(false);
		expect(saveString.includes('items')).toBe(false);
	});
	it('Saved and loaded game is a valid gameState object', () => {
		const saveString = getSave(initialGameState);
		const loadedGame = loadSave(saveString);
		expect(loadedGame.current.seeds).toBe(0);
		expect(loadedGame.current.seconds).toBe(0);
		expect(loadedGame.harvested.seeds).toBe(0);
	});
	it('Saved and loaded has an anti-cheat token', () => {
		const saveString = getSave(initialGameState);
		const loadedGame = loadSave(saveString);
		expect(loadedGame.antiCheatToken).toBeTruthy();
	});
});

describe('Anti-cheat', () => {
	it('Saved and loaded has an anti-cheat token', () => {
		const saveString = getSave(initialGameState);
		const loadedGame = loadSave(saveString);
		expect(loadedGame.antiCheatToken).toBeTruthy();
	});

	describe('Browser save recovery', () => {
		let saved: string | null;
		let setItem: ReturnType<typeof vi.fn>;

		beforeEach(() => {
			saved = null;
			setItem = vi.fn((_key: string, value: string) => {
				saved = value;
			});
			vi.stubGlobal('window', {});
			vi.stubGlobal('localStorage', { getItem: () => saved, setItem });
			vi.spyOn(console, 'error').mockImplementation(() => {});
		});

		afterEach(() => {
			vi.restoreAllMocks();
			vi.unstubAllGlobals();
		});

		it('preserves an unreadable save until autosaving is explicitly resumed', () => {
			saved = 'unreadable save';
			expect(loadGameFromLocalStorage().failedSave).toBe(saved);
			saveGameToLocalStorage(initialGameState);
			expect(setItem).not.toHaveBeenCalled();
			expect(saved).toBe('unreadable save');

			resumeGameAutosave(initialGameState);
			expect(loadSave(saved!)).toEqual(expect.objectContaining({ current: initialGameState.current }));
			setItem.mockClear();
			saveGameToLocalStorage(initialGameState);
			expect(setItem).toHaveBeenCalledOnce();
		});

		it('keeps autosaving paused if replacing the save fails', () => {
			saved = '';
			expect(loadGameFromLocalStorage().failedSave).toBe('');
			setItem.mockImplementationOnce(() => {
				throw new Error('Storage unavailable');
			});
			expect(() => resumeGameAutosave(initialGameState)).toThrow('Storage unavailable');
			setItem.mockClear();
			saveGameToLocalStorage(initialGameState);
			expect(setItem).not.toHaveBeenCalled();
			expect(saved).toBe('');
		});

		it('continues autosaving after a valid save is loaded', () => {
			saved = getSave(initialGameState);
			expect(loadGameFromLocalStorage().failedSave).toBeNull();
			saveGameToLocalStorage(initialGameState);
			expect(setItem).toHaveBeenCalledOnce();
		});
	});
	it('Randomly tampered with file throws error', () => {
		const saveString = getSave(initialGameState);
		const tamperedWithSaveString = saveString.replace('a', 'b');
		expect(() => loadSave(tamperedWithSaveString)).toThrowError();
	});
	it('Decoded save string which is cheated and encoded throws an error', () => {
		const saveString = getSave(initialGameState);

		let decoded = atob(saveString);
		const decoder = new TextDecoder();
		const uintArray = new Uint8Array([...decoded].map((char) => char.charCodeAt(0)));
		decoded = decoder.decode(uintArray);
		const cheatJson = decoded.replace('"seeds":0', '"seeds":123');

		// verifying cheat attempt
		const cheatGameState = JSON.parse(cheatJson) as GameState;
		expect(cheatGameState.current.seeds).toBe(123);

		// cheated json throws an error
		const encoder = new TextEncoder();
		const encodedCheatJson = btoa(String.fromCharCode(...encoder.encode(cheatJson)));
		expect(() => loadSave(encodedCheatJson)).toThrowError();

		// valid json does get loaded with this method
		const encodedValidJson = btoa(String.fromCharCode(...encoder.encode(decoded)));
		expect(loadSave(encodedValidJson).current.seeds).toBe(0);
	});
});
