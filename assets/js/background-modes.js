// What the background is made of, beyond "one looping video".
//
// background-video.js keeps the library (presets, uploads, links) and which
// item is chosen. This file decides what is actually drawn:
//
//   mode   media     the chosen library item: a video or a picture
//          color     one flat colour
//          gradient  two colours and an angle
//
// plus how a video or picture is fitted to the screen, and rotation: moving
// to another library item on every new tab or on a timer.
//
// Loaded before background-video.js, which calls into it while it starts.
// Everything here that needs the library reaches it at call time.

const bgVideoEl = document.getElementById('bg-video');
const bgImageEl = document.getElementById('bg-image');
const bgFillEl = document.getElementById('bg-fill');

const BG_MODE_KEY = 'bg-mode';
const BG_COLOR_KEY = 'bg-color';
const BG_GRADIENT_KEY = 'bg-gradient';
const BG_FIT_KEY = 'bg-fit';
const BG_POSITION_KEY = 'bg-position';
const BG_ROTATE_KEY = 'bg-rotate';
const BG_ROTATE_POOL_KEY = 'bg-rotate-pool';
const BG_ROTATE_ORDER_KEY = 'bg-rotate-order';
// When the background last moved on. Bookkeeping, not look: backup.js keeps it
// out of presets.
const BG_ROTATED_AT_KEY = 'bg-rotated-at';

const BG_DEFAULT_COLOR = '#16181d';
const BG_DEFAULT_GRADIENT = { from: '#1f1c2c', to: '#928dab', angle: 135 };

// ---------------------------
// Drawing
// ---------------------------
// The library item that is chosen, whether or not it is on screen: in colour
// or gradient mode it is remembered but not loaded, so a video nobody can see
// is not being downloaded and decoded behind a flat colour.
let currentBackground = null;
let currentBackgroundUrl = null;

function backgroundMode() {
    const mode = localStorage.getItem(BG_MODE_KEY);
    return mode === 'color' || mode === 'gradient' ? mode : 'media';
}

function savedGradient() {
    try {
        const saved = JSON.parse(localStorage.getItem(BG_GRADIENT_KEY) || 'null');
        if (saved && normalizeHex(String(saved.from)) && normalizeHex(String(saved.to))) {
            return { from: saved.from, to: saved.to, angle: Number(saved.angle) || 0 };
        }
    } catch { /* fall through to the default */ }
    return { ...BG_DEFAULT_GRADIENT };
}

function clearBackgroundMedia() {
    if (bgVideoEl.hasAttribute('src')) {
        bgVideoEl.removeAttribute('src');
        // Without load() the element keeps playing what it already fetched.
        bgVideoEl.load();
    }
    bgImageEl.removeAttribute('src');
    if (currentBackgroundUrl) {
        URL.revokeObjectURL(currentBackgroundUrl);
        currentBackgroundUrl = null;
    }
}

function drawBackgroundMedia() {
    const item = currentBackground;
    clearBackgroundMedia();
    if (!item) return;

    // An upload is the file itself; everything else is an address.
    const src = item.type === 'user'
        ? (currentBackgroundUrl = URL.createObjectURL(item.videoSrc))
        : item.videoSrc;

    const isImage = item.kind === 'image';
    document.body.dataset.bgKind = isImage ? 'image' : 'video';
    if (isImage) bgImageEl.src = src;
    else bgVideoEl.src = src;
}

// redraw is false for the pass that only brings the settings panel in step:
// the media is already on screen and loading it again would restart it.
function applyBackgroundMode(redraw = true) {
    const mode = backgroundMode();
    document.body.dataset.bgMode = mode;

    if (mode === 'media') {
        bgFillEl.style.background = '';
        if (redraw) drawBackgroundMedia();
    } else {
        clearBackgroundMedia();
        if (mode === 'color') {
            bgFillEl.style.background = localStorage.getItem(BG_COLOR_KEY) || BG_DEFAULT_COLOR;
        } else {
            const { from, to, angle } = savedGradient();
            bgFillEl.style.background = `linear-gradient(${angle}deg, ${from}, ${to})`;
        }
    }

    document.querySelectorAll('[data-bg-mode-btn]').forEach(button => {
        const on = button.dataset.bgModeBtn === mode;
        button.classList.toggle('selected', on);
        button.setAttribute('aria-pressed', String(on));
    });
}

