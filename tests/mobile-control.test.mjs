import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeFeel } from '../web/feel.js';
import { fineAimGain, swipeDirection } from '../web/input-touch.js';
import {
  defaultShortcuts,
  describeShortcut,
  profileFor,
  sanitizeShortcuts,
  swipeShortcut,
} from '../web/shortcuts.js';

test('fineAimGain slows slow fingers and leaves normal movement alone', () => {
  assert.equal(fineAimGain(0), 0.35);
  assert.equal(fineAimGain(0.14), 1);
  assert.equal(fineAimGain(3), 1);
  assert.ok(fineAimGain(0.05) < fineAimGain(0.1));
});

test('swipeDirection needs a clear, long enough direction', () => {
  assert.equal(swipeDirection(-80, 10), 'left');
  assert.equal(swipeDirection(80, -10), 'right');
  assert.equal(swipeDirection(5, -90), 'up');
  assert.equal(swipeDirection(5, 90), 'down');
  assert.equal(swipeDirection(30, 0), null);
  assert.equal(swipeDirection(80, 75), null);
});

test('profileFor picks the shortcuts that the host understands', () => {
  assert.equal(profileFor({ platform: 'linux', omarchy: { theme: 'x' } }), 'omarchy');
  assert.equal(profileFor({ platform: 'linux' }), 'linux');
  assert.equal(profileFor({ platform: 'windows' }), 'windows');
  assert.equal(profileFor({ platform: 'macos' }), 'macos');
});

test('every built-in shortcut and swipe survives its own validation', () => {
  for (const profile of ['omarchy', 'linux', 'windows', 'macos']) {
    const list = defaultShortcuts(profile);
    assert.deepEqual(sanitizeShortcuts(list), list);
    for (const direction of ['left', 'right', 'up', 'down']) {
      assert.equal(sanitizeShortcuts([swipeShortcut(profile, direction)]).length, 1);
    }
  }
});

test('describeShortcut uses the names printed on the host keyboard', () => {
  const s = { mods: ['MetaLeft', 'ShiftLeft'], code: 'Tab' };
  assert.equal(describeShortcut(s, 'omarchy'), 'Super + Shift + Tab');
  assert.equal(describeShortcut(s, 'windows'), 'Win + Shift + Tab');
  assert.equal(describeShortcut(s, 'macos'), '⌘ ⇧ Tab');
});

test('stored settings and shortcuts from a broken save are repaired', () => {
  assert.equal(sanitizeShortcuts('nope'), null);
  assert.deepEqual(sanitizeShortcuts([{ label: 'x', mods: ['Bogus'], code: 'KeyA' }, { label: '', mods: [], code: 'KeyA' }, null]), []);
  assert.deepEqual(sanitizeFeel({ speed: 99, fineAim: 'yes', swipes: false }), { speed: 2, fineAim: true, magnifier: true, swipes: false });
});
