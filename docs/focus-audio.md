# Focus audio

Open the headphones menu beside Keyboard Shortcuts and Settings. Audio is off by default. The completion bell has a separate setting.

## Forest

Selecting Forest starts a random field recording. Choose a place from the list, mark favorites with the heart or shuffle to another location. Pause audio stops the current playback but keeps the selection for the next work session. Turn off clears the selection. Favorites and volume stay saved locally.

The player loops one recording and follows work starts, pauses and completion. You can listen manually while idle or on break. The muted timer PiP stream stays independent.

The ten [field recordings and credits](../static/audio/credits.md) come from radio aporee on the Internet Archive. Each is a one-minute excerpt with a crossfade at the loop point. The browser requests only the selected recording.

## Verification

Run `npm test`, `npm run check` and `npm run build`. The automated tests mock audio playback. On desktop and mobile, check loop transitions, volume, the completion bell, keyboard navigation and behavior while switching tabs with timer PiP open.
