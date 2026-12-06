
// What a fresh profile starts with. Written to storage the first time rather
// than only drawn, so that removing them sticks: once the key exists it is an
// empty array, not a missing one, and this never runs again.
const DEFAULT_SHORTCUTS = [
    'https://youtube.com',
    'https://facebook.com',
    'https://chatgpt.com',
];

// ---------------------------
// What is stored, and where
// ---------------------------
// `shortcuts` (sync) stays what it always was: the urls, in order. Everything
// a person can add to one sits beside it rather than inside it, so the console,
// a backup made by an older version and another computer still on one all keep
// reading a plain list of urls.
//
//   shortcutMeta  (sync)   { url: { title, icon, group } } — each part optional.
//                          `icon` is the address of an image, nothing bigger.
//   shortcutIcons (local)  { url: data-uri } — icons picked from a file. A
//                          picture does not fit in sync (8KB an item), so an
//                          uploaded icon stays on the machine it was chosen on.
const SHORTCUT_META_KEY = 'shortcutMeta';
const SHORTCUT_ICONS_KEY = 'shortcutIcons';

const SHORTCUT_TITLE_MAX = 30;
const SHORTCUT_GROUP_MAX = 24;
// An uploaded icon is redrawn at this size before it is kept: big enough for
// the largest tile on a dense screen, small enough that fifty of them are
// nothing.
const SHORTCUT_ICON_PX = 128;

const shortcutsPageWrapper = document.querySelector('#shortcuts-wrapper');
const shortcutsSettingsList = document.querySelector('#shortcut-settings-wrapper .shortcuts-wrapper');
const shortcutEditStatus = document.getElementById('shortcut-status');

// The url whose editor is open in the settings list, if any. Kept out here so
// a re-render in the middle of editing (an upload does one) puts it back.
let editingShortcut = null;

let shortcutStatusTimer;

function showShortcutStatus(message, isError = false) {
    if (!shortcutEditStatus) return;
    shortcutEditStatus.textContent = message;
    shortcutEditStatus.classList.toggle('error', isError);

    clearTimeout(shortcutStatusTimer);
    shortcutStatusTimer = setTimeout(() => {
        shortcutEditStatus.textContent = '';
        shortcutEditStatus.classList.remove('error');
    }, 6000);
}

async function readShortcutState() {
    const synced = await chrome.storage.sync.get(['shortcuts', SHORTCUT_META_KEY]);
    let shortcuts = synced.shortcuts;
    if (!shortcuts) {
        shortcuts = DEFAULT_SHORTCUTS.slice();
        await chrome.storage.sync.set({ shortcuts });
    }

    const meta = synced[SHORTCUT_META_KEY] || {};
    const local = await chrome.storage.local.get(SHORTCUT_ICONS_KEY);
    const icons = local[SHORTCUT_ICONS_KEY] || {};

    return { shortcuts, meta, icons };
}

// Writes one shortcut's extras, dropping whatever was left empty so the item
// in sync only ever carries what somebody actually set.
async function writeShortcutMeta(url, changes) {
    const synced = await chrome.storage.sync.get(SHORTCUT_META_KEY);
    const meta = synced[SHORTCUT_META_KEY] || {};

    const entry = { ...(meta[url] || {}), ...changes };
    Object.keys(entry).forEach(key => { if (!entry[key]) delete entry[key]; });

    if (Object.keys(entry).length) meta[url] = entry;
    else delete meta[url];

    await chrome.storage.sync.set({ [SHORTCUT_META_KEY]: meta });
}

async function writeShortcutIcon(url, dataUri) {
    const local = await chrome.storage.local.get(SHORTCUT_ICONS_KEY);
    const icons = local[SHORTCUT_ICONS_KEY] || {};

    if (dataUri) icons[url] = dataUri;
    else delete icons[url];

    await chrome.storage.local.set({ [SHORTCUT_ICONS_KEY]: icons });
}

// What a shortcut is called when nobody has named it: the site, without the
// "www." nobody says out loud.
function shortcutTitle(url, meta) {
    const custom = meta[url] && meta[url].title;
    return custom || hostOf(url).replace(/^www\./, '');
}

