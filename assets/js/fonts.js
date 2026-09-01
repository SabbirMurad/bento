// The page font, and any typeface you add yourself.
//
// One list of families feeds every font picker on the page — the page-wide one
// in the palette and the quote's own override — so a font added here shows up
// in both without either knowing about the other. A picker declares which
// localStorage key it reads through `data-font-key`; nothing in here knows what
// a quote is.
//
// An uploaded font is handed to the browser as bytes through the FontFace
// constructor rather than as a URL in an @font-face rule. That is not only
// tidier: the page's own Content-Security-Policy allows fonts from this
// extension and from fonts.gstatic.com, and a blob: or data: URL would need
// that widened. Bytes are never fetched, so there is nothing for the policy to
// have an opinion about.

const FONT_STORE = 'fonts';
const PAGE_FONT_KEY = 'page-font-family';

// Set as soon as this file runs rather than after the DOM settles, so the page
// does not draw in one face and swap to another a moment later.
const savedPageFont = localStorage.getItem(PAGE_FONT_KEY);
if (savedPageFont) document.body.style.setProperty('--page-font-family', savedPageFont);

// A whole family in one file. Anything bigger than this is not a webfont, it is
// a mistake — and it would sit in IndexedDB for good.
const FONT_MAX_BYTES = 5 * 1024 * 1024;

// Enough for a page. The list is meant to be looked at, and every one of these
// is loaded and kept in memory on every new tab.
const FONT_LIMIT = 8;

// What the browser will actually take. A file that is not one of these reaches
// FontFace and fails there with nothing worth showing anyone.
const FONT_TYPES = ['.ttf', '.otf', '.woff', '.woff2'];

// Every picker offers these, in this order. Written once here rather than as
// options in the markup, because there are two pickers and they were already
// drifting apart before there was a second one.
const FONT_GROUPS = [
    {
        label: 'Bundled',
        fonts: [
            ['Archivo', 'Archivo, Arial, sans-serif'],
            ['Orbitron', 'Orbitron, sans-serif'],
            ['Blood Victim Zombie', 'BloodVictimZombie, cursive'],
            ['Monster Chiller', 'MonsterChiller, cursive'],
        ],
    },
    {
        label: 'Sans-serif',
        fonts: [
            ['Arial', 'Arial, Helvetica, sans-serif'],
            ['Segoe UI', "'Segoe UI', Tahoma, sans-serif"],
            ['Calibri', "Calibri, 'Segoe UI', sans-serif"],
            ['Verdana', 'Verdana, Geneva, sans-serif'],
            ['Tahoma', 'Tahoma, Geneva, sans-serif'],
            ['Trebuchet MS', "'Trebuchet MS', Helvetica, sans-serif"],
            ['System UI', 'system-ui, sans-serif'],
        ],
    },
    {
        label: 'Serif',
        fonts: [
            ['Georgia', "Georgia, 'Times New Roman', serif"],
            ['Times New Roman', "'Times New Roman', Times, serif"],
            ['Cambria', 'Cambria, Georgia, serif'],
            ['Constantia', 'Constantia, Georgia, serif'],
            ['Palatino', "'Palatino Linotype', 'Book Antiqua', Palatino, serif"],
        ],
    },
    {
        label: 'Monospace',
        fonts: [
            ['Courier New', "'Courier New', Courier, monospace"],
            ['Consolas', "Consolas, 'Lucida Console', monospace"],
        ],
    },
    {
        label: 'Display',
        fonts: [
            ['Impact', 'Impact, Haettenschweiler, sans-serif'],
            ['Gabriola', "Gabriola, 'Segoe Script', cursive"],
            ['Segoe Script', "'Segoe Script', 'Comic Sans MS', cursive"],
            ['Comic Sans MS', "'Comic Sans MS', cursive"],
        ],
    },
];

const pageFontSelect = document.getElementById('page-font-select');
const fontAddBtn = document.getElementById('font-add');
const fontFileInput = document.getElementById('font-file');
const fontList = document.getElementById('font-list');
const fontStatus = document.getElementById('font-status');

let fontStatusTimer;

function showFontStatus(message, isError = false) {
    if (!fontStatus) return;

    fontStatus.textContent = message;
    fontStatus.classList.toggle('error', isError);

    clearTimeout(fontStatusTimer);
    fontStatusTimer = setTimeout(() => {
        fontStatus.textContent = '';
        fontStatus.classList.remove('error');
    }, 6000);
}

