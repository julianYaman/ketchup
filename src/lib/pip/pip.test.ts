import { TimerEngine, formatTime } from '#lib/timer/index.js';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
	getPipSupport,
	isPipSupported,
	isPipActive,
	createPipRenderer,
	requestPip,
	togglePip,
	setupPipListeners,
	destroyPipRenderer,
	startPipAnimation,
	stopPipAnimation,
	type PipRenderer
} from './pip';

type WebkitVideo = HTMLVideoElement & {
	webkitSetPresentationMode?: (mode: string) => void;
	webkitSupportsPresentationMode?: (mode: string) => boolean;
	webkitPresentationMode?: string;
};

function mockCanvas() {
	const track = {
		requestFrame: vi.fn(),
		stop: vi.fn()
	};
	const stream = {
		getVideoTracks: () => [track],
		getTracks: () => [track]
	};
	const ctx = {
		scale: vi.fn(),
		fillRect: vi.fn(),
		fillText: vi.fn(),
		fillStyle: '',
		font: '',
		textAlign: 'center' as CanvasTextAlign,
		textBaseline: 'middle' as CanvasTextBaseline
	};
	vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
		ctx as unknown as CanvasRenderingContext2D
	);
	HTMLCanvasElement.prototype.captureStream = vi.fn(() => stream as unknown as MediaStream);
	return { track, stream, ctx };
}

describe('getPipSupport / isPipSupported', () => {
	afterEach(() => {
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
		delete (HTMLVideoElement.prototype as WebkitVideo).webkitSetPresentationMode;
		delete (HTMLVideoElement.prototype as WebkitVideo).webkitSupportsPresentationMode;
	});

	it('is false when neither standard nor WebKit PiP exists', () => {
		Object.defineProperty(document, 'pictureInPictureEnabled', {
			configurable: true,
			value: false
		});
		expect(getPipSupport()).toEqual({ standard: false, webkit: false });
		expect(isPipSupported()).toBe(false);
	});

	it('detects the standard Picture-in-Picture API', () => {
		mockCanvas();
		Object.defineProperty(document, 'pictureInPictureEnabled', {
			configurable: true,
			value: true
		});
		HTMLVideoElement.prototype.requestPictureInPicture = vi.fn() as typeof HTMLVideoElement.prototype.requestPictureInPicture;

		expect(getPipSupport().standard).toBe(true);
		expect(isPipSupported()).toBe(true);
	});

	it('detects WebKit presentation mode used by Safari and iOS', () => {
		mockCanvas();
		Object.defineProperty(document, 'pictureInPictureEnabled', {
			configurable: true,
			value: false
		});
		(HTMLVideoElement.prototype as WebkitVideo).webkitSetPresentationMode = vi.fn();

		expect(getPipSupport()).toEqual({ standard: false, webkit: true });
		expect(isPipSupported()).toBe(true);
	});

	it('is false when canvas.captureStream is missing even if WebKit PiP exists', () => {
		const original = HTMLCanvasElement.prototype.captureStream;
		Object.defineProperty(HTMLCanvasElement.prototype, 'captureStream', {
			configurable: true,
			writable: true,
			value: undefined
		});
		(HTMLVideoElement.prototype as WebkitVideo).webkitSetPresentationMode = vi.fn();

		expect(isPipSupported()).toBe(false);

		Object.defineProperty(HTMLCanvasElement.prototype, 'captureStream', {
			configurable: true,
			writable: true,
			value: original
		});
	});
});

describe('createPipRenderer', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('paints the canvas, captures a stream, and attaches a hidden video', () => {
		const { stream, track, ctx } = mockCanvas();
		const renderer = createPipRenderer();

		expect(renderer).not.toBeNull();
		expect(renderer?.stream).toBe(stream);
		expect(renderer?.canvas.width).toBe(1200);
		expect(renderer?.canvas.height).toBe(600);
		expect(ctx.scale).toHaveBeenCalledWith(3, 3);
		expect(track.requestFrame).toHaveBeenCalled();
		expect(renderer?.video.isConnected).toBe(true);
		expect(renderer?.video.muted).toBe(true);
		expect(renderer?.video.playsInline).toBe(true);
		expect(renderer?.video.getAttribute('webkit-playsinline')).toBe('');
		expect(renderer?.video.style.opacity).toBe('0.01');

		renderer?.video.remove();
	});
});

