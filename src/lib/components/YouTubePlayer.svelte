<script lang="ts">
	import { onMount } from 'svelte';
	import { loadYouTube } from '#lib/audio/index.js';
	import { t } from '#lib/i18n/index.js';

	let { id, covered, close }: { id: string; covered: boolean; close: () => void } = $props();
	let frame: HTMLDivElement;
	let player: YT.Player | undefined;
	let failed = $state(false);
	let visible = false;

	export function pause() {
		player?.pauseVideo?.();
	}

	function checkVisibility() {
		if (covered || document.hidden || !visible) pause();
	}

	$effect(() => {
		if (covered) pause();
	});

	onMount(() => {
		let disposed = false;
		const observer = new IntersectionObserver(([entry]) => {
			visible = entry.intersectionRatio >= 0.5;
			checkVisibility();
		}, { threshold: 0.5 });
		observer.observe(frame);
		document.addEventListener('visibilitychange', checkVisibility);
		loadYouTube().then(() => {
			if (disposed) return;
			player = new YT.Player(frame.appendChild(document.createElement('div')), {
				videoId: id,
				width: '100%',
				height: '100%',
				host: 'https://www.youtube-nocookie.com',
				playerVars: { origin: location.origin, playsinline: 1 },
				events: {
					onError: () => { failed = true; },
					onStateChange: ({ data }) => {
						if (data === YT.PlayerState.PLAYING) checkVisibility();
					}
				}
			});
		}).catch(() => { failed = true; });
		return () => {
			disposed = true;
			observer.disconnect();
			document.removeEventListener('visibilitychange', checkVisibility);
			player?.destroy();
		};
	});
</script>

<section aria-label={t('audioYoutube')}>
	<div class="frame" bind:this={frame} hidden={failed}></div>
	{#if failed}<p role="alert">{t('audioVideoError')}</p>{/if}
	<footer>
		<a href={'https://www.youtube.com/watch?v=' + id} target="_blank" rel="noreferrer">{t('audioExternal')} ↗</a>
		<button type="button" onclick={close}>{t('audioStopVideo')} ×</button>
	</footer>
</section>

<style>
	section { width: min(480px, 100%); color: white; }
	.frame { aspect-ratio: 16 / 9; min-height: 200px; }
	@media (max-width: 231px) { .frame { display: none; } }
	footer { display: flex; justify-content: space-between; align-items: center; }
	button, a { color: inherit; background: none; border: 0; cursor: pointer; font: inherit; padding: 0.7rem 0; }
	:focus-visible { outline: 2px solid currentColor; }
</style>
