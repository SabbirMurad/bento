// Setups you save yourself.
//
// A setup is a backup: the same object buildBackup() builds and restoreBackup()
// reads, kept under a name instead of downloaded to a file. Nothing in here
// knows what is inside one — saving is buildBackup, and applying is the same
// preview the bundled presets already get.
//
// They live in IndexedDB, and both reasons for that are fatal on their own.
// sync.js mirrors every localStorage key into one chrome.storage.sync item, and
// sync refuses an item over 8KB — two or three setups kept there would push the
// snapshot past the limit and quietly stop settings syncing at all. And
// restoreBackup begins by clearing localStorage, so applying any setup would
// take the rest of them with it. IndexedDB has neither problem: nothing in this
// store is touched by a restore, which is what lets you try a setup, dislike it,
// and go back to one you saved before it.

const SETUP_STORE = 'setups';

// A name has to fit a row in the list and read back in the console; past this
// it is a paragraph, not a label.
const SETUP_NAME_MAX = 40;

// Enough to keep a few arrangements around, few enough that the list stays
// something you look at rather than scroll. Each one carries a whole backup, so
// this is also what stops the store growing without end.
const SETUP_LIMIT = 12;

const setupNameInput = document.getElementById('setup-name-input');
const setupSaveBtn = document.getElementById('setup-save');
const setupList = document.getElementById('setup-list');
const setupStatus = document.getElementById('setup-status');

let setupStatusTimer;

function showSetupStatus(message, isError = false) {
    if (!setupStatus) return;

    setupStatus.textContent = message;
    setupStatus.classList.toggle('error', isError);

    clearTimeout(setupStatusTimer);
    setupStatusTimer = setTimeout(() => {
        setupStatus.textContent = '';
        setupStatus.classList.remove('error');
    }, 6000);
}

// ---------------------------
// The store
// ---------------------------
async function readSetups() {
    const db = await openDB();

    const tx = db.transaction(SETUP_STORE, 'readonly');
    const all = await idbRequest(tx.objectStore(SETUP_STORE).getAll());

    // Creation order, not newest first. The list is something you point at, and
    // one that reshuffles itself every time a setup is updated is one you have
    // to read again before every click.
    return all.sort((a, b) => a.createdAt - b.createdAt);
}

async function writeSetup(setup) {
    const db = await openDB();
    const tx = db.transaction(SETUP_STORE, 'readwrite');
    tx.objectStore(SETUP_STORE).put(setup);
    await idbDone(tx);
}

async function deleteSetup(id) {
    const db = await openDB();
    const tx = db.transaction(SETUP_STORE, 'readwrite');
    tx.objectStore(SETUP_STORE).delete(id);
    await idbDone(tx);
}

async function findSetupById(id) {
    const setup = (await readSetups()).find(entry => entry.id === id);
    if (!setup) throw new Error('That setup is gone.');
    return setup;
}

async function findSetupByName(name) {
    const wanted = normalizeSetupName(name).toLowerCase();
    return (await readSetups()).find(setup => setup.name.toLowerCase() === wanted) || null;
}

// ---------------------------
// Names
// ---------------------------
function normalizeSetupName(name) {
    return String(name || '').replace(/\s+/g, ' ').trim();
}

// Names have to be unique, compared without case, so that `setup use work` in
// the console means exactly one thing and the list never shows two rows nobody
// can tell apart. `except` is the setup being renamed, which is allowed to keep
// the name it already has.
async function validateSetupName(name, except = null) {
    const clean = normalizeSetupName(name);
    if (!clean) throw new Error('Give the setup a name first.');
    if (clean.length > SETUP_NAME_MAX) throw new Error(`Names stop at ${SETUP_NAME_MAX} characters.`);

    const taken = (await readSetups()).some(setup =>
        setup.id !== except && setup.name.toLowerCase() === clean.toLowerCase());
    if (taken) throw new Error(`There is already a setup called "${clean}".`);

    return clean;
}

// ---------------------------
// What you can do to one
// ---------------------------
async function saveSetup(name) {
    const clean = await validateSetupName(name);

    if ((await readSetups()).length >= SETUP_LIMIT) {
        throw new Error(`That is ${SETUP_LIMIT} setups already — delete one to make room.`);
    }

    const now = Date.now();
    await writeSetup({
        id: crypto.randomUUID(),
        name: clean,
        createdAt: now,
        savedAt: now,
        backup: await buildBackup(),
    });

    return clean;
}

// Re-reads the page into a setup that already exists, keeping its name and its
// place in the list. Deleting it and saving again would lose both.
async function updateSetup(id) {
    const setup = await findSetupById(id);
    await writeSetup({ ...setup, savedAt: Date.now(), backup: await buildBackup() });
    return setup.name;
}

async function renameSetup(id, name) {
    const setup = await findSetupById(id);
    const clean = await validateSetupName(name, id);
    await writeSetup({ ...setup, name: clean });
    return clean;
}

