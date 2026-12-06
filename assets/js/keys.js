// Keyboard shortcuts people can change.
//
// Each panel still owns its own keydown listener; what moved here is the
// question "is this the key for me?". A listener asks matchesKey(event,
// 'console') instead of testing for Ctrl+K itself, and the answer comes from
// the table below unless the person has chosen something else.
//
// Loaded before every file that listens for a shortcut.

const KEY_ACTIONS = [
    { id: 'settings', label: 'Open settings', combo: 'Ctrl+S', button: '#settings-btn' },
    { id: 'console', label: 'Open the terminal', combo: 'Ctrl+K', button: '#console-btn' },
    { id: 'bookmarks', label: 'Open bookmarks', combo: 'Ctrl+B', button: '#bookmark-btn' },
    { id: 'search', label: 'Focus the search bar', combo: 'Ctrl+/' },
    { id: 'google', label: 'Open the Google panel', combo: 'G', button: '#google-wrapper #icon-container' },
    { id: 'todo', label: 'Open the todo list', combo: 'T', button: '#todo-btn' },
];

// Personal, like shortcuts: backup.js keeps this out of presets.
const KEY_BINDINGS_KEY = 'key-bindings';

// Chrome keeps these for itself and never hands them to a page, so binding
// one would look saved and then do nothing.
const KEYS_CHROME_KEEPS = new Set([
    'Ctrl+T', 'Ctrl+N', 'Ctrl+W', 'Ctrl+Shift+T', 'Ctrl+Shift+N', 'Ctrl+Shift+W',
    'Ctrl+Tab', 'Ctrl+Shift+Tab', 'Ctrl+Q', 'Ctrl+Shift+Q', 'Alt+F4', 'F11',
    'Ctrl+1', 'Ctrl+2', 'Ctrl+3', 'Ctrl+4', 'Ctrl+5', 'Ctrl+6', 'Ctrl+7', 'Ctrl+8', 'Ctrl+9',
]);

// Keys that already mean something everywhere on the page.
const KEYS_NOT_ALONE = new Set([
    'Enter', 'Escape', 'Tab', 'Space', 'Backspace', 'Delete',
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown',
]);

function readKeyBindings() {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY_BINDINGS_KEY) || '{}');
        return saved && typeof saved === 'object' ? saved : {};
    } catch {
        return {};
    }
}

let keyBindings = readKeyBindings();

function keyComboFor(id) {
    const action = KEY_ACTIONS.find(item => item.id === id);
    return typeof keyBindings[id] === 'string' ? keyBindings[id] : action.combo;
}

// "Ctrl+Shift+K" for an event, or '' for a press of a modifier by itself.
// Cmd counts as Ctrl, so one binding works on a Mac too.
function comboOfEvent(event) {
    if (['Control', 'Shift', 'Alt', 'Meta'].includes(event.key)) return '';

    let key = event.key === ' ' ? 'Space' : event.key;
    if (key.length === 1) key = key.toUpperCase();

    const parts = [];
    if (event.ctrlKey || event.metaKey) parts.push('Ctrl');
    if (event.altKey) parts.push('Alt');
    // Shift is only named beside a letter or a named key. With a symbol it is
    // already in the character: Shift+/ arrives as "?", and that is the combo.
    if (event.shiftKey && (key.length > 1 || /[A-Z0-9]/.test(key))) parts.push('Shift');
    parts.push(key);
    return parts.join('+');
}

function comboNeedsNoModifier(combo) {
    return !/^(Ctrl|Alt)\+/.test(combo);
}

