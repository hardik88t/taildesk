import { feel, setFeel } from './feel.js';
import { t } from './i18n.js';
import {
  KEY_CHOICES,
  defaultShortcuts,
  describeShortcut,
  modifierLabels,
  profileFor,
  sanitizeShortcuts,
  swipeShortcut,
} from './shortcuts.js';

const REPEAT_DELAY_MS = 380;
const REPEAT_EVERY_MS = 55;
const TABS = ['shortcuts', 'keys', 'type', 'feel'];

function el(tag, props, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  if (tag === 'button') node.type = 'button';
  node.append(...children);
  return node;
}

export function installControlDeck({ button, deck, input, getHost, onLayout, showToast }) {
  let tab = 'shortcuts';
  let editing = false;
  let draft = '';
  let modButtons = [];
  let stopRepeat = () => {};
  const storageKey = () => 'tailremote.shortcuts.' + profileFor(getHost());

  function readShortcuts() {
    try {
      const saved = sanitizeShortcuts(JSON.parse(localStorage.getItem(storageKey())));
      if (saved) return saved;
    } catch {}
    return defaultShortcuts(profileFor(getHost()));
  }
  function writeShortcuts(list) {
    try {
      if (list) localStorage.setItem(storageKey(), JSON.stringify(list));
      else localStorage.removeItem(storageKey());
    } catch {}
  }

  // Deck buttons must not take focus: losing stage focus releases every held key.
  const keepFocus = (node) => {
    node.addEventListener('pointerdown', (e) => e.preventDefault());
    node.addEventListener('mousedown', (e) => e.preventDefault());
    return node;
  };
  const tapButton = (label, onclick, className = '') =>
    keepFocus(el('button', { textContent: label, onclick, className }));

  const run = ({ mods, code }) => input.keyCombo(mods, code);

  function keyButton(code, label, ariaLabel = label) {
    const b = el('button', { textContent: label, ariaLabel });
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      stopRepeat();
      const mods = input.activeModifiers();
      input.keyTap(code);
      let timer = setTimeout(function again() {
        input.keyCombo(mods, code);
        timer = setTimeout(again, REPEAT_EVERY_MS);
      }, REPEAT_DELAY_MS);
      stopRepeat = () => clearTimeout(timer);
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(type, () => stopRepeat());
    // Assistive tech activates with a click and no pointer.
    b.onclick = (e) => { if (e.detail === 0) input.keyTap(code); };
    return b;
  }

  function modifierRow() {
    const row = el('div', { className: 'deckRow deckMods' });
    modButtons = modifierLabels(profileFor(getHost())).map(([code, label]) => {
      const b = tapButton(label, () => input.tapModifier(code));
      row.append(b);
      return [code, b];
    });
    refreshModifiers();
    return row;
  }
  function refreshModifiers() {
    for (const [code, b] of modButtons) {
      b.setAttribute('aria-pressed', String(input.hasModifier(code)));
      b.classList.toggle('locked', input.isModifierLocked(code));
    }
  }

  function shortcutsPage() {
    const profile = profileFor(getHost());
    const list = readShortcuts();
    const grid = el('div', { className: 'deckGrid' });
    list.forEach((shortcut, index) => {
      const b = tapButton('', () => {
        if (!editing) return run(shortcut);
        writeShortcuts(list.filter((_, i) => i !== index));
        render();
      });
      b.append(
        el('span', { className: 'deckTileName', textContent: shortcut.label }),
        el('span', { className: 'deckTileKeys', textContent: editing ? t('deck.remove') : describeShortcut(shortcut, profile) }),
      );
      grid.append(b);
    });
    if (!editing) {
      return [modifierRow(), grid, el('div', { className: 'deckRow' }, tapButton(t('deck.edit'), () => { editing = true; render(); }, 'deckQuiet'))];
    }

    const picked = new Set();
    const name = el('input', { type: 'text', id: 'deckNewName', maxLength: 24, placeholder: t('deck.name'), ariaLabel: t('deck.name') });
    const key = el('select', { id: 'deckNewKey', ariaLabel: t('deck.key') }, ...KEY_CHOICES.map(([value, textContent]) => el('option', { value, textContent })));
    const mods = modifierLabels(profile).map(([code, label]) => {
      const b = tapButton(label, () => {
        if (!picked.delete(code)) picked.add(code);
        b.setAttribute('aria-pressed', String(picked.has(code)));
      });
      b.setAttribute('aria-pressed', 'false');
      return b;
    });
    const add = tapButton(t('deck.add'), () => {
      const shortcut = { label: name.value.trim(), mods: [...picked], code: key.value };
      if (!shortcut.label) shortcut.label = describeShortcut(shortcut, profile);
      writeShortcuts([shortcut, ...list]);
      editing = false;
      render();
    }, 'deckPrimary');
    return [
      el('div', { className: 'deckRow deckNew' }, name, key),
      el('div', { className: 'deckRow deckMods' }, ...mods, add),
      grid,
      el('div', { className: 'deckRow' },
        tapButton(t('deck.reset'), () => { writeShortcuts(null); render(); }, 'deckQuiet'),
        tapButton(t('deck.done'), () => { editing = false; render(); }, 'deckQuiet')),
    ];
  }

  function keysPage() {
    // These sit in a sideways scroller, so they fire on a tap, not on touch down.
    const fn = el('div', { className: 'deckScroll' }, ...Array.from({ length: 12 }, (_, i) => tapButton('F' + (i + 1), () => input.keyTap('F' + (i + 1)))));
    const pad = el('div', { className: 'deckKeys' },
      keyButton('Escape', 'Esc'), keyButton('Home', 'Home'), keyButton('PageUp', 'PgUp', 'Page Up'), keyButton('Backspace', '⌫', 'Backspace'), keyButton('ArrowUp', '↑', 'Up'), keyButton('Delete', 'Del'),
      keyButton('Tab', 'Tab'), keyButton('End', 'End'), keyButton('PageDown', 'PgDn', 'Page Down'), keyButton('ArrowLeft', '←', 'Left'), keyButton('ArrowDown', '↓', 'Down'), keyButton('ArrowRight', '→', 'Right'),
    );
    const last = el('div', { className: 'deckRow' },
      keyButton('AudioVolumeDown', t('deck.volDown')), keyButton('AudioVolumeUp', t('deck.volUp')), keyButton('MediaPlayPause', t('deck.play')),
      keyButton('Space', 'Space'), keyButton('Enter', 'Enter'));
    return [modifierRow(), pad, last, fn];
  }

  function typePage() {
    const box = el('textarea', { id: 'deckText', rows: 3, value: draft, placeholder: t('deck.typeHint'), ariaLabel: t('deck.type'), enterKeyHint: 'send' });
    box.setAttribute('autocapitalize', 'sentences');
    box.setAttribute('autocorrect', 'on');
    box.spellcheck = true;
    const send = (enter) => {
      if (!box.value && !enter) return;
      input.typeText(box.value, enter);
      box.value = draft = '';
    };
    box.addEventListener('input', () => { draft = box.value; });
    box.addEventListener('beforeinput', (e) => {
      if (e.isComposing || (e.inputType !== 'insertLineBreak' && e.inputType !== 'insertParagraph')) return;
      e.preventDefault();
      send(true);
    });
    return [box, el('div', { className: 'deckRow' },
      tapButton(t('deck.typeOnly'), () => send(false)),
      tapButton(t('deck.typeEnter'), () => send(true), 'deckPrimary'))];
  }

  function feelPage() {
    const speed = el('input', { type: 'range', id: 'deckSpeed', min: '0.5', max: '2', step: '0.1', value: String(feel.speed) });
    const shown = el('output', { textContent: feel.speed.toFixed(1) + '×' });
    speed.oninput = () => {
      setFeel({ speed: Number(speed.value) });
      shown.textContent = feel.speed.toFixed(1) + '×';
    };
    const toggle = (name, title, note) => {
      const box = el('input', { type: 'checkbox', id: 'deck-' + name, checked: feel[name] });
      box.onchange = () => setFeel({ [name]: box.checked });
      return el('label', { className: 'deckToggle', htmlFor: box.id },
        el('span', {}, el('strong', { textContent: title }), el('small', { textContent: note })), box);
    };
    return [
      el('label', { className: 'deckSpeed', htmlFor: 'deckSpeed' }, el('strong', { textContent: t('deck.speed') }), speed, shown),
      toggle('fineAim', t('deck.fineAim'), t('deck.fineAimNote')),
      toggle('magnifier', t('deck.magnifier'), t('deck.magnifierNote')),
      toggle('swipes', t('deck.swipes'), t('deck.swipesNote')),
    ];
  }

  const pages = { shortcuts: shortcutsPage, keys: keysPage, type: typePage, feel: feelPage };

  function render() {
    stopRepeat();
    modButtons = [];
    const tabs = el('div', { className: 'deckTabs' }, ...TABS.map((name) => {
      const b = tapButton(t('deck.' + name), () => { tab = name; editing = false; render(); });
      b.setAttribute('aria-pressed', String(name === tab));
      return b;
    }));
    const close = tapButton('⌄', () => setOpen(false), 'deckClose');
    close.setAttribute('aria-label', t('deck.close'));
    tabs.append(close);
    deck.replaceChildren(tabs, el('div', { className: 'deckBody' }, ...pages[tab]()));
    onLayout();
  }

  function setOpen(open) {
    if (deck.hidden === !open) return;
    stopRepeat();
    if (open) {
      deck.hidden = false;
      render();
    } else {
      if (deck.contains(document.activeElement)) document.activeElement.blur();
      deck.hidden = true;
      editing = false;
      input.clearLatched(true);
      onLayout();
    }
  }

  button.onclick = (e) => {
    e.stopPropagation();
    setOpen(true);
  };
  window.addEventListener('blur', () => stopRepeat());
  input.onThreeFingerSwipe = (direction) => {
    if (!feel.swipes) return;
    const shortcut = swipeShortcut(profileFor(getHost()), direction);
    run(shortcut);
    showToast?.(shortcut.label, 900);
  };

  return {
    isOpen: () => !deck.hidden,
    close: () => setOpen(false),
    refreshModifiers,
    isTyping: () => !deck.hidden && deck.contains(document.activeElement),
  };
}
