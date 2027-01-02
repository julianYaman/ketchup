import type { TimerEngine } from '#lib/timer/index.js';

/**
 * Only explicit media actions control the timer. Closing PiP can itself
 * pause the video, so its playback events aren't reliable user commands.
 */
export function bindPipControls(video: HTMLVideoElement, engine: TimerEngine): (() => void) | null {
	const session = navigator.mediaSession;
	if (!session?.setActionHandler) return null;

	let active = true;
	const actions = ['play', 'pause'] as const;
	const installed: MediaSessionAction[] = [];
	const release = () => {
		active = false;
		for (const action of installed) session.setActionHandler(action, null);
	};

	const previous = session.playbackState;
	try {
		for (const action of actions) {
			session.setActionHandler(action, () => {
				if (!active) return;
				if (action === 'play') engine.start();
				else engine.pause();
			});
			installed.push(action);
		}
	} catch {
		// Some browsers expose Media Session but reject individual actions.
		release();
		return null;
	}

	let pendingPause: ReturnType<typeof setTimeout> | undefined;
	let running: boolean | undefined;
	const unsubscribe = engine.subscribe(({ status }) => {
		const playing = status === 'running';
		if (running === playing) return;
		running = playing;
		session.playbackState = playing ? 'playing' : 'paused';
		clearTimeout(pendingPause);

		// Native PiP buttons can reflect the actual video playback state.
		// Allow the next 250ms canvas paint to reach the video before freezing it.
		if (video.paused) void video.play().catch(() => {});
		if (!playing) pendingPause = setTimeout(() => video.pause(), 350);
	});

	return () => {
		clearTimeout(pendingPause);
		unsubscribe();
		release();
		session.playbackState = previous;
		if (video.paused) void video.play().catch(() => {});
	};
}