// ---------------------------
// The store
// ---------------------------
async function readFonts() {
    const db = await openDB();
    const tx = db.transaction(FONT_STORE, 'readonly');
    const all = await idbRequest(tx.objectStore(FONT_STORE).getAll());
    return all.sort((a, b) => a.addedAt - b.addedAt);
}

async function writeFont(font) {
    const db = await openDB();
    const tx = db.transaction(FONT_STORE, 'readwrite');
    tx.objectStore(FONT_STORE).put(font);
    await idbDone(tx);
}

async function removeFont(id) {
    const db = await openDB();
    const tx = db.transaction(FONT_STORE, 'readwrite');
    tx.objectStore(FONT_STORE).delete(id);
    await idbDone(tx);
}

// ---------------------------
// Handing one to the browser
// ---------------------------
// Kept so a deleted font can be taken back out of document.fonts. Without this
// the face would go on rendering until the tab was reloaded, which makes a
// delete look as though it silently failed.
const loadedFaces = new Map();

// A family name goes into a CSS value, so it may not carry quotes or the
// characters that end a declaration. Whatever survives is what the pickers
// show, so this trims rather than escapes: a name nobody can read is no more
// use than one that breaks the stylesheet.
function fontFamilyFrom(fileName) {
    const base = fileName.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9 _-]/g, ' ');
    return base.replace(/\s+/g, ' ').trim() || 'Custom Font';
}

function fontValue(family) {
    return `'${family}', sans-serif`;
}

async function loadFontFace(font) {
    const face = new FontFace(font.family, await font.data.arrayBuffer());
    await face.load();
    document.fonts.add(face);
    loadedFaces.set(font.id, face);
}

// ---------------------------
// The pickers
// ---------------------------
function fontOption(label, value) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    // So the list previews itself. The bundled and system families are already
    // available; an uploaded one has been registered by the time it gets here.
    option.style.fontFamily = value;
    return option;
}

function buildFontOptions(select, fonts) {
    const groups = FONT_GROUPS.map(group => {
        const optgroup = document.createElement('optgroup');
        optgroup.label = group.label;
        group.fonts.forEach(([label, value]) => optgroup.appendChild(fontOption(label, value)));
        return optgroup;
    });

    if (fonts.length) {
        const yours = document.createElement('optgroup');
        yours.label = 'Yours';
        fonts.forEach(font => yours.appendChild(fontOption(font.family, fontValue(font.family))));
        // First, not last: it is the shortest list and the one somebody who has
        // added a font is looking for.
        groups.unshift(yours);
    }

    select.replaceChildren(...groups);

    // The value the picker was showing before its options were rebuilt. A font
    // of your own only becomes selectable once IndexedDB has answered, which is
    // after whoever owns this picker has already tried to set it — so without
    // this, choosing an uploaded font would look like it had not stuck.
    const key = select.dataset.fontKey;
    const saved = key && localStorage.getItem(key);
    if (!saved || select.value === saved) return;

    select.value = saved;
    // Assigning an option that is not there leaves the select blank rather
    // than throwing, so this is how you find out whether it took.
    if (select.value !== saved) return;

    // Whoever owns this picker set a CSS property from it as the page loaded,
    // and at that point an uploaded font was not in the list yet — so it fell
    // back, and the page is showing a face nobody chose. Telling the picker it
    // changed is what puts that right, and it does so without this file having
    // to know which property that was.
    select.dispatchEvent(new Event('change'));
}

function fontSelects() {
    return document.querySelectorAll('select.font-select');
}

// The built-in families, now, before anything waits on IndexedDB. quote.js
// runs immediately after this file and sets its picker's value from storage —
// with an empty picker that assignment finds no matching option and silently
// leaves it blank, which reads as the saved font having been lost.
fontSelects().forEach(select => buildFontOptions(select, []));

async function renderFontPickers() {
    const fonts = await readFonts();
    fontSelects().forEach(select => buildFontOptions(select, fonts));
    return fonts;
}

// ---------------------------
// The list of your own fonts
// ---------------------------
function formatFontSize(bytes) {
    return `${Math.round(bytes / 1024)} KB`;
}

