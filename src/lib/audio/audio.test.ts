import { describe, expect, it } from 'vitest';
import { forests, randomForest, validateAudio } from './index';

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
});
