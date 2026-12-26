<script lang="ts">
	import EmptyTalentInfo from '../components/talents/EmptyTalentInfo.svelte';
	import TalentInfo from '../components/talents/TalentInfo.svelte';
	import TalentView from '../components/talents/TalentView.svelte';
	import { getCurrencyName } from '../game_logic/dailyLogic';
	import { getTalentCost, talentOwned, talentRequirements, talentVisible } from '../game_logic/talentLogic';
	import { store } from '../store/store.svelte';
	import { talentTree, type Talent } from '../types/talent';
	import { format } from '../util/number_formatting';

	let selectedTalent: Talent | null = $state(null);

	const treeWidth = 400;
	const rowHeight = 160;
	// Match the talent button's top margin and size.
	const iconTop = 8;
	const iconSize = 80;
	const nodes = talentTree.levels.flatMap((level, row) =>
		level.talents.map((talent, index) => ({
			talent,
			x: ((index + 0.5) * treeWidth) / level.talents.length,
			row,
		})),
	);
	const connections = $derived.by(() =>
		nodes.flatMap((child) =>
			nodes.flatMap((parent) => {
				if (
					!talentRequirements(child.talent).includes(parent.talent.name) ||
					!talentVisible(parent.talent) ||
					!talentVisible(child.talent)
				) {
					return [];
				}
				const start = parent.row * rowHeight + iconTop + iconSize;
				const end = child.row * rowHeight + iconTop;
				const middle = (start + end) / 2;
				return [
					{
						path: `M ${parent.x} ${start} V ${middle} H ${child.x} V ${end}`,
						owned: talentOwned(parent.talent),
					},
				];
			}),
		),
	);
	function colSpanForLevel(talents: Talent[]) {
		switch (talents.length) {
			case 1:
				return 'col-span-4';
			case 2:
				return 'col-span-2';
			case 4:
			default:
				return '';
		}
	}
</script>

<div class="my-8 max-w-screen-sm sm:mx-auto">
	<p>
		It costs <strong>{format(getTalentCost(), store.settings.formatting)}</strong>
		{getCurrencyName().toLowerCase()} to upgrade.
	</p>
	<div class="my-8">
		{#if selectedTalent != null}
			<TalentInfo talent={selectedTalent} />
		{:else}
			<EmptyTalentInfo />
		{/if}
		<div class="relative pb-12">
			<svg
				class="absolute top-0 left-0 w-full pointer-events-none text-text opacity-60"
				style:height={`${talentTree.levels.length * rowHeight}px`}
				viewBox={`0 0 ${treeWidth} ${talentTree.levels.length * rowHeight}`}
				preserveAspectRatio="none"
				aria-hidden="true"
			>
				<defs>
					<marker id="talent-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
						<path d="M 0 0 L 6 3 L 0 6 Z" fill="currentColor" />
					</marker>
				</defs>
				{#each connections as connection}
					<path
						d={connection.path}
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-dasharray={connection.owned ? undefined : '5 5'}
						vector-effect="non-scaling-stroke"
						marker-end="url(#talent-arrow)"
					/>
				{/each}
			</svg>
			<div class="relative grid grid-cols-4" style:grid-auto-rows={`${rowHeight}px`}>
				{#each talentTree.levels as level}
					{#each level.talents as talent}
						<div class={colSpanForLevel(level.talents)}>
							<TalentView {talent} onclick={() => (selectedTalent = talent)} />
						</div>
					{/each}
				{/each}
			</div>
		</div>
	</div>
</div>
