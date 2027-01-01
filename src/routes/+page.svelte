<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { TimerEngine, formatTime, type TimerState, type TimerConfig } from '#lib/timer/index.js';
	import { settings, timerConfig, todoStore, pinnedTodo as pinnedTodoStore, getSettings, type Todo } from '#lib/stores/index.js';
	import { getFontStack } from '#lib/fonts.js';
	import { 
		isPipSupported, 
		createPipRenderer, 
		startPipAnimation,
		renderToCanvas,
		stopPipAnimation, 
		togglePip, 
		setupPipListeners,
		destroyPipRenderer,
		type PipRenderer,
		type PipRenderState 
	} from '#lib/pip/index.js';
	import { t } from '#lib/i18n/index.js';
	import {
		FocusAudio,
		TimerDisplay,
		PlayPauseButton,
		PipButton,
		SettingsButton,
		SettingsModal,
		KeyboardShortcutsButton,
		KeyboardShortcutsModal,
		SkipButton,
		TodoButton,
		TodoModal,
		PinnedTask
	} from '#lib/components/index.js';

	let timerEngine: TimerEngine | null = $state(null);
	let timerState: TimerState | null = $state(null);
	let currentConfig: TimerConfig | null = $state(null);
	let bellAudio: HTMLAudioElement | null = $state(null);

	let pipRenderer: PipRenderer | null = $state(null);
	let pipSupported = $state(false);
	let pipActive = $state(false);

	let focusAudio: FocusAudio | undefined = $state();
	let audioOpen = $state(false);
	let video = $state<string | null>(null);
	let audioButton: HTMLButtonElement;
	function closeAudio() {
		audioOpen = false;
		audioButton.focus({ preventScroll: true });
	}

	let settingsOpen = $state(false);
	let shortcutsOpen = $state(false);
	let todoOpen = $state(false);
	let mounted = $state(false);

	let currentPinnedTodo = $derived($pinnedTodoStore);

	const backgroundColor = $derived.by(() => {
		if (!timerState) return $settings.colors.work;
		return timerState.phase === 'work' ? $settings.colors.work : $settings.colors.pause;
	});
	const textColor = $derived($settings.colors.text);

	const pageTitle = $derived.by(() => {
		if (!timerState) return t('appTitle');
		if (timerState.status === 'running' || timerState.status === 'paused') {
			const time = formatTime(timerState.remainingMs);
			const phase = timerState.phase === 'work' ? t('phaseWork') : t('phasePause');
			return `${time} - ${phase}`;
		}
		return t('appTitle');
	});

	onMount(() => {
		settings.init();
		todoStore.init();
		bellAudio = new Audio('/bell.mp3');
		bellAudio.preload = 'auto';

		const config = $timerConfig;
		currentConfig = config;
		timerEngine = new TimerEngine(config);
		let previousState: TimerState | null = null;
		
		const unsubscribe = timerEngine.subscribe((state) => {
			if (previousState?.status !== state.status || previousState.phase !== state.phase) {
				focusAudio?.followTimer(state.phase === 'work' && state.status === 'running');
			}
			if (shouldPlayPhaseBell(previousState, state)) {
				playBell();
			}

			timerState = state;
			previousState = state;
		});

		pipSupported = isPipSupported();
		if (pipSupported) {
			pipRenderer = createPipRenderer();
			if (pipRenderer) {
				const cleanupListeners = setupPipListeners(
					pipRenderer,
					() => { pipActive = true; },
					() => { pipActive = false; }
				);

				startPipAnimation(pipRenderer, getPipRenderState);

				(pipRenderer as any)._cleanupListeners = cleanupListeners;
			}
		}

		mounted = true;

		return () => {
			unsubscribe();
		};
	});

	$effect(() => {
		if (timerEngine && mounted) {
			const newConfig = $timerConfig;
			if (JSON.stringify(newConfig) !== JSON.stringify(currentConfig)) {
				currentConfig = newConfig;
				timerEngine.updateConfig(newConfig);
			}
		}
	});

	onDestroy(() => {
		if (timerEngine) {
			timerEngine.destroy();
		}
		if (pipRenderer) {
			if ((pipRenderer as any)._cleanupListeners) {
				(pipRenderer as any)._cleanupListeners();
			}
			stopPipAnimation(pipRenderer);
			destroyPipRenderer(pipRenderer);
		}
	});

	function getPipRenderState(): PipRenderState {
		return {
			timeText: timerEngine ? formatTime(timerEngine.getRemainingMs()) : '25:00',
			backgroundColor: backgroundColor,
			textColor: textColor,
			fontFamily: getFontStack($settings.font),
			pinnedTaskText: currentPinnedTodo?.text
		};
	}

	function shouldPlayPhaseBell(previousState: TimerState | null, nextState: TimerState): boolean {
		return previousState?.status === 'running' && nextState.status === 'finished';
	}

	function playBell() {
		if (!getSettings().enableSounds || !bellAudio) return;

		bellAudio.currentTime = 0;
		bellAudio.play().catch(() => {
			// Ignore blocked playback; the next user gesture will usually unlock audio.
		});
	}

	function handlePlayPause() {
		timerEngine?.toggle();
	}

	function handlePipToggle() {
		if (pipRenderer) {
			if (!pipActive) renderToCanvas(pipRenderer, getPipRenderState());
			void togglePip(pipRenderer);
		}
	}

	function handleSettingsOpen() {
		settingsOpen = true;
	}

	function handleSettingsClose() {
		settingsOpen = false;
	}

	function handleShortcutsOpen() {
		shortcutsOpen = true;
	}

	function handleShortcutsClose() {
		shortcutsOpen = false;
	}

	function handleTodoOpen() {
		todoOpen = true;
	}

	function handleTodoClose() {
		todoOpen = false;
	}

	function handleSkipBreak() {
		if (timerEngine && timerState?.phase === 'pause') {
			timerEngine.switchToPhase('work');
		}
	}

	function dismissAudio(e: PointerEvent) {
		if (audioOpen && e.target instanceof Element && !e.target.closest('#focus-audio, #audio-toggle')) {
			audioOpen = false;
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (audioOpen && e.key === 'Escape') {
			closeAudio();
			return;
		}
		if (e.target instanceof Element && (e.target.closest('#focus-audio') ||
			(e.key === ' ' && e.target.closest('#audio-toggle, #focus-video')))) return;
		if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
			e.preventDefault();
			if (shortcutsOpen) {
				handleShortcutsClose();
			} else {
				handleShortcutsOpen();
			}
			return;
		}

		if ((settingsOpen || shortcutsOpen || todoOpen) && e.key !== 'Escape') return;
		if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

		switch (e.key) {
			case ' ':
				e.preventDefault();
				handlePlayPause();
				break;
			case 's':
			case 'S':
				e.preventDefault();
				if (settingsOpen) {
					handleSettingsClose();
				} else {
					handleSettingsOpen();
				}
				break;
			case 'p':
			case 'P':
				e.preventDefault();
				if (pipSupported) {
					handlePipToggle();
				}
				break;
			case 't':
			case 'T':
				e.preventDefault();
				if (todoOpen) {
					handleTodoClose();
				} else {
					handleTodoOpen();
				}
				break;
			case 'Escape':
				if (settingsOpen) {
					e.preventDefault();
					handleSettingsClose();
				} else if (shortcutsOpen) {
					e.preventDefault();
					handleShortcutsClose();
				} else if (todoOpen) {
					e.preventDefault();
					handleTodoClose();
				}
				break;
		}
	}
