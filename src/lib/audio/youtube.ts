/// <reference types="youtube" />

export const presets = { lofi: 'lTRiuFIWV54', cafe: 'h2zkV-l_TbY' };

export function youtubeId(input: string): string | null {
	try {
		const url = new URL(input);
		if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
		let id: string | null = null;
		if (url.hostname === 'youtu.be') id = url.pathname.slice(1);
		if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)) {
			if (url.pathname === '/watch') id = url.searchParams.get('v');
			if (url.pathname.startsWith('/live/')) id = url.pathname.slice(6);
		}
		return id && /^[\w-]{11}$/.test(id) ? id : null;
	} catch {
		return null;
	}
}

let loading: Promise<void> | undefined;

export function loadYouTube(): Promise<void> {
	if (typeof YT !== 'undefined' && YT.Player) return Promise.resolve();
	if (!loading) {
		loading = new Promise<void>((resolve, reject) => {
			const script = document.createElement('script');
			const api = window as Window & { onYouTubeIframeAPIReady?: () => void };
			const fail = () => {
				script.remove();
				delete api.onYouTubeIframeAPIReady;
				loading = undefined;
				reject(new Error('YouTube API unavailable'));
			};
			const timeout = setTimeout(fail, 15000);
			api.onYouTubeIframeAPIReady = () => {
				clearTimeout(timeout);
				delete api.onYouTubeIframeAPIReady;
				resolve();
			};
			script.onerror = () => {
				clearTimeout(timeout);
				fail();
			};
			script.src = 'https://www.youtube.com/iframe_api';
			document.head.append(script);
		});
	}
	return loading;
}
