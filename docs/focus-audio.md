# Focus audio for Ketchup

Draft implementation proposal for [issue #16](https://github.com/julianYaman/ketchup/issues/16).

## First release

A music button beside Settings opens a panel with two tabs, **Sounds** and **YouTube**. Opening a tab only changes the view. Starting a new source stops the previous one. The default is **Off**. The completion bell keeps its own setting.

- **Sounds** offers Lo-fi, Forest and Café. Select a sound, preview it for ten seconds or adjust its volume. Close the panel and keep listening while working in another tab.
- **YouTube** accepts a video or livestream link. Choose **Load video**, then press Play in the visible player. Closing the picker leaves the player beside the timer on desktop or below it on mobile. Closing the player stops the video.
- Show a compact now-playing label and a stop button outside the panel. Keep keyboard focus visible, return focus to the opener on Escape and let form controls and the player handle their own keystrokes.

## Built-in tracks

| Sound | Audio brief | Initial loop length |
| --- | --- | --- |
| Lo-fi | Original instrumental beat, warm keys, no vocals, steady dynamics | 3–5 minutes |
| Forest | Leaves, light wind and occasional distant birds, no sharp calls | 90–120 seconds |
| Café | Soft room chatter and cups, no intelligible conversations or background songs | 90–120 seconds |

Produce original loops or obtain recordings licensed for redistribution. Keep credits and rights information with the assets. Match perceived loudness, trim the loop boundaries and listen through several repeats on headphones. Encode stereo MP3s at 128 kbps initially. A four-minute track costs about 3.8 MB for a full download.

Store the files under `static/audio/` with a typed catalog of IDs, translation keys and local URLs in `src/lib/audio/`. Use one reusable HTMLAudioElement with loop enabled and preload set to none. Assign a source only on preview or playback. Let the browser stream the file instead of decoding the whole library into memory. Check for MP3 loop gaps on target devices before deciding whether to use Web Audio for precise looping and gain ramps.

## YouTube in the first release

Use the [YouTube IFrame Player API](https://developers.google.com/youtube/iframe_api_reference). No search service, account or backend is needed for pasted links.

1. Parse HTTPS links with the URL API. Allow exact YouTube hosts and extract an 11-character video ID from watch, youtu.be or live links. Reject arbitrary iframe markup, lookalike domains and playlist-only links. Construct the player from the ID and discard other parameters.
2. Explain that loading a video connects to YouTube. Load the API and create the player only after explicit confirmation. Set the page origin, keep native controls and branding visible, and cue the video without autoplay. Do not persist the URL or load a player on refresh.
3. Aim for 480 × 270 on desktop. Keep the viewport at least 200 × 200 with room for all controls. Offer a link to YouTube if space is insufficient or embedding is disabled.
4. Follow [YouTube developer policies, section III.E](https://developers.google.com/youtube/terms/developer-policies). Keep the player visible and unobstructed. Pause when the document is hidden, the player scrolls out of view or a modal would cover it. Require manual playback on return. Never extract audio, hide the playing iframe or route it through timer PiP.
5. Handle an unavailable video, a blocked embed, network failure or the end of a livestream without interrupting the timer. Show a short explanation and allow a different link or a built-in sound.

## Timer behavior

| Event | Built-in sound | YouTube |
| --- | --- | --- |
| Reload | Restore selection and volume silently | No connection |
| Start or resume work | Play the selected loop from the user gesture | User presses Play in the player |
| Pause work | Fade out and retain position | Pause |
| Finish work or reset | Stop and rewind | Pause |
| Break | Stay silent unless previewing | Stay paused unless manually played |
| Switch away with timer PiP | Continue where supported | Pause when the page is hidden |
| Off | Stop playback and previews | Destroy the player |

## Integration and tests

- Mount a single audio controller in the page shell. Use separate local and YouTube adapters. Invalidate pending loads, previews and fades on source changes. Dispose of both adapters on teardown. A failed play request should offer a retry and leave the timer running.
- Observe phase and status transitions only. Keep the reducer, timer clock, completion bell and muted PiP stream independent. Never restart a track on a countdown tick.
- Migrate settings from version 3 to 4 under the existing key. Save only the built-in selection and its volume. Default to Off and 30%, validate IDs and clamp finite volume to 0–100. Clear the active built-in selection when switching to YouTube. Put user-facing text in the string catalog.
- Unit-test URL parsing, settings migration, switching sources during a pending load, autoplay rejection, preview cancellation, phase transitions and teardown. Mock the iframe API in tests.
- Verify zero audio downloads and zero YouTube requests before opt-in. Test loop seams, the bell, keyboard navigation, hidden tabs, timer PiP and narrow layouts in Chrome, Safari and iOS Safari. Run `npm test`, `npm run check` and `npm run build` before shipping.