</script>

<svelte:head>
	<title>{pageTitle}</title>
	<meta name="description" content="A simple Pomodoro timer. Pop out the timer into a Picture-in-Picture window to have your timer always visible while you work." />
	<meta name="viewport" content="width=device-width, initial-scale=1.0" />

	<script defer src="https://cloud.umami.is/script.js" data-website-id="6e2a3b0d-6caa-4ed6-acc2-2075d903214c"></script>
</svelte:head>

<svelte:window onkeydown={handleKeydown} onpointerdown={dismissAudio} />

<main 
	class="app" 
	style="background-color: {backgroundColor}"
>
	{#if timerState}
		<div class="timer-container">
			<TimerDisplay state={timerState} {textColor} />
			{#if currentPinnedTodo}
				<PinnedTask todo={currentPinnedTodo} {textColor} />
			{/if}

			<div class="controls">
				<PlayPauseButton status={timerState.status} onclick={handlePlayPause} />
				{#if timerState.phase === 'pause'}
					<SkipButton onclick={handleSkipBreak} />
				{/if}
				<PipButton 
					supported={pipSupported} 
					active={pipActive} 
					onclick={handlePipToggle} 
				/>
			</div>
			<FocusAudio bind:this={focusAudio} bind:video open={audioOpen} close={closeAudio}
				covered={settingsOpen || shortcutsOpen || todoOpen} />
		</div>
	{:else}
		<div class="loading">Loading...</div>
	{/if}

	<div class="top-buttons">
		<button type="button" bind:this={audioButton} id="audio-toggle"
			class={{ active: !!video || !!$settings.audio.forest }}
			aria-expanded={audioOpen} aria-label={t('audioTitle')} title={t('audioTitle')}
			onclick={() => audioOpen = !audioOpen}>
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
				<path d="M3 15v-3a9 9 0 0 1 18 0v3" />
				<rect x="3" y="12" width="5" height="9" rx="2" />
				<rect x="16" y="12" width="5" height="9" rx="2" />
			</svg>
		</button>
		<KeyboardShortcutsButton onclick={handleShortcutsOpen} />
		<SettingsButton onclick={handleSettingsOpen} />
	</div>

	<div class="bottom-right-button">
		<TodoButton onclick={handleTodoOpen} />
	</div>

	<SettingsModal open={settingsOpen} onclose={handleSettingsClose} />
	<KeyboardShortcutsModal open={shortcutsOpen} onclose={handleShortcutsClose} />
	<TodoModal open={todoOpen} onclose={handleTodoClose} />
</main>

<style>
	:global(*) {
		box-sizing: border-box;
		margin: 0;
		padding: 0;
	}

	:global(:root) {
		--font-primary: 'DM Sans', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
	}

	:global(html, body) {
		height: 100%;
		font-family: var(--font-primary);
		-webkit-font-smoothing: antialiased;
		-moz-osx-font-smoothing: grayscale;
	}

	:global(button, input, textarea, select) {
		font: inherit;
	}

	.app {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 100vh;
		min-height: 100dvh;
		padding: 1rem;
		transition: background-color 0.5s ease;
	}

	.timer-container {
		display: grid;
		justify-items: center;
		width: min(100%, 90rem);
		margin: 0 auto;
		gap: 2rem;
	}

	.controls {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		gap: 1rem;
	}

	#audio-toggle {
		display: grid;
		place-items: center;
		width: 72px;
		height: 72px;
		border: none;
		border-radius: 18px;
		color: white;
		background: transparent;
		opacity: 0.5;
		cursor: pointer;
	}
	#audio-toggle svg { width: 36px; }
	#audio-toggle:hover, #audio-toggle.active, #audio-toggle[aria-expanded="true"] {
		opacity: 1;
		background: #ffffff20;
	}
	#audio-toggle:focus-visible { opacity: 1; outline: 3px solid white; }
	.app:has(:global(#focus-video)) { padding-block: 6rem; }
	.app:has(:global(#focus-video)) .timer-container { gap: 1rem; }
	.top-buttons {
		position: fixed;
		top: 1rem;
		right: 1rem;
		display: flex;
		align-items: center;
		gap: 0.25rem;
	}

	.bottom-right-button {
		position: fixed;
		bottom: 1rem;
		right: 1rem;
	}

	.loading {
		color: white;
		font-size: 1.5rem;
	}
</style>