// An icon chosen from a file wins, then one given by address, then the site's
// own. A custom image that fails to load falls back to the site's own rather
// than leaving a broken picture on the page.
function applyShortcutIcon(img, url, meta, icons) {
    const custom = icons[url] || (meta[url] && meta[url].icon);
    if (!custom) {
        applyLinkIcon(img, url, shortcutTitle(url, meta));
        return;
    }

    img.src = custom;
    img.addEventListener('error', () => applyLinkIcon(img, url, shortcutTitle(url, meta)), { once: true });
}

// ---------------------------
// The page
// ---------------------------
function buildShortcutTile(url, meta, icons) {
    const link = document.createElement('a');
    link.href = url;
    link.className = 'shortcut';

    const tile = document.createElement('span');
    tile.className = 'item glass-card';

    const icon = document.createElement('img');
    icon.className = 'favicon';
    icon.alt = '';
    icon.draggable = false;
    applyShortcutIcon(icon, url, meta, icons);
    tile.append(icon);

    // Always in the markup, shown or not by a class on the wrapper: it is the
    // link's name for a screen reader either way.
    const title = document.createElement('span');
    title.className = 'shortcut-title';
    title.textContent = shortcutTitle(url, meta);

    link.title = title.textContent;
    link.append(tile, title);
    return link;
}

// Groups in the order they first appear in the list, each holding its
// shortcuts in list order. Shortcuts with no group form their own unnamed one
// in the same way, so nothing jumps to the front or the back for lacking a name.
function groupShortcuts(shortcuts, meta) {
    const groups = [];
    const byName = new Map();

    shortcuts.forEach(url => {
        const name = (meta[url] && meta[url].group) || '';
        if (!byName.has(name)) {
            const group = { name, urls: [] };
            byName.set(name, group);
            groups.push(group);
        }
        byName.get(name).urls.push(url);
    });

    return groups;
}

function renderShortcutPage(shortcuts, meta, icons) {
    const fragment = document.createDocumentFragment();
    const groups = groupShortcuts(shortcuts, meta);
    const grouped = groups.some(group => group.name);

    if (!grouped) {
        // Nobody has grouped anything: the flat row or column it always was.
        shortcuts.forEach(url => fragment.append(buildShortcutTile(url, meta, icons)));
    } else {
        groups.forEach(group => {
            const block = document.createElement('div');
            block.className = 'shortcut-group';

            // The unnamed group gets an empty line where a name would be, so
            // that in a row its tiles sit level with the named groups beside
            // it. shortcuts.css drops that line again in a column.
            const name = document.createElement('span');
            name.className = 'shortcut-group-name';
            name.textContent = group.name || String.fromCharCode(160);
            name.classList.toggle('is-blank', !group.name);
            block.append(name);

            const items = document.createElement('div');
            items.className = 'shortcut-group-items';
            group.urls.forEach(url => items.append(buildShortcutTile(url, meta, icons)));
            block.append(items);

            fragment.append(block);
        });
    }

    const edit = document.createElement('div');
    edit.className = 'item glass-card add-more';
    edit.title = 'Edit shortcuts';
    const editIcon = document.createElement('img');
    editIcon.src = 'assets/icon/edit.svg';
    editIcon.alt = 'Edit shortcuts';
    edit.append(editIcon);
    edit.addEventListener('click', openShortcutSettings);
    fragment.append(edit);

    shortcutsPageWrapper.classList.toggle('grouped', grouped);
    shortcutsPageWrapper.replaceChildren(fragment);
}

// ---------------------------
// The list in settings
// ---------------------------
function shortcutField(labelText, input) {
    const label = document.createElement('label');
    label.className = 'shortcut-field';
    const text = document.createElement('span');
    text.textContent = labelText;
    label.append(text, input);
    return label;
}

function shortcutTextInput(value, placeholder, max) {
    const input = document.createElement('input');
    input.type = 'text';
    input.value = value || '';
    input.placeholder = placeholder;
    input.maxLength = max;
    input.spellcheck = false;
    input.autocomplete = 'off';
    return input;
}

function shortcutSmallButton(label, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'settings-button setup-action';
    button.textContent = label;
    button.addEventListener('click', onClick);
    return button;
}

