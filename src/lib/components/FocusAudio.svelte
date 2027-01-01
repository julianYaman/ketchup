<script lang="ts">
	import { onDestroy, tick, untrack } from 'svelte';
	import { forests, randomForest, presets, youtubeId } from '#lib/audio/index.js';
	import { settings, type Settings } from '#lib/stores/index.js';
	import { t } from '#lib/i18n/index.js';
	import YouTubePlayer from './YouTubePlayer.svelte';

	let { open, covered, close, video = $bindable(null) }: {
		open: boolean;
		covered: boolean;
		close: () => void;
		video: string | null;
	} = $props();

	let panel: HTMLElement | undefined = $state();
	let embed: YouTubePlayer | undefined = $state();
	let url = $state('');
	let invalid = $state(false);
	let error = $state(false);
	let playing = $state(false);
	let audio: HTMLAudioElement | undefined;
	let fade: ReturnType<typeof setTimeout> | undefined;
	let generation = 0;
	const prefs = $derived($settings.audio);
	const forest = $derived(forests.find(f => f.id === prefs.forest));
	const favorite = $derived(forest && prefs.favorites.includes(forest.id));

	function save(changes: Partial<Settings['audio']>) {
		settings.updateSetting('audio', { ...prefs, ...changes });
	}

	function stop(fadeOut = false) {
		clearTimeout(fade);
		generation++;
		playing = false;
		if (!audio) return;
		const current = audio;
		const initial = current.volume;
		const start = performance.now();
		function lower() {
			const level = 1 - (performance.now() - start) / 400;
			if (level <= 0) current.pause();
			else {
				current.volume = initial * level;
				fade = setTimeout(lower, 25);
			}
		}
		if (fadeOut && !current.paused) lower();
		else current.pause();
	}

	function play(id: string) {
		stop();
		const attempt = generation;
		error = false;
		audio ??= new Audio();
		const src = '/audio/' + id + '.mp3';
		if (audio.getAttribute('src') !== src) audio.src = src;
		audio.loop = true;
		audio.volume = prefs.volume / 100;
		playing = true;
		audio.play().catch(() => {
			if (generation === attempt) {
				playing = false;
				error = true;
			}
		});
	}

	// Run directly from the timer subscription so a start gesture reaches play().
	export function followTimer(workRunning: boolean) {
		if (workRunning && forest) play(forest.id);
		if (!workRunning) {
			stop(true);
			embed?.pause();
		}
	}

	function chooseForest(id: string) {
		video = null;
		save({ forest: id });
		play(id);
	}

	function turnOff() {
		stop();
		video = null;
		error = false;
		save({ forest: null });
	}

	function showVideo(id: string | null) {
		invalid = !id;
		if (!id) return;
		turnOff();
		video = id;
		close();
		void tick().then(() => document.getElementById('focus-video')?.scrollIntoView?.({ block: 'nearest' }));
	}

	$effect(() => {
		if (!forest) untrack(() => stop());
		if (audio && playing) audio.volume = prefs.volume / 100;
	});

	$effect(() => {
		if (open) panel?.focus();
	});

	onDestroy(() => {
		stop();
		audio?.removeAttribute('src');
		audio?.load();
	});
</script>