describe('requestPip / togglePip', () => {
	let renderer: PipRenderer;

	beforeEach(() => {
		mockCanvas();
		const created = createPipRenderer();
		if (!created) throw new Error('expected renderer');
		renderer = created;
		renderer.video.play = vi.fn().mockResolvedValue(undefined);
	});

	afterEach(() => {
		renderer?.video.remove();
		vi.restoreAllMocks();
		delete (HTMLVideoElement.prototype as WebkitVideo).webkitSetPresentationMode;
		delete (HTMLVideoElement.prototype as WebkitVideo).webkitSupportsPresentationMode;
	});

	it('calls webkitSetPresentationMode synchronously without awaiting play', async () => {
		Object.defineProperty(document, 'pictureInPictureEnabled', {
			configurable: true,
			value: false
		});
		const webkitSet = vi.fn(function (this: WebkitVideo, mode: string) {
			this.webkitPresentationMode = mode;
		});
		(HTMLVideoElement.prototype as WebkitVideo).webkitSetPresentationMode = webkitSet;
		(HTMLVideoElement.prototype as WebkitVideo).webkitSupportsPresentationMode = () => true;

		// If requestPip awaited play(), this promise would hang the test.
		renderer.video.play = vi.fn().mockReturnValue(new Promise(() => {}));
		Object.defineProperty(renderer.video, 'paused', { configurable: true, value: true });

		const result = await requestPip(renderer);

		expect(renderer.video.play).toHaveBeenCalled();
		expect(webkitSet).toHaveBeenCalledWith('picture-in-picture');
		expect(result).toBe(true);
		expect(renderer.isActive).toBe(true);
	});

	it('uses requestPictureInPicture when only the standard API exists', async () => {
		Object.defineProperty(document, 'pictureInPictureEnabled', {
			configurable: true,
			value: true
		});
		const request = vi.fn().mockResolvedValue(undefined);
		renderer.video.requestPictureInPicture = request;

		const result = await requestPip(renderer);

		expect(request).toHaveBeenCalled();
		expect(result).toBe(true);
		expect(renderer.isActive).toBe(true);
	});

	it('exits WebKit PiP on toggle when already active', async () => {
		const webkitSet = vi.fn(function (this: WebkitVideo, mode: string) {
			this.webkitPresentationMode = mode;
		});
		(HTMLVideoElement.prototype as WebkitVideo).webkitSetPresentationMode = webkitSet;
		asWebkit(renderer.video).webkitPresentationMode = 'picture-in-picture';
		renderer.isActive = true;

		const result = await togglePip(renderer);

		expect(webkitSet).toHaveBeenCalledWith('inline');
		expect(result).toBe(false);
		expect(renderer.isActive).toBe(false);
	});
});

describe('setupPipListeners', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('tracks WebKit presentation mode changes', () => {
		mockCanvas();
		const renderer = createPipRenderer();
		if (!renderer) throw new Error('expected renderer');

		const onEnter = vi.fn();
		const onLeave = vi.fn();
		const cleanup = setupPipListeners(renderer, onEnter, onLeave);

		asWebkit(renderer.video).webkitPresentationMode = 'picture-in-picture';
		renderer.video.dispatchEvent(new Event('webkitpresentationmodechanged'));
		expect(onEnter).toHaveBeenCalledTimes(1);
		expect(renderer.isActive).toBe(true);

		asWebkit(renderer.video).webkitPresentationMode = 'inline';
		renderer.video.dispatchEvent(new Event('webkitpresentationmodechanged'));
		expect(onLeave).toHaveBeenCalledTimes(1);
		expect(renderer.isActive).toBe(false);

		cleanup();
		renderer.video.remove();
	});
});