// Which pickers were pointing at a font that is about to go. Their saved value
// names the family, so it has to be dropped with it or the picker comes back
// after a reload set to a face the browser no longer has.
function forgetFontEverywhere(family) {
    const value = fontValue(family);

    fontSelects().forEach(select => {
        const key = select.dataset.fontKey;
        if (!key || localStorage.getItem(key) !== value) return;

        localStorage.removeItem(key);
        if (key === PAGE_FONT_KEY) document.body.style.removeProperty('--page-font-family');
    });
}

function buildFontRow(font) {
    const row = document.createElement('li');
    row.className = 'font-row';

    const name = document.createElement('span');
    name.className = 'font-row-name';
    // Set, not interpolated: the family came off a file name.
    name.textContent = font.family;
    name.style.fontFamily = fontValue(font.family);

    const size = document.createElement('span');
    size.className = 'font-row-size';
    size.textContent = formatFontSize(font.size);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'settings-button font-row-remove';
    remove.textContent = 'Remove';
    remove.addEventListener('click', async () => {
        try {
            await removeFont(font.id);

            const face = loadedFaces.get(font.id);
            if (face) {
                document.fonts.delete(face);
                loadedFaces.delete(font.id);
            }

            forgetFontEverywhere(font.family);
            showFontStatus(`Removed ${font.family}.`);
        } catch (error) {
            showFontStatus(`Could not remove ${font.family}: ${error.message}`, true);
        }
        await renderFonts();
    });

    row.append(name, size, remove);
    return row;
}

async function renderFonts() {
    const fonts = await renderFontPickers();
    if (!fontList) return;

    if (!fonts.length) {
        const empty = document.createElement('li');
        empty.className = 'font-empty';
        empty.textContent = 'No fonts of your own yet.';
        fontList.replaceChildren(empty);
        return;
    }

    fontList.replaceChildren(...fonts.map(buildFontRow));
}

// ---------------------------
// Adding one
// ---------------------------
async function addFontFile(file) {
    const suffix = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!FONT_TYPES.includes(suffix)) {
        throw new Error(`${suffix || 'That file'} is not a font. Use ${FONT_TYPES.join(', ')}.`);
    }
    if (file.size > FONT_MAX_BYTES) {
        throw new Error(`That file is ${formatFontSize(file.size)}, over the ${formatFontSize(FONT_MAX_BYTES)} limit.`);
    }

    const existing = await readFonts();
    if (existing.length >= FONT_LIMIT) {
        throw new Error(`That is ${FONT_LIMIT} fonts already — remove one to make room.`);
    }

    let family = fontFamilyFrom(file.name);
    if (existing.some(font => font.family.toLowerCase() === family.toLowerCase())) {
        // Two files can easily produce one name once the extension and the
        // punctuation are gone. A picker that lists the same family twice is
        // one nobody can choose from.
        family = `${family} ${existing.length + 1}`;
    }

    const font = {
        id: crypto.randomUUID(),
        family,
        fileName: file.name,
        size: file.size,
        addedAt: Date.now(),
        data: file,
    };

    // Registered before it is stored, so a file the browser will not accept is
    // reported rather than kept and quietly failing on every load from now on.
    await loadFontFace(font);
    await writeFont(font);

    return family;
}

if (pageFontSelect) {
    pageFontSelect.addEventListener('change', () => {
        document.body.style.setProperty('--page-font-family', pageFontSelect.value);
        localStorage.setItem(PAGE_FONT_KEY, pageFontSelect.value);
    });

    fontAddBtn.addEventListener('click', () => fontFileInput.click());

    fontFileInput.addEventListener('change', async () => {
        const file = fontFileInput.files[0];
        if (!file) return;

        try {
            showFontStatus(`Adding ${file.name}…`);
            showFontStatus(`Added ${await addFontFile(file)}.`);
            await renderFonts();
        } catch (error) {
            showFontStatus(`Could not add that font: ${error.message}`, true);
        } finally {
            // So picking the same file twice still fires a change event.
            fontFileInput.value = '';
        }
    });
}

// Both pickers are filled from here, so this runs whether or not the palette's
// own controls are in the markup.
(async () => {
    try {
        (await readFonts()).forEach(font => loadFontFace(font).catch(error =>
            // One unreadable file should not cost the others their turn, and
            // there is nobody to tell at this point in the load.
            console.warn(`[bento] could not load the font ${font.family}:`, error.message)));

        await renderFonts();
    } catch (error) {
        console.warn('[bento] could not read your fonts:', error.message);
    }
})();
