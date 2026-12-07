// My Presets: pages you save yourself, and presets loaded from the market.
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

// Enough for your own arrangements and a shelf of presets from the market,
// few enough that the list stays something you can read. Each one carries a
// whole backup, so this is also what stops the store growing without end.
const SETUP_LIMIT = 24;

const setupNameInput = document.getElementById('setup-name-input');
const setupSaveBtn = document.getElementById('setup-save');
const setupList = document.getElementById('setup-list');
const setupEmpty = document.getElementById('setup-empty');
// One under the list and one under the save box: whichever sub-tab is open
// shows the message, and the other is out of sight.
const setupStatuses = document.querySelectorAll('.setup-status');

let setupStatusTimer;

function showSetupStatus(message, isError = false) {
    setupStatuses.forEach(line => {
        line.textContent = message;
        line.classList.toggle('error', isError);
    });

    clearTimeout(setupStatusTimer);
    setupStatusTimer = setTimeout(() => {
        setupStatuses.forEach(line => {
            line.textContent = '';
            line.classList.remove('error');
        });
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

// The copy of a market preset already kept here, if there is one.
async function findMarketPreset(marketCode) {
    if (!marketCode) return null;
    return (await readSetups()).find(setup => setup.marketCode === marketCode && setup.backup) || null;
}

// The seller's screenshot, fetched once and kept with the preset, so the
// preview never asks the market for it again and still shows offline. Failing
// is fine: the preview then loads the picture from its address as before.
const SETUP_IMAGE_MAX = 5 * 1024 * 1024;
const setupImageFetches = new Set();

async function cacheSetupImage(id) {
    if (setupImageFetches.has(id)) return false;
    setupImageFetches.add(id);
    try {
        const setup = (await readSetups()).find(item => item.id === id);
        if (!setup || setup.imageBlob || typeof setup.image !== 'string') return false;

        const response = await fetch(setup.image);
        if (!response.ok) return false;
        const blob = await response.blob();
        if (blob.type !== 'image/png' || blob.size === 0 || blob.size > SETUP_IMAGE_MAX) return false;

        // Read again: the fetch took a while and the row may have changed.
        const fresh = (await readSetups()).find(item => item.id === id);
        if (!fresh || fresh.image !== setup.image) return false;
        await writeSetup({ ...fresh, imageBlob: blob });
        return true;
    } catch {
        return false;
    } finally {
        setupImageFetches.delete(id);
    }
}

// A preset that arrived from the market, kept alongside the ones saved by
// hand. Loading the same one again (same preset code) refreshes it in place
// rather than adding a second row. Its title is somebody else's choice, so a
// clash with a name already in the list is settled with a number instead of
// an error. Returns the name it ended up under.
async function keepMarketPreset(backup, title, marketCode, image = null) {
    const setups = await readSetups();
    const now = Date.now();

    const existing = marketCode && setups.find(setup => setup.marketCode === marketCode);
    if (existing) {
        const samePicture = !image || image === existing.image;
        await writeSetup({
            ...existing, backup, savedAt: now,
            image: image || existing.image || null,
            imageBlob: samePicture ? existing.imageBlob || null : null,
        });
        await cacheSetupImage(existing.id);
        await renderSetups();
        return existing.name;
    }

    if (setups.length >= SETUP_LIMIT) {
        throw new Error(`My Presets is full (${SETUP_LIMIT}). Delete one to make room.`);
    }

    const base = normalizeSetupName(title).slice(0, SETUP_NAME_MAX) || 'Market preset';
    const taken = name => setups.some(setup => setup.name.toLowerCase() === name.toLowerCase());
    let name = base;
    for (let n = 2; taken(name); n++) {
        const suffix = ` (${n})`;
        name = base.slice(0, SETUP_NAME_MAX - suffix.length) + suffix;
    }

    const id = crypto.randomUUID();
    await writeSetup({
        id,
        name,
        createdAt: now,
        savedAt: now,
        backup,
        source: 'market',
        marketCode: marketCode || null,
        // The seller's screenshot on the market, shown as the preview.
        image,
    });
    await cacheSetupImage(id);
    await renderSetups();
    return name;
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
    const started = await startPreview(setup.backup, setup.name);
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

// ---------------------------
// The picture beside each one
// ---------------------------
// A preset is settings, not a screenshot, and an extension page cannot take a
// picture of itself without a permission this one has no other use for. So the
// preview is drawn from the settings: the background, the colours, and a
// stand-in for each widget where the preset puts it. It is a sketch of the
// layout, which is what tells two presets apart in a list.

// Where each widget sits when a preset says nothing about it: the stylesheet
// defaults, as fractions of a 1600 x 900 page.
const SETUP_PREVIEW_WIDGETS = [
    { id: 'clock-position-wrapper', kind: 'clock', on: true, fallback: { horizontal: 'horizontal-center', vertical: 'bottom', bottom: '24%' } },
    { id: 'search-wrapper', kind: 'search', on: true, fallback: { horizontal: 'horizontal-center', vertical: 'bottom', bottom: '6%' } },
    { id: 'shortcuts-wrapper', kind: 'shortcuts', on: true, fallback: { horizontal: 'left', vertical: 'vertical-center', left: '1.5%' } },
    { id: 'quote-wrapper', kind: 'quote', on: false, fallback: { horizontal: 'horizontal-center', vertical: 'top', top: '41%' } },
];

// A saved offset as a percentage. Presets made before positions were stored
// as percentages carry pixels, measured on whatever screen made them; a
// 1600 x 900 page is close enough for a sketch.
function setupPreviewOffset(value, basis) {
    if (typeof value !== 'string' || value === '' || value === 'unset') return null;
    const number = parseFloat(value);
    if (Number.isNaN(number)) return null;
    const percent = value.trim().endsWith('%') ? number : (number / basis) * 100;
    return Math.max(0, Math.min(92, percent)) + '%';
}

function placeSetupPreviewPart(part, position) {
    let x = '-0%';
    let y = '-0%';

    if (position.horizontal === 'horizontal-center') {
        part.style.left = '50%';
        x = '-50%';
    } else if (position.horizontal === 'right') {
        part.style.right = setupPreviewOffset(position.right, 1600) || '2%';
    } else {
        part.style.left = setupPreviewOffset(position.left, 1600) || '2%';
    }

    if (position.vertical === 'vertical-center') {
        part.style.top = '50%';
        y = '-50%';
    } else if (position.vertical === 'bottom') {
        part.style.bottom = setupPreviewOffset(position.bottom, 900) || '4%';
    } else {
        part.style.top = setupPreviewOffset(position.top, 900) || '4%';
    }

    part.style.transform = 'translate(' + x + ', ' + y + ')';
}

// The background a preset draws for itself in the custom CSS box, if it has
// one. The rule is read out of a detached stylesheet, so nothing in it is
// ever applied to this page.
function setupPreviewCustomFill(css) {
    if (!css || typeof CSSStyleSheet === 'undefined') return '';
    try {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(css);
        for (const rule of sheet.cssRules) {
            if (rule.selectorText === '#bg-fill' && rule.style.background) return rule.style.background;
        }
    } catch { /* not CSS a sheet will take: no fill to borrow */ }
    return '';
}

function setupPreviewColor(value, fallback) {
    return typeof value === 'string' && /^#[0-9a-f]{3,8}$/i.test(value.trim()) ? value.trim() : fallback;
}

// Media backgrounds wait until the row is on screen: the list is built on
// every new tab, and that is no reason to start fetching a dozen videos.
const setupPreviewObserver = typeof IntersectionObserver === 'undefined' ? null
    : new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            setupPreviewObserver.unobserve(entry.target);
            entry.target.dispatchEvent(new Event('setup-preview-show'));
        });
    });