function setBackgroundMode(mode) {
    if (mode === 'media') localStorage.removeItem(BG_MODE_KEY);
    else localStorage.setItem(BG_MODE_KEY, mode);
    applyBackgroundMode();
}

// Called by selectVideo in background-video.js for every change of library
// item, including the one at startup.
function showBackgroundMedia(item) {
    currentBackground = item;
    if (backgroundMode() === 'media') drawBackgroundMedia();
}

// ---------------------------
// Fit and position
// ---------------------------
function applyBackgroundFit() {
    document.body.style.setProperty('--bg-fit', localStorage.getItem(BG_FIT_KEY) || 'cover');
    document.body.style.setProperty('--bg-position', localStorage.getItem(BG_POSITION_KEY) || 'center');
}

function wireSelect(id, key, fallback, onChange) {
    const select = document.getElementById(id);
    if (!select) return;
    select.value = localStorage.getItem(key) || fallback;
    select.addEventListener('change', () => {
        if (select.value === fallback) localStorage.removeItem(key);
        else localStorage.setItem(key, select.value);
        onChange?.();
    });
}

// ---------------------------
// Rotation
// ---------------------------
const BG_ROTATE_INTERVALS = {
    off: 0,
    newtab: -1,
    '5m': 5 * 60e3,
    '30m': 30 * 60e3,
    '1h': 60 * 60e3,
    '1d': 24 * 60 * 60e3,
};

function rotationSetting() {
    const saved = localStorage.getItem(BG_ROTATE_KEY);
    return saved in BG_ROTATE_INTERVALS ? saved : 'off';
}

// Which library items take turns.
function rotationPool(items) {
    const pool = localStorage.getItem(BG_ROTATE_POOL_KEY) || 'mine';
    if (pool === 'all') return items;
    if (pool === 'presets') return items.filter(item => item.type === 'preset');
    if (pool === 'images') return items.filter(item => item.kind === 'image');
    // Everything the person added themselves: uploads and links.
    return items.filter(item => item.type !== 'preset');
}

function nextInRotation(items, currentId) {
    const pool = rotationPool(items);
    if (!pool.length) return null;
    // One item is not a rotation; leave whatever is chosen alone.
    if (pool.length === 1) return pool[0].id === currentId ? null : pool[0];

    if (localStorage.getItem(BG_ROTATE_ORDER_KEY) === 'order') {
        // Oldest first, the order they sit in the gallery.
        const ordered = [...pool].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
        const at = ordered.findIndex(item => item.id === currentId);
        return ordered[(at + 1) % ordered.length];
    }

    const others = pool.filter(item => item.id !== currentId);
    return others[Math.floor(Math.random() * others.length)];
}

// Whether it is time to move on. A new tab counts once per page load.
function rotationDue(atLoad) {
    const every = BG_ROTATE_INTERVALS[rotationSetting()];
    if (!every) return false;
    if (every < 0) return atLoad;
    return Date.now() - (Number(localStorage.getItem(BG_ROTATED_AT_KEY)) || 0) >= every;
}

// Asked by the startup sequence in background-video.js: the item to show
// instead of the saved one, or null to carry on as usual.
function pickRotatedBackground(items, currentId) {
    if (backgroundMode() !== 'media' || !rotationDue(true)) return null;
    const next = nextInRotation(items, currentId);
    if (next) localStorage.setItem(BG_ROTATED_AT_KEY, String(Date.now()));
    return next;
}

