export const forests = [
	{ id: 'aporee_45894_52123', place: 'Nordmarka, Norway', author: 'saveriodecian' },
	{ id: 'aporee_47589_54069', place: 'Pačkėnai, Lithuania', author: 'alas23/sala' },
	{ id: 'aporee_67264_77819', place: 'Atwea, Ghana', author: 'Samuel Kudjodzi' },
	{ id: 'aporee_67870_78562', place: 'Ontario, Canada', author: 'Christine Charette / NAISA' },
	{ id: 'aporee_71780_83834', place: 'Miyawaka, Japan', author: 'thomasmartinnutt' },
	{ id: 'aporee_49864_56870', place: 'Kostanjevica, Slovenia', author: 'Bojan Marusic' },
	{ id: 'aporee_51715_59066', place: 'Miren, Slovenia', author: 'Bojan Marusic' },
	{ id: 'aporee_53907_61628', place: 'Lake Lanutoʻo, Samoa', author: 'matthias.feuersenger' },
	{ id: 'aporee_69982_81513', place: 'Puy-l’Évêque, France', author: 'theo.albaric' },
	{ id: 'aporee_56410_64527', place: 'São Sebastião da Grama, Brazil', author: 'pedrolotti' },
];

export function randomForest(current?: string) {
	const choices = forests.filter(forest => forest.id !== current);
	return choices[Math.floor(Math.random() * choices.length)];
}

export function validateAudio(value: unknown) {
	const input = value as { forest?: unknown; favorites?: unknown; volume?: unknown } | null;
	const favorites = input?.favorites;
	return {
		forest: forests.find(f => f.id === input?.forest)?.id ?? null,
		favorites: forests.filter(f => Array.isArray(favorites) && favorites.includes(f.id)).map(f => f.id),
		volume: typeof input?.volume === 'number' && Number.isFinite(input.volume)
			? Math.min(100, Math.max(0, input.volume)) : 30
	};
}
