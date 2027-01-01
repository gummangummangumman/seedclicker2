<script lang="ts">
	import { store, updateGameState, updateSettings } from '../store/store.svelte';
	import { addSeeds, click, offlineProgress, oneSecondPassing } from '../game_logic/gameLogic';
	import { format } from '../util/number_formatting';
	import { onMount } from 'svelte';
	import Stats from '../pages/Stats.svelte';
	import Items from '../pages/Items.svelte';
	import type { Page } from '../types/page';
	import Talents from '../pages/Talents.svelte';
	import Harvest from '../pages/Harvest.svelte';
	import SaveAndLoad from '../pages/SaveAndLoad.svelte';
	import SeedClicker from '../components/SeedClicker.svelte';
	import {
		loadGameFromLocalStorage,
		loadSettingsFromLocalStorage,
		resumeGameAutosave,
		saveGameToLocalStorage,
	} from '../game_logic/browserStorage';
	import { BASE_COST_TALENT, BASE_COST_HARVEST, SEED_LIMIT_UNLOCK_DAILIES } from '../util/constants';
	import Settings from '../pages/Settings.svelte';
	import Faq from '../pages/Faq.svelte';
	import { setBackground } from '../util/background';
	import { timestampSeconds } from '../util/save';
	import OfflineProgressPopup from '../components/OfflineProgressPopup.svelte';
	import type { OfflineProgress } from '../types/offlineProgress';
	import Plantation from '../pages/Plantation.svelte';
	import Daily from '../pages/Daily.svelte';

	const gameplayPages: Page[] = [
		{
			name: 'Items',
			component: Items,
		},
		{
			name: 'Talents',
			component: Talents,
			requirement: () => store.gameState.current.peakLifetimeSeeds >= BASE_COST_TALENT,
		},
		{
			name: 'Harvest',
			component: Harvest,
			requirement: () =>
				store.gameState.harvested.harvestCount > 0 ||
				store.gameState.current.totalLifetimeSeeds > BASE_COST_HARVEST,
		},
		{
			name: 'Plantation',
			component: Plantation,
			requirement: () => store.gameState.current.items[5][1] > 0,
		},
		{
			name: 'Daily',
			component: Daily,
			requirement: () => store.gameState.current.totalLifetimeSeeds > SEED_LIMIT_UNLOCK_DAILIES,
		},
	];
	const miscPages: Page[] = [
		{
			name: '📈',
			description: 'Stats',
			component: Stats,
		},
		{
			name: '⚙️',
			description: 'Settings',
			component: Settings,
		},
		{
			name: '❓',
			description: 'RAQ - Rarely asked questions',
			component: Faq,
		},
		{
			name: '💾',
			description: 'Save and load',
			component: SaveAndLoad,
		},
	];
	let currentPage = $state(gameplayPages[0]);
	let offlineProgressAdded: OfflineProgress | null = $state(null);
	let failedSave: string | null = $state(null);
	let autosaveError = $state('');

	function secondPassed() {
		oneSecondPassing();
		saveGameToLocalStorage(store.gameState);
	}

	onMount(() => {
		const loaded = loadGameFromLocalStorage();
		updateGameState(loaded.gameState);
		failedSave = loaded.failedSave;
		updateSettings(loadSettingsFromLocalStorage());
		setBackground(store.settings.theme);
		function handleKeyup(event: KeyboardEvent) {
			const target = event.target;
			if (
				target instanceof HTMLElement &&
				(target.isContentEditable || target.matches('input, textarea, select'))
			) {
				return;
			}
			switch (event.key) {
				case 'Enter':
				case ' ':
					click();
					break;
				//midlertidig juks :^)
				case 'ø':
					addSeeds(store.gameState, 15_000, false);
					for (const crop of store.gameState.current.plantedCrops) {
						crop.finishTime = Math.min(crop.finishTime, timestampSeconds());
					}
					break;
				case 'æ':
					addSeeds(store.gameState, store.gameState.current.seeds * 10, false);
					break;
				case 'å':
					addSeeds(store.gameState, 5_000_000, false);
					break;
				case 'p':
					updateGameState({
						...store.gameState,
						daily: { ...store.gameState.daily, date: '' },
					});
					break;
				case 's':
					console.log($state.snapshot(store.gameState));
					break;
				case 'i':
					console.log($state.snapshot(store.settings));
					break;
			}
		}
		document.addEventListener('keyup', handleKeyup);

		offlineProgressAdded = offlineProgress(store.gameState);

		function handleFocus() {
			offlineProgressAdded = offlineProgress(store.gameState);
		}
		window.addEventListener('focus', handleFocus);
		const interval = setInterval(secondPassed, 1000);

		return () => {
			clearInterval(interval);
			document.removeEventListener('keyup', handleKeyup);
			window.removeEventListener('focus', handleFocus);
		};
	});

	function replaceFailedSave() {
		if (!window.confirm('Replace the unreadable save with your current game and resume autosaving?')) {
			return;
		}
		try {
			resumeGameAutosave(store.gameState);
			failedSave = null;
			autosaveError = '';
		} catch (error) {
			console.error('Could not resume autosaving', error);
			autosaveError = 'Could not save your game. Autosaving is still paused.';
		}
	}
</script>

<svelte:head>
	<title>SC 2 | {format(store.gameState.current.seeds, store.settings.formatting)}</title>
</svelte:head>

<section class="py-8 text-center bg-bg text-text {store.settings.theme}">
	{#if failedSave !== null}
		<div role="alert" class="m-4 p-4 border border-red-600">
			<p>Your browser save could not be loaded. Autosaving is paused to protect it.</p>
			<p>Original save (select and copy):</p>
			<br />
			<pre class="max-h-32 overflow-auto whitespace-pre-wrap break-all text-xs select-all italic">{failedSave ||
					'(empty save)'}</pre>
			<br />
			<p>To restore a backup, use the Save and load page, then resume autosaving.</p>
			<button class="p-2 border border-secondary" onclick={replaceFailedSave}>Replace save and resume</button>
			{#if autosaveError}
				<p>{autosaveError}</p>
			{/if}
		</div>
	{/if}
	<SeedClicker />
	<div class="m-2">
		{#each gameplayPages as page}
			{#if !page.requirement || page.requirement()}
				<button
					class="p-2 border border-secondary {currentPage.name == page.name
						? 'bg-secondary'
						: 'hover:bg-primary'}"
					onclick={() => (currentPage = page)}
					title={page.description}
				>
					{page.name}
				</button>
			{/if}
		{/each}
		<br />
		{#each miscPages as page}
			<button
				class="p-2 border border-secondary {currentPage.name == page.name
					? 'bg-secondary'
					: 'hover:bg-primary'}"
				onclick={() => (currentPage = page)}
				title={page.description}
			>
				{page.name}
			</button>
		{/each}
	</div>
	{#if offlineProgressAdded && offlineProgressAdded.seedsEarned > 0}
		<OfflineProgressPopup offlineProgress={offlineProgressAdded} onClose={() => (offlineProgressAdded = null)} />
	{/if}

	<currentPage.component />
</section>