// A tab left open keeps time too. Checked once a minute, and only while it is
// the tab being looked at: a hidden tab changing its background is work nobody
// sees, and it would also move every other tab on, since the choice is shared.
setInterval(async () => {
    if (document.hidden || backgroundMode() !== 'media') return;
    if (BG_ROTATE_INTERVALS[rotationSetting()] <= 0 || !rotationDue(false)) return;

    const next = nextInRotation(await loadAllVideos(), await getSelectedVideoId());
    localStorage.setItem(BG_ROTATED_AT_KEY, String(Date.now()));
    if (next) await selectVideo(next);
}, 60e3);

// ---------------------------
// Settings
// ---------------------------
// A swatch and its hex field, wired the way the palette's are: either can be
// used, and each keeps the other in step.
function wireBackgroundColor(swatchId, hexId, read, write) {
    const swatch = document.getElementById(swatchId);
    const hex = document.getElementById(hexId);
    if (!swatch || !hex) return;

    swatch.value = read();
    hex.value = read();

    swatch.addEventListener('input', () => {
        hex.value = swatch.value;
        write(swatch.value);
    });
    hex.addEventListener('input', () => {
        const normalized = normalizeHex(hex.value);
        hex.classList.toggle('invalid', !normalized);
        if (!normalized) return;
        swatch.value = normalized;
        write(normalized);
    });
    hex.addEventListener('blur', () => {
        hex.value = normalizeHex(hex.value) || swatch.value;
        hex.classList.remove('invalid');
    });
}

// Runs once settings.js has defined normalizeHex and the colour pickers exist.
function setUpBackgroundModes() {
    applyBackgroundFit();
    applyBackgroundMode(false);

    wireBackgroundColor('bg-color-picker', 'bg-color-hex',
        () => localStorage.getItem(BG_COLOR_KEY) || BG_DEFAULT_COLOR,
        value => {
            localStorage.setItem(BG_COLOR_KEY, value);
            // Picking a colour is choosing it: no second click on "use".
            setBackgroundMode('color');
        });

    const writeGradient = change => {
        localStorage.setItem(BG_GRADIENT_KEY, JSON.stringify({ ...savedGradient(), ...change }));
        setBackgroundMode('gradient');
    };
    wireBackgroundColor('bg-gradient-from', 'bg-gradient-from-hex',
        () => savedGradient().from, value => writeGradient({ from: value }));
    wireBackgroundColor('bg-gradient-to', 'bg-gradient-to-hex',
        () => savedGradient().to, value => writeGradient({ to: value }));

    const angle = document.getElementById('bg-gradient-angle');
    if (angle) {
        const label = angle.parentElement.querySelector('.range-slider__value');
        angle.value = savedGradient().angle;
        label.textContent = angle.value;
        angle.addEventListener('input', () => {
            label.textContent = angle.value;
            writeGradient({ angle: Number(angle.value) });
        });
    }

    document.querySelectorAll('[data-bg-mode-btn]').forEach(button => {
        button.addEventListener('click', () => setBackgroundMode(button.dataset.bgModeBtn));
    });

    wireSelect('bg-fit-select', BG_FIT_KEY, 'cover', applyBackgroundFit);
    wireSelect('bg-position-select', BG_POSITION_KEY, 'center', applyBackgroundFit);
    wireSelect('bg-rotate-select', BG_ROTATE_KEY, 'off', () => {
        // Starts the clock from the moment it is switched on.
        localStorage.setItem(BG_ROTATED_AT_KEY, String(Date.now()));
    });
    wireSelect('bg-rotate-pool-select', BG_ROTATE_POOL_KEY, 'mine');
    wireSelect('bg-rotate-order-select', BG_ROTATE_ORDER_KEY, 'shuffle');
}

// The first paint cannot wait for DOMContentLoaded: without this a colour
// background would show a frame of nothing first.
document.body.dataset.bgMode = backgroundMode();
applyBackgroundFit();

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setUpBackgroundModes);
else setUpBackgroundModes();
