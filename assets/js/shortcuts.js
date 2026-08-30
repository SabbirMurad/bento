
// What a fresh profile starts with. Written to storage the first time rather
// than only drawn, so that removing them sticks: once the key exists it is an
// empty array, not a missing one, and this never runs again.
const DEFAULT_SHORTCUTS = [
    'https://youtube.com',
    'https://facebook.com',
    'https://chatgpt.com',
];

// ---------------------------
// Load shortcuts (async)
// ---------------------------
async function loadShortcuts() {
    const shortcutsWrapper = document.querySelector('#shortcuts-wrapper');
    const settingsShortcutsWrapper = document.querySelector('#shortcut-settings-wrapper .shortcuts-wrapper');

    // GET SHORTCUTS FROM CHROME STORAGE
    let { shortcuts } = await chrome.storage.sync.get("shortcuts");
    if (!shortcuts) {
        shortcuts = DEFAULT_SHORTCUTS.slice();
        await chrome.storage.sync.set({ shortcuts });
    }

    shortcutsWrapper.innerHTML = `
        <div class="item glass-card add-more">
            <img src="assets/icon/edit.svg" alt="Add">
        </div>
    `;

    const editBtn = shortcutsWrapper.querySelector('.add-more');
    editBtn.addEventListener('click', openShortcutSettings);

    settingsShortcutsWrapper.innerHTML = '';

    // Render shortcuts
    for (let i = shortcuts.length - 1; i >= 0; i--) {
        const url = shortcuts[i];

        // MAIN SHORTCUT LIST
        const shortcut = document.createElement('a');
        shortcut.href = url;
        shortcut.classList.add('item', 'glass-card');
        shortcut.innerHTML = `
            <div class="container">
                <img class="favicon" alt="Shortcut">
            <div/>
        `;
        applyLinkIcon(shortcut.querySelector('.favicon'), url);
        shortcutsWrapper.prepend(shortcut);


        // SETTINGS LIST
        const settingsRow = document.createElement('div');
        // Not .item-wrapper: settings.js's outer tab switcher finds every
        // top-level settings panel with document.querySelectorAll('#settings-
        // sidebar .item-wrapper') and sets display:none directly on whichever
        // ones are not the active tab. Reusing that class name here — this
        // predates the sidebar being folded into this tab — meant every row
        // in this list, having no item-name of its own to match, got hidden
        // the same way on every single tab switch, including switching to
        // this very tab. shortcut-row keeps the row out of that sweep.
        settingsRow.classList.add('shortcut-row');
        settingsRow.setAttribute("draggable", "true");
        settingsRow.innerHTML = `
            <img src="assets/icon/drug.svg" alt="Drag" draggable="false">
            <div class="item">
                <img class="favicon" alt="Shortcut">
                <span>${url}</span>
                <img class="close" src="assets/icon/close.svg" alt="Close">
            </div>
        `;
        applyLinkIcon(settingsRow.querySelector('.favicon'), url);

        // DELETE BUTTON
        const closeBtn = settingsRow.querySelector('.close');
        closeBtn.addEventListener('click', () => removeShortcut(url));

        settingsShortcutsWrapper.prepend(settingsRow);
    }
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
const sortableList = document.querySelector('#shortcut-settings-wrapper .shortcuts-wrapper');
let draggedItem = null;

sortableList.addEventListener("dragstart", (e) => {
    if (e.target.classList.contains("shortcut-row")) {
        draggedItem = e.target;
        e.target.classList.add("dragging");
    }
});

sortableList.addEventListener("dragend", (e) => {
    if (draggedItem) {
        draggedItem.classList.remove("dragging");
        draggedItem = null;
    }
});

sortableList.addEventListener("dragover", (e) => {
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
    let newOrder = [];

    sortableList.querySelectorAll(".shortcut-row span").forEach(el => {
        newOrder.push(el.textContent);
    });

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
