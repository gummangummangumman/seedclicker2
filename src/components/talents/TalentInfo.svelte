<script lang="ts">
	import {
		buyTalent,
		canBuy,
		describeTalentRequirements,
		requirementFulfilled,
		talentOwned,
	} from '../../game_logic/talentLogic';
	import type { Talent } from '../../types/talent';
	import Button from '../Button.svelte';

	interface Props {
		talent: Talent;
	}

	let { talent }: Props = $props();
</script>

<div class="min-h-[9rem] p-4">
	<h1>{talent.name}</h1>
	<p class="font-bo">{talent.description}</p>
	{#if talent.requires && requirementFulfilled(talent)}
		<p class="text-xs">Requires {describeTalentRequirements(talent)}</p>
	{/if}
	{#if canBuy(talent)}
		<Button onclick={() => buyTalent(talent)} class="px-4 mt-3">Buy</Button>
	{:else if talentOwned(talent)}
		<p class="pt-3 text-lg">✅</p>
	{:else if !requirementFulfilled(talent)}
		<p class="pt-3 text-sm">⚠️ Requires {describeTalentRequirements(talent)} ⚠️</p>
	{:else}
		<p class="pt-3 text-sm">⚠️ You can not afford upgrading yet ⚠️</p>
	{/if}
</div>

<style>
	h1 {
		font-size: larger;
		font-weight: bold;
	}
</style>