{#if open}
	<section bind:this={panel} tabindex="-1" id="focus-audio" aria-label={t('audioTitle')}>
		<header>
			<strong>{t('audioTitle')}</strong>
			<button type="button" aria-label={t('audioClose')} onclick={close}>×</button>
		</header>
		<div class="row">
			<button type="button" aria-pressed={!!forest} onclick={() => chooseForest(forest?.id ?? randomForest().id)}>{t('audioForest')}</button>
			<button type="button" aria-pressed={video === presets.lofi} onclick={() => showVideo(presets.lofi)}>{t('audioLofi')}</button>
			<button type="button" aria-pressed={video === presets.cafe} onclick={() => showVideo(presets.cafe)}>{t('audioCafe')}</button>
		</div>
		{#if forest}
			<div class="row">
				<select aria-label={t('audioForest')} value={forest.id} onchange={e => chooseForest(e.currentTarget.value)}>
					{#each forests as item}
						<option value={item.id}>{prefs.favorites.includes(item.id) ? '♥ ' : ''}{item.place}</option>
					{/each}
				</select>
				<button type="button" aria-label={t('audioFavorite')} aria-pressed={favorite}
					onclick={() => save({ favorites: favorite ? prefs.favorites.filter(id => id !== forest?.id) : [...prefs.favorites, forest!.id] })}>♥</button>
			</div>
			<small>{t('audioSource')} <a href={'https://archive.org/details/' + forest.id} target="_blank" rel="noreferrer">{forest.author}</a></small>
			<label>{t('audioVolume')} · {prefs.volume}%
				<input type="range" min="0" max="100" value={prefs.volume} oninput={e => save({ volume: e.currentTarget.valueAsNumber })} />
			</label>
			<div class="row">
				<button type="button" onclick={() => playing ? stop() : play(forest!.id)}>{playing ? t('audioPause') : t('audioListen')}</button>
				<button type="button" onclick={() => chooseForest(randomForest(forest?.id).id)}>{t('audioShuffle')}</button>
			</div>
			<small>{t('audioHint')} <a href="/audio/credits.md" target="_blank" rel="noreferrer">{t('audioCredits')}</a></small>
			{#if error}<small role="alert">{t('audioFailure')}</small>{/if}
		{/if}
		<form class="row" onsubmit={e => { e.preventDefault(); showVideo(youtubeId(url)); }}>
			<input aria-label={t('audioLink')} placeholder={t('audioLink')} bind:value={url} oninput={() => invalid = false} />
			<button type="submit">{t('audioLoad')}</button>
		</form>
		{#if invalid}<small role="alert">{t('audioInvalid')}</small>{/if}
		<small>{t('audioNotice')}</small>
		{#if forest || video}<button type="button" onclick={turnOff}>{t('audioOff')}</button>{/if}
	</section>
{/if}

{#if video}
	<div id="focus-video">
		{#key video}
			<YouTubePlayer bind:this={embed} id={video} covered={covered || open} close={turnOff} />
		{/key}
	</div>
{/if}

<style>
	#focus-video { width: min(480px, 100%); margin: auto; }
	section {
		position: fixed;
		top: min(6rem, 18vh);
		right: 1rem;
		z-index: 5;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0.85rem;
		width: min(23rem, calc(100vw - 2rem));
		max-height: calc(82dvh - 1rem);
		overflow: auto;
		background: #fffaf4;
		color: #312e2a;
		padding: 1.25rem;
		border-radius: 1.5rem;
		box-shadow: 0 16px 48px #29120f33;
		outline: none;
	}
	header, .row { display: flex; align-items: center; gap: 0.5rem; }
	header { justify-content: space-between; font-size: 1.2rem; }
	button, input, select {
		border: none;
		background: #eee8e0;
		color: inherit;
		font: inherit;
		border-radius: 0.8rem;
		min-height: 2.6rem;
		padding: 0.5rem 0.75rem;
		min-width: 0;
	}
	input, select, button { flex: auto; }
	select { width: 100%; }
	select + button { flex: none; }
	button, select { cursor: pointer; }
	header button { flex: none; font-size: 1.3rem; padding: 0 0.8rem; }
	button:hover { background: #e2dacf; }
	button[aria-pressed="true"] { background: #234f40; color: white; }
	input[type="range"] { display: block; width: 100%; padding: 0; accent-color: #234f40; min-height: 1.6rem; }
	label, small { font-size: 0.88rem; line-height: 1.4; }
	small { color: #625a51; }
	a { color: inherit; }
	:focus-visible { outline: 3px solid #337766; outline-offset: 2px; }
</style>