// The one question every shortcut listener asks. A shortcut with no Ctrl or
// Alt in it is ignored while typing, or "g" could never be typed anywhere.
function matchesKey(event, id) {
    const combo = keyComboFor(id);
    if (!combo || comboOfEvent(event) !== combo) return false;

    if (comboNeedsNoModifier(combo)) {
        const target = event.target;
        const typing = target && (target.isContentEditable
            || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
        if (typing) return false;
    }
    return true;
}

// The hint each corner icon shows on hover is read from data-shortcut.
function showKeyHints() {
    KEY_ACTIONS.forEach(action => {
        if (!action.button) return;
        const button = document.querySelector(action.button);
        if (!button) return;

        const combo = keyComboFor(action.id);
        if (combo) button.dataset.shortcut = combo.toUpperCase().split('+').join(' + ');
        else delete button.dataset.shortcut;
    });
}

// ---------------------------
// The list in Settings, General, Keys
// ---------------------------
// Built once the page has parsed: this file runs from the head of the script
// list, and the settings markup it fills in is above it but the buttons it
// labels are found by selector either way.
function setUpKeySettings() {
    showKeyHints();

    const list = document.getElementById('key-list');
    const status = document.getElementById('key-status');
    if (!list) return;

    let capturing = null;

    const say = (message, isError = false) => {
        status.textContent = message;
        status.classList.toggle('error', isError);
    };

    const save = () => {
        if (Object.keys(keyBindings).length) localStorage.setItem(KEY_BINDINGS_KEY, JSON.stringify(keyBindings));
        else localStorage.removeItem(KEY_BINDINGS_KEY);
        showKeyHints();
        render();
    };

    function render() {
        list.replaceChildren(...KEY_ACTIONS.map(action => {
            const row = document.createElement('li');
            row.className = 'key-row';

            const label = document.createElement('span');
            label.textContent = action.label;

            const combo = keyComboFor(action.id);
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'key-combo';
            button.textContent = capturing === action.id ? 'Press keys…' : (combo || 'None');
            button.classList.toggle('capturing', capturing === action.id);
            button.setAttribute('aria-label', `${action.label}: ${combo || 'none'}. Press to change.`);
            button.addEventListener('click', () => {
                capturing = capturing === action.id ? null : action.id;
                say(capturing ? 'Press the keys you want. Esc cancels, Backspace clears it.' : '');
                render();
                list.querySelector('.capturing')?.focus();
            });

            row.append(label, button);
            return row;
        }));
    }

    // Capture phase, and registered before any panel's listener: while a new
    // key is being chosen, the press must not also do what it is bound to.
    document.addEventListener('keydown', event => {
        if (!capturing) return;
        event.preventDefault();
        event.stopImmediatePropagation();

        const combo = comboOfEvent(event);
        if (!combo) return; // a modifier going down; wait for the key

        const id = capturing;
        const action = KEY_ACTIONS.find(item => item.id === id);

        if (combo === 'Escape') {
            capturing = null;
            say('');
            render();
            return;
        }
        if (combo === 'Backspace' || combo === 'Delete') {
            capturing = null;
            keyBindings[id] = '';
            say(`${action.label} has no shortcut now.`);
            save();
            return;
        }
        if (KEYS_CHROME_KEEPS.has(combo)) {
            say(`Chrome keeps ${combo} for itself, so a page never receives it. Try another.`, true);
            return;
        }
        if (KEYS_NOT_ALONE.has(combo)) {
            say(`${combo} is used all over the page. Add Ctrl or Alt, or pick another key.`, true);
            return;
        }
        const clash = KEY_ACTIONS.find(item => item.id !== id && keyComboFor(item.id) === combo);
        if (clash) {
            say(`${combo} already belongs to "${clash.label}". Change that one first.`, true);
            return;
        }

        capturing = null;
        if (combo === action.combo) delete keyBindings[id];
        else keyBindings[id] = combo;
        say(`${action.label} is now ${combo}.`);
        save();
    }, true);

    document.getElementById('key-reset')?.addEventListener('click', () => {
        capturing = null;
        keyBindings = {};
        say('Shortcuts are back to their defaults.');
        save();
    });

    render();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setUpKeySettings);
else setUpKeySettings();
