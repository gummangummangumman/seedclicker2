<script lang="ts">
	import type { MouseEventHandler } from 'svelte/elements';
	import {
		canBuy,
		describeTalentRequirements,
		requirementFulfilled,
		talentOwned,
		talentVisible,
	} from '../../game_logic/talentLogic';
	import { store } from '../../store/store.svelte';
	import type { Talent } from '../../types/talent';
	import { isDarkMode } from '../../util/background';
	import Button from '../Button.svelte';

	interface Props {
		talent: Talent;
		onclick: MouseEventHandler<HTMLButtonElement>;
	}

	let { talent, onclick }: Props = $props();

	function getTitle(): string | null {
		if (!requirementFulfilled(talent)) {
			return `${talent.name} - ⚠️ requires ${describeTalentRequirements(talent)}`;
		} else if (!talentOwned(talent) && !canBuy(talent)) {
			return `${talent.name} - ⚠️ can not afford`;
		}
		return talent.name;
	}
</script>

{#if talentVisible(talent)}
	<div class="relative flex flex-col items-center">
		<Button
			{onclick}
			title={getTitle()}
			custom={true}
			class="
				{talentOwned(talent) && 'bg-secondary'}
				{canBuy(talent) && 'bg-primary'}
				mt-2 w-20 h-20 border border-black rounded-full
			"
		>
			<img
				src={`talents/${talent.name.replaceAll(' ', '_').toLowerCase()}.png`}
				alt={talent.name}
				class="rounded-full {isDarkMode(store.settings) ? 'invert' : ''}"
			/>
			<p
				class="absolute top-full left-1/2 -translate-x-1/2 w-20 sm:w-36 bg-bg px-1 text-sm leading-tight mt-1"
				aria-hidden="true"
			>
				{talent.name}
			</p>
		</Button>
	</div>
{/if}