// Returns the name it started previewing, or null if another apply was still
// running. Having saved a setup yourself does not make applying it any less of
// a change to every setting on the page, so it gets the same preview a bundled
// preset does — kept or reverted on the load that follows.
async function useSetup(id) {
    const setup = await findSetupById(id);
    const started = await startPreview(setup.backup, setup.name, { keepLabel: 'Keep' });
    return started ? setup.name : null;
}

// ---------------------------
// The list in the settings panel
// ---------------------------
function formatSetupDate(ms) {
    return new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

function setupActionButton(label, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'settings-button setup-action';
    button.textContent = label;
    button.addEventListener('click', onClick);
    return button;
}

// The first click only arms the second. A setup is a page somebody spent time
// arranging and there is no undo once it is gone — but a button that stays armed
// is a trap of its own, so the window closes again if it is left alone.
function setupDeleteButton(setup) {
    let armed = false;
    let timer;

    const disarm = () => {
        armed = false;
        button.textContent = 'Delete';
        button.classList.remove('armed');
    };

    const button = setupActionButton('Delete', async () => {
        if (!armed) {
            armed = true;
            button.textContent = 'Sure?';
            button.classList.add('armed');
            timer = setTimeout(disarm, 4000);
            return;
        }

        clearTimeout(timer);
        try {
            await deleteSetup(setup.id);
            showSetupStatus(`Deleted ${setup.name}.`);
        } catch (error) {
            showSetupStatus(`Could not delete ${setup.name}: ${error.message}`, true);
        }
        await renderSetups();
    });

    return button;
}

function beginSetupRename(row, setup) {
    const nameEl = row.querySelector('.setup-name');
    if (!nameEl) return;

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'setup-rename';
    input.value = setup.name;
    input.maxLength = SETUP_NAME_MAX;
    input.spellcheck = false;
    input.setAttribute('aria-label', `Rename ${setup.name}`);

    // Both ways out of the field redraw the list, and blur fires on the way out
    // of either — without this, committing with Enter would run the rename a
    // second time as the field goes away.
    let settled = false;

    const finish = async work => {
        if (settled) return;
        settled = true;
        if (work) await work();
        await renderSetups();
    };

    const commit = () => finish(async () => {
        try {
            showSetupStatus(`Renamed to ${await renameSetup(setup.id, input.value)}.`);
        } catch (error) {
            showSetupStatus(`Could not rename: ${error.message}`, true);
        }
    });

    input.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
            e.preventDefault();
            commit();
            return;
        }
        if (e.key !== 'Escape') return;
        // settings.js closes the whole panel on Escape, from a listener on
        // document. Left to bubble, backing out of a rename would take the
        // settings sidebar with it.
        e.stopPropagation();
        finish();
    });

    input.addEventListener('blur', commit);

    nameEl.replaceWith(input);
    input.focus();
    input.select();
}

function buildSetupRow(setup) {
    const row = document.createElement('li');
    row.className = 'setup-row';

    const name = document.createElement('span');
    name.className = 'setup-name';
    // Set rather than interpolated, same as everywhere else here: a name is
    // whatever somebody typed into the box, which is not something to paste
    // into markup.
    name.textContent = setup.name;

    const saved = document.createElement('span');
    saved.className = 'setup-saved';
    saved.textContent = `Saved ${formatSetupDate(setup.savedAt)}`;

    const meta = document.createElement('div');
    meta.className = 'setup-meta';
    meta.append(name, saved);

    const use = setupActionButton('Use', async () => {
        try {
            const applied = await useSetup(setup.id);
            if (!applied) return;
            showSetupStatus(`Previewing ${applied}. Reloading…`);
            setTimeout(() => location.reload(), 400);
        } catch (error) {
            showSetupStatus(`Could not use ${setup.name}: ${error.message}`, true);
        }
    });

    const update = setupActionButton('Update', async () => {
        try {
            showSetupStatus(`${await updateSetup(setup.id)} now matches this page.`);
        } catch (error) {
            showSetupStatus(`Could not update ${setup.name}: ${error.message}`, true);
        }
        await renderSetups();
    });

    const rename = setupActionButton('Rename', () => beginSetupRename(row, setup));

    const actions = document.createElement('div');
    actions.className = 'setup-actions';
    actions.append(use, update, rename, setupDeleteButton(setup));

    row.append(meta, actions);
    return row;
}

async function renderSetups() {
    if (!setupList) return;

    const setups = await readSetups();

    if (!setups.length) {
        const empty = document.createElement('li');
        empty.className = 'setup-empty';
        empty.textContent = 'Nothing saved yet.';
        setupList.replaceChildren(empty);
        return;
    }

    setupList.replaceChildren(...setups.map(buildSetupRow));
}

async function handleSetupSave() {
    try {
        const saved = await saveSetup(setupNameInput.value);
        setupNameInput.value = '';
        showSetupStatus(`Saved ${saved}.`);
        await renderSetups();
    } catch (error) {
        showSetupStatus(error.message, true);
    }
}

if (setupList) {
    setupSaveBtn.addEventListener('click', handleSetupSave);

    setupNameInput.addEventListener('keydown', e => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        handleSetupSave();
    });

    renderSetups();
}