// Redraws whatever was picked into a square PNG. Reading it through a canvas
// is also what turns an SVG, a huge photo or an .ico into one small, known
// thing to store.
function readIconFile(file) {
    return new Promise((resolve, reject) => {
        if (!file.type.startsWith('image/')) {
            reject(new Error('That file is not an image.'));
            return;
        }

        const address = URL.createObjectURL(file);
        const image = new Image();

        image.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = SHORTCUT_ICON_PX;

            // Fitted inside the square, not stretched to it or cropped by it.
            const scale = Math.min(SHORTCUT_ICON_PX / image.width, SHORTCUT_ICON_PX / image.height);
            const width = image.width * scale;
            const height = image.height * scale;
            canvas.getContext('2d').drawImage(
                image, (SHORTCUT_ICON_PX - width) / 2, (SHORTCUT_ICON_PX - height) / 2, width, height);

            URL.revokeObjectURL(address);
            resolve(canvas.toDataURL('image/png'));
        };
        image.onerror = () => {
            URL.revokeObjectURL(address);
            reject(new Error('That image could not be read.'));
        };
        image.src = address;
    });
}

function buildShortcutEditor(url, meta, icons, groupNames) {
    const entry = meta[url] || {};

    const editor = document.createElement('div');
    editor.className = 'shortcut-editor';

    const title = shortcutTextInput(entry.title, hostOf(url).replace(/^www\./, ''), SHORTCUT_TITLE_MAX);

    const group = shortcutTextInput(entry.group, 'No group', SHORTCUT_GROUP_MAX);
    const listId = 'shortcut-groups';
    group.setAttribute('list', listId);
    const list = document.createElement('datalist');
    list.id = listId;
    groupNames.forEach(name => {
        const option = document.createElement('option');
        option.value = name;
        list.append(option);
    });

    const iconUrl = shortcutTextInput(entry.icon, 'https://example.com/icon.png', 300);
    iconUrl.type = 'url';

    const file = document.createElement('input');
    file.type = 'file';
    file.accept = 'image/*';
    file.hidden = true;

    const save = async () => {
        const address = iconUrl.value.trim();
        if (address && !/^https:\/\//i.test(address)) {
            showShortcutStatus('An icon address has to start with https://', true);
            iconUrl.focus();
            return false;
        }

        try {
            await writeShortcutMeta(url, {
                title: title.value.replace(/\s+/g, ' ').trim(),
                group: group.value.replace(/\s+/g, ' ').trim(),
                icon: address,
            });
        } catch (error) {
            // sync refuses an item over 8KB; say so rather than lose the edit
            // without a word.
            showShortcutStatus(`Could not save: ${error.message}`, true);
            return false;
        }
        return true;
    };

    file.addEventListener('change', async () => {
        if (!file.files.length) return;
        try {
            await writeShortcutIcon(url, await readIconFile(file.files[0]));
            // The rest of the form is kept as typed: the re-render below
            // would otherwise throw away a title nobody had saved yet.
            await save();
            showShortcutStatus('Icon set. It stays on this computer.');
            await loadShortcuts();
        } catch (error) {
            showShortcutStatus(error.message, true);
        }
    });

    const iconRow = document.createElement('div');
    iconRow.className = 'shortcut-icon-row';
    iconRow.append(iconUrl, shortcutSmallButton('Upload', () => file.click()), file);

    // Only when there is something to take away.
    if (icons[url] || entry.icon) {
        iconRow.append(shortcutSmallButton('Site icon', async () => {
            await writeShortcutIcon(url, null);
            iconUrl.value = '';
            if (await save()) await loadShortcuts();
        }));
    }

    const actions = document.createElement('div');
    actions.className = 'shortcut-editor-actions';
    actions.append(shortcutSmallButton('Done', async () => {
        if (!await save()) return;
        editingShortcut = null;
        await loadShortcuts();
    }));

    editor.append(
        shortcutField('Title', title),
        shortcutField('Group', group),
        list,
        shortcutField('Icon', iconRow),
        actions,
    );

    // Enter in any of the fields is Done; a form would do this for free, but
    // the settings panel treats a submit as a page navigation.
    editor.addEventListener('keydown', event => {
        if (event.key !== 'Enter' || event.target.tagName !== 'INPUT') return;
        event.preventDefault();
        actions.querySelector('button').click();
    });

    return editor;
}

