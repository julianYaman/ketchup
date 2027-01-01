import { describe, expect, it } from 'vitest';
import { forests, randomForest, validateAudio, youtubeId } from './index';

describe('focus audio', () => {
	it('migrates old settings silently and validates favorites, selection and volume', () => {
		expect(validateAudio(undefined)).toEqual({ forest: null, favorites: [], volume: 30 });
		const id = forests[0].id;
		expect(validateAudio({ forest: 'missing', favorites: [id, id, 'bad'], volume: 500 }))
			.toEqual({ forest: null, favorites: [id], volume: 100 });
		expect(validateAudio({ volume: NaN }).volume).toBe(30);
		expect(validateAudio({ volume: -5 }).volume).toBe(0);
	});

	it('shuffles away from the current recording', () => {
		for (const { id } of forests) expect(randomForest(id).id).not.toBe(id);
	});

	it('only loads video IDs from supported YouTube URLs', () => {
		const id = 'a-b_1234567';
		for (const path of ['youtu.be/', 'youtube.com/watch?v=', 'www.youtube.com/live/']) {
			expect(youtubeId('https://' + path + id + '#test')).toBe(id);
		}
		for (const url of ['garbage', 'https://youtu.be/x', 'https://youtube.com.evil.org/watch?v=' + id,
			'http://youtu.be/' + id, 'https://youtube.com/playlist?list=' + id]) {
			expect(youtubeId(url)).toBeNull();
		}
	});
});