function fillSetupPreviewMedia(box, item) {
    if (!item || typeof item.videoSrc !== 'string' && !(item.videoSrc instanceof Blob)) return;

    const show = () => {
        if (item.kind === 'image') {
            const src = item.type === 'user'
                ? URL.createObjectURL(item.thumbnail || item.videoSrc)
                : item.videoSrc;
            const image = document.createElement('img');
            image.className = 'setup-preview-media';
            image.alt = '';
            image.src = src;
            box.prepend(image);
            return;
        }
        // An upload is the whole file, sitting in this browser; a link or a
        // built-in background is fetched only as far as its first frame.
        const video = document.createElement('video');
        video.className = 'setup-preview-media';
        video.muted = true;
        video.playsInline = true;
        video.preload = 'metadata';
        // preload="metadata" alone leaves the element blank; asking for a
        // moment just past the start is what makes it paint a frame.
        video.src = (item.type === 'user' ? URL.createObjectURL(item.videoSrc) : item.videoSrc) + '#t=0.5';
        box.prepend(video);
    };

    if (!setupPreviewObserver) { show(); return; }
    box.addEventListener('setup-preview-show', show, { once: true });
    setupPreviewObserver.observe(box);
}

function buildSetupPreview(setup, library) {
    const backup = setup.backup || {};
    const settings = backup.settings && typeof backup.settings === 'object' ? backup.settings : {};

    const box = document.createElement('div');
    box.className = 'setup-preview';
    box.setAttribute('aria-hidden', 'true');

    // A picture of the preset, when there is one, is the preview: the seller's
    // screenshot for a preset from the market. The sketch below is drawn only
    // if there is none, or if it fails to load (offline, or the listing gone).
    const stored = setup.imageBlob instanceof Blob ? setup.imageBlob : null;
    if (stored || (typeof setup.image === 'string' && setup.image.startsWith('https://'))) {
        const picture = document.createElement('img');
        picture.className = 'setup-preview-media';
        picture.alt = '';
        picture.loading = 'lazy';
        picture.addEventListener('error', () => {
            const sketch = buildSetupPreview({ ...setup, image: null, imageBlob: null }, library);
            box.replaceWith(sketch);
        });
        if (stored) {
            const address = URL.createObjectURL(stored);
            picture.addEventListener('load', () => URL.revokeObjectURL(address));
            picture.src = address;
        } else {
            picture.src = setup.image;
            // One loaded before pictures were kept: keep it now, quietly.
            cacheSetupImage(setup.id);
        }
        box.append(picture);
        return box;
    }

    const text = setupPreviewColor(settings['page-text-color'], '#ffffff');
    box.style.setProperty('--preview-text', text);
    box.style.setProperty('--preview-clock', setupPreviewColor(settings['clock-text-color'], text));
    box.style.setProperty('--preview-accent', setupPreviewColor(settings['accent-color'], '#1abc9c'));
    box.style.setProperty('--preview-glass', setupPreviewColor(settings['glass-color'], '#99988b2e'));

    const mode = settings['bg-mode'];
    if (mode === 'color' || mode === 'gradient') {
        let fill = setupPreviewCustomFill(settings['custom-css']);
        if (!fill && mode === 'color') fill = setupPreviewColor(settings['bg-color'], '#16181d');
        if (!fill) {
            let gradient = null;
            try { gradient = JSON.parse(settings['bg-gradient'] || 'null'); } catch { /* default below */ }
            const from = setupPreviewColor(gradient && gradient.from, '#1f1c2c');
            const to = setupPreviewColor(gradient && gradient.to, '#928dab');
            fill = 'linear-gradient(' + (Number(gradient && gradient.angle) || 0) + 'deg, ' + from + ', ' + to + ')';
        }
        box.style.background = fill;
    } else {
        const wanted = backup.selectedVideoId;
        const carried = Array.isArray(backup.videos) ? backup.videos : [];
        fillSetupPreviewMedia(box,
            carried.find(video => video && video.id === wanted) || library.find(video => video.id === wanted));
    }

    SETUP_PREVIEW_WIDGETS.forEach(widget => {
        const saved = settings['widget-visible:' + widget.id];
        if (saved === undefined ? !widget.on : saved === 'false') return;

        let position = null;
        try { position = JSON.parse(settings[widget.id + '-position'] || 'null'); } catch { /* fallback below */ }
        if (!position || typeof position !== 'object') position = widget.fallback;

        const part = document.createElement('span');
        part.className = 'setup-preview-part setup-preview-' + widget.kind;
        if (widget.kind === 'clock') part.textContent = '12:45';
        if (widget.kind === 'shortcuts') {
            if (settings['shortcuts-layout'] !== 'horizontal') part.classList.add('vertical');
            part.append(...[0, 1, 2, 3].map(() => document.createElement('i')));
        }
        if (widget.kind === 'quote') part.append(document.createElement('i'), document.createElement('i'));
        placeSetupPreviewPart(part, position);
        box.append(part);
    });

    return box;
}