function buildShortcutRow(url, meta, icons, groupNames) {
    const entry = meta[url] || {};
    const editing = editingShortcut === url;

    // Not .item-wrapper: settings.js's outer tab switcher finds every
    // top-level settings panel with document.querySelectorAll('#settings-
    // sidebar .item-wrapper') and sets display:none directly on whichever
    // ones are not the active tab. shortcut-row keeps the row out of that sweep.
    const row = document.createElement('div');
    row.className = 'shortcut-row';
    row.dataset.url = url;
    // A row being edited stays put: dragging one with a text field in it turns
    // selecting text into moving the row.
    row.draggable = !editing;
    row.classList.toggle('editing', editing);

    const handle = document.createElement('img');
    handle.src = 'assets/icon/drug.svg';
    handle.alt = 'Drag';
    handle.draggable = false;

    const item = document.createElement('div');
    item.className = 'item';

    const icon = document.createElement('img');
    icon.className = 'favicon';
    icon.alt = '';
    applyShortcutIcon(icon, url, meta, icons);

    const text = document.createElement('div');
    text.className = 'shortcut-row-text';
    const name = document.createElement('span');
    name.className = 'shortcut-row-name';
    name.textContent = shortcutTitle(url, meta);
    const address = document.createElement('span');
    address.className = 'shortcut-row-url';
    address.textContent = url;
    text.append(name, address);

    item.append(icon, text);

    if (entry.group) {
        const chip = document.createElement('span');
        chip.className = 'shortcut-row-group';
        chip.textContent = entry.group;
        item.append(chip);
    }

    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'shortcut-row-edit';
    edit.textContent = editing ? 'Close' : 'Edit';
    edit.setAttribute('aria-expanded', String(editing));
    edit.addEventListener('click', () => {
        editingShortcut = editing ? null : url;
        loadShortcuts();
    });

    const close = document.createElement('img');
    close.className = 'close';
    close.src = 'assets/icon/close.svg';
    close.alt = 'Remove';
    close.title = 'Remove';
    close.addEventListener('click', () => removeShortcut(url));

    item.append(edit, close);

    const main = document.createElement('div');
    main.className = 'shortcut-row-main';
    main.append(handle, item);

    row.append(main);
    if (editing) row.append(buildShortcutEditor(url, meta, icons, groupNames));
    return row;
}

// ---------------------------
// Load shortcuts (async)
// ---------------------------
async function loadShortcuts() {
    const { shortcuts, meta, icons } = await readShortcutState();

    renderShortcutPage(shortcuts, meta, icons);

    const groupNames = [...new Set(shortcuts
        .map(url => meta[url] && meta[url].group)
        .filter(Boolean))];

    shortcutsSettingsList.replaceChildren(
        ...shortcuts.map(url => buildShortcutRow(url, meta, icons, groupNames)));
}

// Initial load
loadShortcuts();


// ---------------------------
// Add / remove shortcut
// ---------------------------
// Shared by the settings input and the console, so the two cannot drift.
// Normalising before the duplicate check matters: comparing the raw text but
// storing the normalised form let "github.com" be added again and again,
// since the stored "https://github.com" never matched it.
async function addShortcut(url) {
    const full = addHttpToUrl(url.trim());

    let { shortcuts } = await chrome.storage.sync.get("shortcuts");
    if (!shortcuts) shortcuts = [];

    if (shortcuts.includes(full)) return { url: full, added: false };

    shortcuts.push(full);
    await chrome.storage.sync.set({ shortcuts });
    loadShortcuts();

    return { url: full, added: true };
}


async function removeShortcut(url) {
    let { shortcuts } = await chrome.storage.sync.get("shortcuts");
    if (!shortcuts) shortcuts = [];

    shortcuts = shortcuts.filter(x => x !== url);

    await chrome.storage.sync.set({ shortcuts });

    // Its title, group and icons go with it: left behind they would come back
    // the day the same address was added again, and count against sync's
    // quota until then.
    await writeShortcutMeta(url, { title: '', group: '', icon: '' });
    await writeShortcutIcon(url, null);
    if (editingShortcut === url) editingShortcut = null;

    loadShortcuts();
}


// ---------------------------
// Add-more opens Settings on the Shortcuts tab's own sub-tab — there is no
// sidebar of its own any more, so this is the one place the list lives now,
// the same as every other widget's settings.
// ---------------------------
function openShortcutSettings() {
    openSettings();
    document.querySelector('#settings-sidebar .tabs > li[setting-btn="shortcut"]')?.click();
    document.querySelector('#shortcut-settings-wrapper .sub-tabs > li[sub-tab-btn="items"]')?.click();
    document.getElementById('shortcut-url-input')?.focus();
}


