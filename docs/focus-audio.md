# Focus music and ambient sound

Draft proposal for [issue #16](https://github.com/julianYaman/ketchup/issues/16).

## First release

Give people a quiet soundtrack for work sessions. Start with one original instrumental loop, café ambience and white noise. Keep **Off** as the default. Serve the tracks from Ketchup and load only the selected track on demand. This keeps the timer usable without an account, a third-party player or a connection to a streaming service.

Add a music button beside the existing settings controls. It opens a small panel with a single-choice track list, a preview button and a volume slider. Show the selected track and playback state separately so someone can tell whether a selection is waiting for the next work session. Keep the completion bell under its own setting.

| User action or timer event | Expected sound |
| --- | --- |
| Open or reload Ketchup | Restore the selection and volume silently. |
| Select a track while idle or on break | Save it for the next work session. Preview plays a ten-second sample and stops on close. |
| Start work by button or Space | End any preview and play the selected track on a loop. |
| Change tracks during work | Fade to the new track. Only the most recent selection may continue playing. |
| Pause and resume work | Fade out, retain the position and resume there. |
| Finish work | Fade out and rewind. Ring the bell once if enabled. Keep the break quiet, including auto-started breaks. |
| Skip a break or reset the timer | Stay silent until the user starts work again. |
| Select Off | Stop playback and previews immediately. Leave the timer and bell unchanged. |

## Implementation order

1. **Validate the audio experience.** Try one local loop on desktop and mobile before adding the full set. Check the loop seam, perceived loudness, file size, background playback and whether the bell remains audible. Record provenance and redistribution rights for each asset.
2. **Build playback in isolation.** Create one browser-only audio controller on mount and dispose of it on teardown. Start playback from a user gesture. Use a short gain ramp for fades. Cancel pending previews, loads and fades when the requested track changes. On load failure or blocked playback, show a retry action and keep the timer running.
3. **Connect the timer and settings.** Observe phase and status transitions in the page shell. Ignore ordinary countdown updates. Keep audio out of the reducer and the muted PiP stream. Migrate settings from version 3 to 4 under the existing storage key. Validate track IDs, clamp finite volume levels to 0–100 and default to Off at 30%. Preserve existing preferences and never persist playback state.
4. **Add accessible controls.** Use native radio controls and a labeled range input. Support keyboard navigation, Escape and focus return. Keep Space and arrow keys local to the panel while adjusting controls. Put labels and error messages in the string catalog.

## Custom music

Issue #16 also requests user-selected YouTube videos and livestreams. Evaluate this separately with a visible, opt-in official player. Before committing to an integration, check current provider rules, background playback, mobile behavior and competition with timer PiP. Test a disabled embed and an ended stream. Load no provider resources before the user opts in.

An alternative for personal music is a local file picker. Play the chosen file on the device, release the object URL on replacement or teardown and explain that the user must select it again after reloading. This gives people a way to use their own music without sending it to a service.

## Verification before release

- Cover the table above with fake media and clocks, including rapid track switches, a late play promise and a failed load.
- Test version 3 migration, invalid preferences and reset to defaults. Run `npm test`, `npm run check` and `npm run build`.
- On desktop Chrome, Safari and iOS Safari, run a work session with PiP open and the page backgrounded. Check countdown accuracy, pause and resume, the completion bell and a silent break.
- Verify that Off downloads no tracks and that a keyboard user can operate the panel without accidentally starting the timer.