function buildSetupRow(setup, library = []) {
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
    saved.textContent = setup.source === 'market'
        ? `From the market · ${formatSetupDate(setup.savedAt)}`
        : `Saved ${formatSetupDate(setup.savedAt)}`;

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

    // Update overwrites what the preset holds with the page as it is now, and
    // there is no way back to what it held. Its name does not say that, so the
    // first click says it and only the second one does it.
    let updateArmed = false;
    let updateTimer;
    const disarmUpdate = () => {
        updateArmed = false;
        update.textContent = 'Update';
        update.classList.remove('armed');
        updateNote.remove();
    };
    // Said in the row itself: the status line is under the whole list, and
    // with a full list that is off the bottom of the panel.
    const updateNote = document.createElement('p');
    updateNote.className = 'setup-confirm';
    updateNote.textContent = 'This replaces what the preset holds with the page as it looks right now. Its old look is lost.';
    const update = setupActionButton('Update', async () => {
        if (!updateArmed) {
            updateArmed = true;
            update.textContent = 'Replace it?';
            update.classList.add('armed');
            body.append(updateNote);
            updateTimer = setTimeout(disarmUpdate, 8000);
            return;
        }

        clearTimeout(updateTimer);
        try {
            showSetupStatus(`${await updateSetup(setup.id)} now matches this page.`);
        } catch (error) {
            showSetupStatus(`Could not update ${setup.name}: ${error.message}`, true);
        }
        await renderSetups();
    });

    update.title = 'Replace this preset with the page as it looks now';

    const rename = setupActionButton('Rename', () => beginSetupRename(row, setup));

    const actions = document.createElement('div');
    actions.className = 'setup-actions';
    // No Update on a preset from the market: overwriting it with this page
    // would leave something under its name that its maker never made.
    if (setup.source === 'market') actions.append(use, rename, setupDeleteButton(setup));
    else actions.append(use, update, rename, setupDeleteButton(setup));

    const body = document.createElement('div');
    body.className = 'setup-body';
    body.append(meta, actions);

    row.append(buildSetupPreview(setup, library), body);
    return row;
}

async function renderSetups() {
    if (!setupList) return;

    const setups = await readSetups();

    // With nothing to list, the pane says what belongs here and where to
    // find some, rather than showing an empty box.
    if (setupEmpty) setupEmpty.hidden = setups.length > 0;
    setupList.hidden = !setups.length;

    // The backgrounds on this machine, for presets that point at one of them.
    let library = [];
    try { library = setups.length ? await loadAllVideos() : []; } catch { /* previews go without */ }

    setupList.replaceChildren(...setups.map(setup => buildSetupRow(setup, library)));
}

async function handleSetupSave() {
    try {
        const saved = await saveSetup(setupNameInput.value);
        setupNameInput.value = '';
        showSetupStatus(`Saved ${saved}. It is in My Presets.`);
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