// ---------------------------
// Drag + drop sortable list
// ---------------------------
const sortableList = shortcutsSettingsList;
let draggedItem = null;

sortableList.addEventListener("dragstart", (e) => {
    if (e.target.classList.contains("shortcut-row")) {
        draggedItem = e.target;
        e.target.classList.add("dragging");
    }
});

sortableList.addEventListener("dragover", (e) => {
    if (!draggedItem) return;
    e.preventDefault();
    const items = [...sortableList.querySelectorAll('.shortcut-row:not(.dragging)')];
    const mouseY = e.clientY;

    let nextItem = items.find(item => {
        const rect = item.getBoundingClientRect();
        return mouseY < rect.top + rect.height / 2;
    });

    if (nextItem) {
        sortableList.insertBefore(draggedItem, nextItem);
    } else {
        sortableList.appendChild(draggedItem);
    }
});

// SAVE NEW ORDER TO CHROME SYNC
sortableList.addEventListener("dragend", async () => {
    if (!draggedItem) return;
    draggedItem.classList.remove("dragging");
    draggedItem = null;

    // Read from the row itself, not from the text it shows: a row now shows a
    // title, which is not the address.
    const newOrder = [...sortableList.querySelectorAll('.shortcut-row')].map(row => row.dataset.url);

    await chrome.storage.sync.set({ shortcuts: newOrder });

    loadShortcuts();
});


// ---------------------------
// Add new shortcut
// ---------------------------
const urlInput = document.getElementById('shortcut-url-input');

urlInput.addEventListener('keypress', async (e) => {
    const url = e.target.value.trim();
    if (e.key === "Enter" && url) {
        await addShortcut(url);
        urlInput.value = '';
    }
})


// ---------------------------
// Titles, group names and tile size
// ---------------------------
// Three more things about the whole row of shortcuts, kept as classes and one
// custom property on the wrapper for the same reason the container style is:
// loadShortcuts rewrites the wrapper's children, and the wrapper survives it.
const shortcutTitleToggle = document.getElementById('shortcut-title-toggle');
const shortcutGroupToggle = document.getElementById('shortcut-group-toggle');
const shortcutSizeSlider = document.getElementById('shortcut-size-slider');

if (shortcutTitleToggle) {
    const on = localStorage.getItem('shortcuts-titles') === 'on';
    shortcutsPageWrapper.classList.toggle('show-titles', on);
    shortcutTitleToggle.checked = on;

    shortcutTitleToggle.addEventListener('change', () => {
        shortcutsPageWrapper.classList.toggle('show-titles', shortcutTitleToggle.checked);
        localStorage.setItem('shortcuts-titles', shortcutTitleToggle.checked ? 'on' : 'off');
    });
}

if (shortcutGroupToggle) {
    // On unless turned off: a group somebody named is a name they want to see.
    const on = localStorage.getItem('shortcuts-group-names') !== 'off';
    shortcutsPageWrapper.classList.toggle('hide-group-names', !on);
    shortcutGroupToggle.checked = on;

    shortcutGroupToggle.addEventListener('change', () => {
        shortcutsPageWrapper.classList.toggle('hide-group-names', !shortcutGroupToggle.checked);
        localStorage.setItem('shortcuts-group-names', shortcutGroupToggle.checked ? 'on' : 'off');
    });
}

if (shortcutSizeSlider) {
    const applyShortcutSize = size => {
        shortcutsPageWrapper.style.setProperty('--shortcut-size', size + 'px');
        shortcutSizeSlider.parentElement.querySelector('.range-slider__value').textContent = size;
    };

    const saved = Number(localStorage.getItem('shortcuts-size'));
    if (saved >= Number(shortcutSizeSlider.min) && saved <= Number(shortcutSizeSlider.max)) {
        shortcutSizeSlider.value = saved;
        applyShortcutSize(saved);
    }

    shortcutSizeSlider.addEventListener('input', () => {
        applyShortcutSize(shortcutSizeSlider.value);
        localStorage.setItem('shortcuts-size', shortcutSizeSlider.value);
    });
}