describe('startPipAnimation', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.stubGlobal('requestAnimationFrame', () => 1);
		vi.stubGlobal('cancelAnimationFrame', vi.fn());
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it.each(['standard', 'webkit'])('syncs %s PiP actions with the engine until exit', (api) => {
		const { ctx } = mockCanvas();
		const renderer = createPipRenderer()!;
		const { video } = renderer;
		let paused = false;
		Object.defineProperty(video, 'paused', { get: () => paused });
		video.play = vi.fn(async () => { paused = false; });
		video.pause = vi.fn(() => {
			paused = true;
			video.dispatchEvent(new Event('pause'));
		});
		const handlers = new Map<string, () => void>();
		const session = {
			playbackState: 'none',
			setActionHandler(action: string, handler: (() => void) | null) {
				if (handler) handlers.set(action, handler);
				else handlers.delete(action);
			}
		};
		vi.stubGlobal('navigator', { mediaSession: session });
		const engine = new TimerEngine({
			workDurationMs: 60_000, pauseDurationMs: 120_000, autoStartPause: false
		});
		const cleanup = setupPipListeners(renderer, undefined, undefined, engine);
		const present = (enter: boolean) => {
			if (api === 'webkit') {
				asWebkit(video).webkitPresentationMode = enter ? 'picture-in-picture' : 'inline';
				video.dispatchEvent(new Event('webkitpresentationmodechanged'));
			} else {
				video.dispatchEvent(new Event(enter ? 'enterpictureinpicture' : 'leavepictureinpicture'));
			}
		};
		startPipAnimation(renderer, () => ({
			timeText: formatTime(engine.getRemainingMs()), backgroundColor: '#000',
			textColor: '#fff', fontFamily: 'sans-serif', pinnedTaskText: 'Read'
		}));
		engine.start();
		expect(handlers.size).toBe(0);
		present(true);
		expect(session.playbackState).toBe('playing');
		vi.advanceTimersByTime(1500);
		const pause = handlers.get('pause')!;
		pause();
		vi.advanceTimersByTime(5000);
		expect(video.paused).toBe(true);
		expect(engine.getRemainingMs()).toBe(58_500);
		expect(ctx.fillText).toHaveBeenCalledWith('00:59', 200, 75);
		expect(ctx.fillText).toHaveBeenLastCalledWith('✓ Task: Read', 200, 140);
		handlers.get('play')!();
		expect(video.paused).toBe(false);
		vi.advanceTimersByTime(500);
		expect(engine.getRemainingMs()).toBe(58_000);
		engine.pause();
		expect(session.playbackState).toBe('paused');
		engine.start();
		vi.advanceTimersByTime(500);
		expect(video.paused).toBe(false);
		video.pause();
		expect(video.paused).toBe(false);
		present(false);
		pause();
		expect(engine.getState().status).toBe('running');
		expect(handlers.size).toBe(0);
		expect(session.playbackState).toBe('none');
		engine.pause();
		present(true);
		expect(session.playbackState).toBe('paused');
		cleanup();
		expect(handlers.size).toBe(0);
		expect(engine.getState().status).toBe('paused');
		engine.destroy();
		destroyPipRenderer(renderer);
	});

	it('keeps display-only playback when pause actions are rejected', () => {
		mockCanvas();
		const renderer = createPipRenderer()!;
		renderer.video.play = vi.fn().mockResolvedValue(undefined);
		const setActionHandler = vi.fn((action: string) => {
			if (action === 'pause') throw new Error('Unsupported action');
		});
		vi.stubGlobal('navigator', { mediaSession: { setActionHandler } });
		const engine = new TimerEngine({
			workDurationMs: 60_000, pauseDurationMs: 120_000, autoStartPause: false
		});
		const cleanup = setupPipListeners(renderer, undefined, undefined, engine);
		renderer.video.dispatchEvent(new Event('enterpictureinpicture'));
		expect(setActionHandler).toHaveBeenCalledWith('play', null);
		renderer.video.dispatchEvent(new Event('pause'));
		expect(renderer.video.play).toHaveBeenCalled();
		expect(engine.getState().status).toBe('idle');
		cleanup();
		engine.destroy();
		destroyPipRenderer(renderer);
	});

	it('shows live time without animation frames and stops painting outside PiP', () => {
		const { ctx } = mockCanvas();
		const renderer = createPipRenderer();
		if (!renderer) throw new Error('expected renderer');
		renderer.video.play = vi.fn().mockResolvedValue(undefined);
		const engine = new TimerEngine({
			workDurationMs: 60_000,
			pauseDurationMs: 120_000,
			autoStartPause: true
		});
		engine.start();
		startPipAnimation(renderer, () => ({
			timeText: formatTime(engine.getRemainingMs()),
			backgroundColor: '#000',
			textColor: '#fff',
			fontFamily: 'sans-serif'
		}));
		vi.advanceTimersByTime(1000);
		expect(ctx.fillText).toHaveBeenCalledTimes(1);

		renderer.isActive = true;
		vi.advanceTimersByTime(1250);
		expect(ctx.fillText).toHaveBeenLastCalledWith('00:58', 200, 100);
		engine.pause();
		vi.advanceTimersByTime(5000);
		expect(ctx.fillText).toHaveBeenLastCalledWith('00:58', 200, 100);
		engine.start();
		vi.advanceTimersByTime(57_750);
		expect(ctx.fillText).toHaveBeenLastCalledWith('02:00', 200, 100);

		stopPipAnimation(renderer);
		ctx.fillText.mockClear();
		vi.advanceTimersByTime(1000);
		expect(ctx.fillText).not.toHaveBeenCalled();
		engine.destroy();
		destroyPipRenderer(renderer);
	});
});

describe('isPipActive', () => {
	it('is true when webkitPresentationMode is picture-in-picture', () => {
		mockCanvas();
		const renderer = createPipRenderer();
		if (!renderer) throw new Error('expected renderer');
		asWebkit(renderer.video).webkitPresentationMode = 'picture-in-picture';
		expect(isPipActive(renderer)).toBe(true);
		renderer.video.remove();
		vi.restoreAllMocks();
	});
});

function asWebkit(video: HTMLVideoElement): WebkitVideo {
	return video as WebkitVideo;
}
