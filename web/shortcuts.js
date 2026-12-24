// Shortcut data for the control deck: which keys each host uses for the same idea.
const C = 'ControlLeft';
const S = 'ShiftLeft';
const A = 'AltLeft';
const M = 'MetaLeft';
const MODS = [C, M, A, S];

const tile = (label, ...keys) => ({ label, mods: keys.slice(0, -1), code: keys[keys.length - 1] });
const workspaces = (...mods) => [1, 2, 3, 4].map((n) => tile('Desk ' + n, ...mods, 'Digit' + n));

const TILES = {
  omarchy: [
    tile('Launcher', M, 'Space'),
    tile('Terminal', M, 'Enter'),
    tile('Full screen', M, 'KeyF'),
    tile('Close window', M, 'KeyW'),
    ...workspaces(M),
    tile('Focus left', M, 'ArrowLeft'),
    tile('Focus right', M, 'ArrowRight'),
    tile('Menu', M, A, 'Space'),
    tile('All hotkeys', M, 'KeyK'),
    tile('Copy', M, 'KeyC'),
    tile('Paste', M, 'KeyV'),
    tile('Undo', C, 'KeyZ'),
    tile('Stop (^C)', C, 'KeyC'),
  ],
  linux: [
    tile('Overview', M),
    tile('Next window', A, 'Tab'),
    tile('Close window', A, 'F4'),
    tile('New tab', C, 'KeyT'),
    tile('Copy', C, 'KeyC'),
    tile('Paste', C, 'KeyV'),
    tile('Undo', C, 'KeyZ'),
    tile('Find', C, 'KeyF'),
  ],
  windows: [
    tile('Start', M),
    tile('Next window', A, 'Tab'),
    tile('Desktop', M, 'KeyD'),
    tile('Close window', A, 'F4'),
    tile('Files', M, 'KeyE'),
    tile('Task Manager', C, S, 'Escape'),
    tile('Snap left', M, 'ArrowLeft'),
    tile('Snap right', M, 'ArrowRight'),
    tile('Copy', C, 'KeyC'),
    tile('Paste', C, 'KeyV'),
    tile('Undo', C, 'KeyZ'),
    tile('Find', C, 'KeyF'),
  ],
  macos: [
    tile('Spotlight', M, 'Space'),
    tile('Next app', M, 'Tab'),
    tile('Mission Control', C, 'ArrowUp'),
    tile('Close window', M, 'KeyW'),
    tile('Space left', C, 'ArrowLeft'),
    tile('Space right', C, 'ArrowRight'),
    tile('New tab', M, 'KeyT'),
    tile('Quit app', M, 'KeyQ'),
    tile('Copy', M, 'KeyC'),
    tile('Paste', M, 'KeyV'),
    tile('Undo', M, 'KeyZ'),
    tile('Find', M, 'KeyF'),
  ],
};

// Swiping left brings in what is on the right, as on a laptop trackpad.
const SWIPES = {
  omarchy: {
    left: tile('Next workspace', M, 'Tab'),
    right: tile('Previous workspace', M, S, 'Tab'),
    up: tile('Launcher', M, 'Space'),
    down: tile('Escape', 'Escape'),
  },
  linux: {
    left: tile('Next workspace', C, A, 'ArrowRight'),
    right: tile('Previous workspace', C, A, 'ArrowLeft'),
    up: tile('Overview', M),
    down: tile('Escape', 'Escape'),
  },
  windows: {
    left: tile('Next desktop', C, M, 'ArrowRight'),
    right: tile('Previous desktop', C, M, 'ArrowLeft'),
    up: tile('Task View', M, 'Tab'),
    down: tile('Show desktop', M, 'KeyD'),
  },
  macos: {
    left: tile('Next Space', C, 'ArrowRight'),
    right: tile('Previous Space', C, 'ArrowLeft'),
    up: tile('Mission Control', C, 'ArrowUp'),
    down: tile('App windows', C, 'ArrowDown'),
  },
};

export function profileFor(host) {
  if (host?.platform === 'windows') return 'windows';
  if (host?.platform === 'linux') return host.omarchy ? 'omarchy' : 'linux';
  return 'macos';
}

export const defaultShortcuts = (profile) => TILES[profile].map((s) => ({ ...s, mods: [...s.mods] }));
export const swipeShortcut = (profile, direction) => SWIPES[profile][direction];

export function modifierLabels(profile) {
  if (profile === 'macos') return [[C, '⌃'], [A, '⌥'], [M, '⌘'], [S, '⇧']];
  return [[C, 'Ctrl'], [M, profile === 'windows' ? 'Win' : 'Super'], [A, 'Alt'], [S, 'Shift']];
}

const KEY_NAMES = {
  Escape: 'Esc', Enter: 'Enter', Space: 'Space', Tab: 'Tab', Backspace: 'Backspace', Delete: 'Del',
  Insert: 'Insert', Home: 'Home', End: 'End', PageUp: 'Page Up', PageDown: 'Page Down',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', PrintScreen: 'Print Screen',
  Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'",
  Backquote: '`', Backslash: '\\', Comma: ',', Period: '.', Slash: '/',
};

export const KEY_CHOICES = [
  ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((c) => ['Key' + c, c]),
  ...'1234567890'.split('').map((c) => ['Digit' + c, c]),
  ...Object.entries(KEY_NAMES),
  ...Array.from({ length: 12 }, (_, i) => ['F' + (i + 1), 'F' + (i + 1)]),
];
const LABEL_BY_CODE = new Map(KEY_CHOICES);

export function describeShortcut({ mods, code }, profile) {
  const names = new Map(modifierLabels(profile));
  const parts = [...mods, code].map((c) => names.get(c) || LABEL_BY_CODE.get(c) || c);
  return parts.join(profile === 'macos' ? ' ' : ' + ');
}

export function sanitizeShortcuts(raw) {
  if (!Array.isArray(raw)) return null;
  return raw
    .filter((s) =>
      s && typeof s.label === 'string' && s.label.trim() && Array.isArray(s.mods) &&
      s.mods.every((m) => MODS.includes(m)) && (LABEL_BY_CODE.has(s.code) || MODS.includes(s.code)))
    .slice(0, 48)
    .map((s) => ({ label: s.label.trim().slice(0, 24), mods: [...new Set(s.mods)], code: s.code }));
}
