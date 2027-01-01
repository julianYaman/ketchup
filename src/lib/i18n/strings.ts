/**
 * Centralized UI strings for internationalization readiness.
 * All user-facing text should be defined here.
 */
export const strings = {
	// App
	appTitle: 'Ketchup - Pomodoro Focus Timer',

	audioTitle: 'Focus audio',
	audioForest: 'Forest',
	audioLofi: 'Lo-fi',
	audioCafe: 'Café',
	audioOff: 'Turn off',
	audioShuffle: 'Shuffle',
	audioFavorite: 'Favorite forest',
	audioVolume: 'Forest volume',
	audioYoutube: 'YouTube',
	audioLink: 'YouTube video or livestream URL',
	audioLoad: 'Load',
	audioNotice: 'Lo-fi, Café and custom links load YouTube. Keep the player visible to listen.',
	audioHint: 'Forest plays during work sessions. You can also listen now.',
	audioListen: 'Listen now',
	audioPause: 'Pause audio',
	audioInvalid: 'Enter a YouTube video or livestream link.',
	audioFailure: 'Could not play this recording. Try another forest.',
	audioVideoError: 'This video could not load here.',
	audioExternal: 'Open on YouTube',
	audioClose: 'Close audio panel',
	audioStopVideo: 'Close video',
	audioCredits: 'Recording credits',
	audioSource: 'Field recording by',

	// Phases
	phaseWork: 'Work',
	phasePause: 'Break',

	// Timer status
	statusIdle: 'Ready',
	statusRunning: 'Running',
	statusPaused: 'Paused',
	statusFinished: 'Finished',

	// Buttons
	buttonPlay: 'Start',
	buttonPause: 'Pause',
	buttonReset: 'Reset',
	buttonSettings: 'Settings',
	buttonPip: 'Picture-in-Picture',
	buttonPipDisabled: 'Picture-in-Picture not supported in this browser',
	buttonClose: 'Close',
	buttonSave: 'Save',
	buttonFeedback: 'Give Feedback',
	buttonSkip: 'Skip',
	buttonTodo: 'To-Do List',
	buttonAddTodo: 'Add Task',
	buttonPin: 'Pin for work',
	buttonUnpin: 'Unpin',
	buttonDelete: 'Delete',
	buttonMarkComplete: 'Mark as done',
	buttonMarkIncomplete: 'Mark as undone',
	buttonViewOnGithub: 'View on GitHub',
	buttonBuyMeACoffee: 'Support the developer',

	// Settings
	settingsTitle: 'Settings',
	settingsWorkDuration: 'Work Duration (minutes)',
	settingsPauseDuration: 'Break Duration (minutes)',
	settingsAutoStartPause: 'Auto-start break after work',
	settingsEnableSounds: 'Play completion bell',
	settingsFontStyle: 'Font Style',
	settingsWorkColor: 'Work Background Color',
	settingsPauseColor: 'Break Background Color',
	settingsReset: 'Reset to Defaults',
	settingsDurationHint: 'Must be between 1 and 120 minutes',

	// Accessibility
	ariaTimerDisplay: 'Timer display',
	ariaTimerRemaining: 'Time remaining',
	ariaPlayPauseToggle: 'Toggle play/pause',
	ariaSettingsOpen: 'Open settings',
	ariaSettingsClose: 'Close settings',
	ariaColorPicker: 'Choose color',

	// Keyboard shortcuts
	keyboardShortcuts: 'Keyboard Shortcuts',
	keySpace: 'Space',
	keySpaceDesc: 'Start/Pause',
	keyS: 'S',
	keySDesc: 'Open Settings',
	keyP: 'P',
	keyPDesc: 'Toggle PiP',
	keyT: 'T',
	keyTDesc: 'Open To-Do List',
	keyEscape: 'Escape',
	keyEscapeDesc: 'Close modal',

	// Messages
	pipNotSupported: 'Picture-in-Picture is not supported in your browser.',
	pipActive: 'Picture-in-Picture active',

	// Todo
	todoTitle: 'To-Do List',
	todoPlaceholder: 'Add a new task...',
	todoEmpty: 'No tasks yet. Add one above!',
	todoPinned: 'Pinned',
	todoPinnedTask: 'Task',
	todoAddPlaceholder: 'What do you want to focus on?',
} as const;

export type StringKey = keyof typeof strings;

/**
 * Get a localized string by key
 */
export function t(key: StringKey): string {
	return strings[key];
}
