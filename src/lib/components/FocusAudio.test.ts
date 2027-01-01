import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { mount, tick, unmount } from 'svelte';
import { settings, getSettings } from '#lib/stores/index.js';
import FocusAudio from './FocusAudio.svelte';

let component: FocusAudio;
const play = vi.fn().mockResolvedValue(undefined);
const pause = vi.fn();

beforeEach(async () => {
	settings.reset();
	vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play);
	vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(pause);
	vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
	component = mount(FocusAudio, {
		target: document.body,
		props: { open: true, close: vi.fn() }
	});
	await tick();
});

afterEach(async () => {
	await unmount(component);
	vi.restoreAllMocks();
	vi.clearAllMocks();
});

async function click(label: string) {
	const button = [...document.querySelectorAll('button')].find(b => b.textContent === label);
	expect(button).toBeDefined();
	button!.click();
	await tick();
}

it('only starts on selection, shuffles and follows timer transitions until disabled', async () => {
	component.followTimer(true);
	expect(play).not.toHaveBeenCalled();
	await click('Forest');
	const first = getSettings().audio.forest;
	expect(first).toBeTruthy();
	expect(play).toHaveBeenCalledOnce();
	await click('Shuffle');
	expect(getSettings().audio.forest).not.toBe(first);
	component.followTimer(false);
	expect(pause).toHaveBeenCalled();
	component.followTimer(true);
	expect(play).toHaveBeenCalledTimes(3);
	await click('Turn off');
	component.followTimer(true);
	expect(play).toHaveBeenCalledTimes(3);
});

it('recovers from a rejected play request and remembers favorites', async () => {
	play.mockRejectedValueOnce(new Error('blocked'));
	await click('Forest');
	await tick();
	expect(document.querySelector('[role="alert"]')).toBeTruthy();
	await click('Listen now');
	expect(document.querySelector('[role="alert"]')).toBeNull();
	await click('♥');
	expect(getSettings().audio.favorites).toEqual([getSettings().audio.forest]);
	await click('Turn off');
	settings.init();
	expect(getSettings().audio.forest).toBeNull();
	expect(getSettings().audio.favorites).toHaveLength(1);
});
