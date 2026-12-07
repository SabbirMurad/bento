// The quote widget: a line of your own text on the page.
//
// The colour is not handled here. Putting item-name="quote" on the settings
// pane and an input[type=color] inside it is enough for the shared picker in
// settings.js to drive --quote-text-color, the same way it does for the clock
// and the bookmarks. Only the text, the size and the weight are ours.

const QUOTE_TEXT_KEY = 'quote-text';
const QUOTE_SIZE_KEY = 'quote-font-size';
const QUOTE_WEIGHT_KEY = 'quote-font-weight';
const QUOTE_MAX_WIDTH_KEY = 'quote-max-width';
const QUOTE_LETTER_SPACING_KEY = 'quote-letter-spacing';
const QUOTE_FONT_KEY = 'quote-font-family';

const quoteWrapper = document.getElementById('quote-wrapper');
const quoteTextEl = document.getElementById('quote-text');
const quoteInput = document.getElementById('quote-input');
const quoteSizeSlider = document.getElementById('quote-size-slider');
const quoteWeightSlider = document.getElementById('quote-weight-slider');
const quoteMaxWidthSlider = document.getElementById('quote-max-width-slider');
const quoteLetterSpacingSlider = document.getElementById('quote-letter-spacing-slider');
const quoteFontSelect = document.getElementById('quote-font-select');

// ---------------------------
// Text
// ---------------------------
// What the box starts with before anyone has typed. Only a starting value:
// clearing it stores an empty string, which reads back as empty rather than
// falling through to this again.
const QUOTE_DEFAULT_TEXT = "Dont't try to calm the storm. The storm will pass, calm yourself.";

function readSingleQuote() {
    const saved = localStorage.getItem(QUOTE_TEXT_KEY);
    return saved === null ? QUOTE_DEFAULT_TEXT : saved;
}

// What is on the page right now: the one quote, or whichever of several has
// the turn. The console reads the quote back through this.
function readQuoteText() {
    if (quoteMode() !== 'multiple') return readSingleQuote();
    const list = readQuoteList();
    return list.length ? list[currentQuoteIndex(list)] : '';
}

// Drawing only. The two callers below decide when it is worth saving, which
// is what keeps a keystroke from writing to storage — and, through sync.js,
// to chrome.storage — on every character.
function drawQuote(text) {
    quoteTextEl.textContent = text;
    quoteWrapper.classList.toggle('quote-empty', text.trim() === '');
}

// The console's quote command comes through here, so a typed change and a
// change made in the panel take the same path and cannot disagree.
//
// It sets the one quote, so it also goes back to showing one: a line typed
// in the console that then did not appear would look like it had failed.
function setQuoteText(text) {
    const value = text == null ? '' : String(text);
    if (quoteInput) quoteInput.value = value;
    localStorage.setItem(QUOTE_TEXT_KEY, value);
    if (quoteMode() === 'multiple') setQuoteMode('single');
    else drawQuote(value);
    return value;
}

// ---------------------------
// Several quotes, taking turns
// ---------------------------
const QUOTE_MODE_KEY = 'quote-mode';
const QUOTE_LIST_KEY = 'quote-list';
const QUOTE_ORDER_KEY = 'quote-order';
const QUOTE_EVERY_KEY = 'quote-change-every';
const QUOTE_UNIT_KEY = 'quote-change-unit';
// Whose turn it is and when it started. Bookkeeping, not look: backup.js keeps
// both out of presets.
const QUOTE_INDEX_KEY = 'quote-current';
const QUOTE_CHANGED_AT_KEY = 'quote-changed-at';

// A list is something to read through in the panel, and every one of these is
// kept in localStorage.
const QUOTE_LIST_MAX = 50;
const QUOTE_LENGTH_MAX = 600;

const QUOTE_UNIT_MS = { s: 1000, m: 60e3, h: 60 * 60e3, d: 24 * 60 * 60e3 };

const quoteListEl = document.getElementById('quote-list');
const quoteAddBtn = document.getElementById('quote-add');
const quoteListStatus = document.getElementById('quote-list-status');
const quoteOrderSelect = document.getElementById('quote-order-select');
const quoteEveryInput = document.getElementById('quote-every-input');
const quoteUnitSelect = document.getElementById('quote-unit-select');

function quoteMode() {
    return localStorage.getItem(QUOTE_MODE_KEY) === 'multiple' ? 'multiple' : 'single';
}

// Every entry as it was typed, blanks included: this is what the panel edits.
function readQuoteEntries() {
    try {
        const saved = JSON.parse(localStorage.getItem(QUOTE_LIST_KEY) || '[]');
        if (Array.isArray(saved)) return saved.filter(entry => typeof entry === 'string').slice(0, QUOTE_LIST_MAX);
    } catch { /* not a list: start again with none */ }
    return [];
}

// The ones that can be shown. A row left empty in the panel is not a quote,
// and should not get a turn as a blank page.
function readQuoteList() {
    return readQuoteEntries().filter(entry => entry.trim() !== '');
}

function currentQuoteIndex(list) {
    const saved = Number(localStorage.getItem(QUOTE_INDEX_KEY));
    return Number.isInteger(saved) && saved >= 0 && saved < list.length ? saved : 0;
}

// How long each quote stays: 0 for "until the next new tab".
function quoteInterval() {
    const unit = localStorage.getItem(QUOTE_UNIT_KEY) || 'newtab';
    if (!(unit in QUOTE_UNIT_MS)) return 0;
    const every = Math.min(999, Math.max(1, Math.round(Number(localStorage.getItem(QUOTE_EVERY_KEY)) || 1)));
    return every * QUOTE_UNIT_MS[unit];
}

function nextQuoteIndex(list, current) {
    if (list.length < 2) return 0;
    if (localStorage.getItem(QUOTE_ORDER_KEY) === 'order') return (current + 1) % list.length;
    // Random, but never the one already showing: with a short list that
    // would read as the change not having happened.
    const other = Math.floor(Math.random() * (list.length - 1));
    return other >= current ? other + 1 : other;
}

function advanceQuote() {
    const list = readQuoteList();
    const next = nextQuoteIndex(list, currentQuoteIndex(list));
    localStorage.setItem(QUOTE_INDEX_KEY, String(next));
    localStorage.setItem(QUOTE_CHANGED_AT_KEY, String(Date.now()));
    return next;
}

// The words fade out, change and fade back, so a quote that changes while the
// page is being looked at does not jump.
let quoteFadeTimer;
function showQuote(text, animate) {
    clearTimeout(quoteFadeTimer);
    if (!animate || quoteTextEl.textContent === text) {
        quoteTextEl.classList.remove('quote-changing');
        drawQuote(text);
        return;
    }
    quoteTextEl.classList.add('quote-changing');
    quoteFadeTimer = setTimeout(() => {
        drawQuote(text);
        quoteTextEl.classList.remove('quote-changing');
    }, 450);
}

function refreshQuote(animate = false) {
    showQuote(readQuoteText(), animate);
}

// Runs once as the page loads. A new tab counts as a change when that is the
// setting, and a timed quote moves on if its time ran out while no tab was
// open to see it.
function startQuotes() {
    if (quoteMode() === 'multiple' && readQuoteList().length > 1) {
        const interval = quoteInterval();
        const since = Date.now() - (Number(localStorage.getItem(QUOTE_CHANGED_AT_KEY)) || 0);
        if (interval === 0 || since >= interval) advanceQuote();
    }
    refreshQuote();
}

// A tab left open keeps time. Only while it is the tab being looked at: the
// turn is shared between tabs, and a hidden one moving it on would change the
// quote in front of someone for no reason they can see.
setInterval(() => {
    if (document.hidden || quoteMode() !== 'multiple') return;
    const list = readQuoteList();
    const interval = quoteInterval();
    if (list.length < 2 || interval === 0) return;

    const since = Date.now() - (Number(localStorage.getItem(QUOTE_CHANGED_AT_KEY)) || 0);
    if (since >= interval) advanceQuote();
    // Also picks up a change another tab made.
    if (quoteTextEl.textContent !== readQuoteText() && !quoteTextEl.classList.contains('quote-changing')) {
        refreshQuote(true);
    }
}, 1000);

function showQuoteListStatus(message, isError = false) {
    if (!quoteListStatus) return;
    quoteListStatus.textContent = message;
    quoteListStatus.classList.toggle('error', isError);
}

function saveQuoteEntries(entries) {
    localStorage.setItem(QUOTE_LIST_KEY, JSON.stringify(entries));
    // The turn is an index into the list, so a list that changed under it is
    // read again from wherever that index now lands.
    refreshQuote();
}

function buildQuoteRow(text, index, entries) {
    const row = document.createElement('li');
    row.className = 'quote-row';

    const number = document.createElement('span');
    number.className = 'quote-row-number';
    number.textContent = index + 1;

    const field = document.createElement('textarea');
    field.rows = 2;
    field.maxLength = QUOTE_LENGTH_MAX;
    field.spellcheck = false;
    field.placeholder = 'A quote';
    field.value = text;
    field.setAttribute('aria-label', 'Quote ' + (index + 1));

    let saveTimer;
    field.addEventListener('input', () => {
        entries[index] = field.value;
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => saveQuoteEntries(entries), 400);
    });

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'quote-row-remove';
    remove.title = 'Remove this quote';
    remove.setAttribute('aria-label', 'Remove quote ' + (index + 1));
    remove.textContent = '\u00d7';
    remove.addEventListener('click', () => {
        clearTimeout(saveTimer);
        entries.splice(index, 1);
        saveQuoteEntries(entries);
        renderQuoteList();
    });

    row.append(number, field, remove);
    return row;
}

function renderQuoteList() {
    if (!quoteListEl) return;
    const entries = readQuoteEntries();
    quoteListEl.replaceChildren(...entries.map((text, index) => buildQuoteRow(text, index, entries)));
    if (quoteAddBtn) quoteAddBtn.disabled = entries.length >= QUOTE_LIST_MAX;
    showQuoteListStatus(entries.length >= QUOTE_LIST_MAX ? 'That is ' + QUOTE_LIST_MAX + ' quotes, which is the most the list holds.' : '');
}

function setQuoteMode(mode) {
    if (mode === 'multiple') {
        localStorage.setItem(QUOTE_MODE_KEY, 'multiple');
        // The quote already on the page becomes the first of the several,
        // rather than the list starting empty and the page going blank.
        if (!readQuoteEntries().length) {
            const single = readSingleQuote();
            localStorage.setItem(QUOTE_LIST_KEY, JSON.stringify(single.trim() ? [single] : ['']));
        }
        localStorage.setItem(QUOTE_CHANGED_AT_KEY, String(Date.now()));
    } else {
        localStorage.removeItem(QUOTE_MODE_KEY);
    }
    applyQuoteMode();
    refreshQuote();
}

// Brings the panel in step with the mode.
function applyQuoteMode() {
    const mode = quoteMode();
    document.querySelectorAll('[data-quote-mode-btn]').forEach(button => {
        const on = button.dataset.quoteModeBtn === mode;
        button.classList.toggle('selected', on);
        button.setAttribute('aria-pressed', String(on));
    });
    document.querySelectorAll('[data-quote-pane]').forEach(pane => {
        pane.hidden = pane.dataset.quotePane !== mode;
    });
    if (mode === 'multiple') renderQuoteList();
}

function applyQuoteUnit() {
    if (quoteEveryInput) quoteEveryInput.disabled = !(quoteUnitSelect.value in QUOTE_UNIT_MS);
}

document.querySelectorAll('[data-quote-mode-btn]').forEach(button => {
    button.addEventListener('click', () => setQuoteMode(button.dataset.quoteModeBtn));
});

if (quoteAddBtn) {
    quoteAddBtn.addEventListener('click', () => {
        const entries = readQuoteEntries();
        if (entries.length >= QUOTE_LIST_MAX) return;
        entries.push('');
        localStorage.setItem(QUOTE_LIST_KEY, JSON.stringify(entries));
        renderQuoteList();
        const fields = quoteListEl.querySelectorAll('textarea');
        fields[fields.length - 1].focus();
    });
}

if (quoteOrderSelect) {
    quoteOrderSelect.value = localStorage.getItem(QUOTE_ORDER_KEY) === 'order' ? 'order' : 'random';
    quoteOrderSelect.addEventListener('change', () => {
        if (quoteOrderSelect.value === 'order') localStorage.setItem(QUOTE_ORDER_KEY, 'order');
        else localStorage.removeItem(QUOTE_ORDER_KEY);
    });
}

if (quoteUnitSelect && quoteEveryInput) {
    const unit = localStorage.getItem(QUOTE_UNIT_KEY);
    quoteUnitSelect.value = unit in QUOTE_UNIT_MS ? unit : 'newtab';
    quoteEveryInput.value = Math.min(999, Math.max(1, Math.round(Number(localStorage.getItem(QUOTE_EVERY_KEY)) || 1)));
    applyQuoteUnit();

    // Either control starts the clock again, so a new interval is counted
    // from the moment it was chosen.
    const restart = () => localStorage.setItem(QUOTE_CHANGED_AT_KEY, String(Date.now()));

    quoteUnitSelect.addEventListener('change', () => {
        if (quoteUnitSelect.value === 'newtab') localStorage.removeItem(QUOTE_UNIT_KEY);
        else localStorage.setItem(QUOTE_UNIT_KEY, quoteUnitSelect.value);
        applyQuoteUnit();
        restart();
    });
    quoteEveryInput.addEventListener('change', () => {
        const every = Math.min(999, Math.max(1, Math.round(Number(quoteEveryInput.value) || 1)));
        quoteEveryInput.value = every;
        localStorage.setItem(QUOTE_EVERY_KEY, String(every));
        restart();
    });
}

applyQuoteMode();
startQuotes();
if (quoteInput) quoteInput.value = readSingleQuote();

if (quoteInput) {
    let saveTimer;
    quoteInput.addEventListener('input', () => {
        if (quoteMode() === 'single') drawQuote(quoteInput.value);
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => localStorage.setItem(QUOTE_TEXT_KEY, quoteInput.value), 400);
    });
}

// ---------------------------
// Size, weight and wrap width
// ---------------------------
// All three are the same shape: a range input, the number beside it, a CSS
// custom property and a storage key.
function quoteRangeControl(slider, key, property, unit) {
    if (!slider) return;

    const label = slider.parentElement.querySelector('.range-slider__value');

    function apply(value) {
        document.body.style.setProperty(property, value + unit);
        if (label) label.textContent = value;
    }

    const saved = localStorage.getItem(key);
    if (saved !== null) slider.value = saved;
    apply(slider.value);

    slider.addEventListener('input', () => apply(slider.value));
    // change rather than input for the write: dragging a slider fires input
    // for every pixel, and only where it comes to rest is worth storing.
    slider.addEventListener('change', () => localStorage.setItem(key, slider.value));
}

quoteRangeControl(quoteSizeSlider, QUOTE_SIZE_KEY, '--quote-font-size', 'px');
quoteRangeControl(quoteWeightSlider, QUOTE_WEIGHT_KEY, '--quote-font-weight', '');
quoteRangeControl(quoteLetterSpacingSlider, QUOTE_LETTER_SPACING_KEY, '--quote-letter-spacing', 'px');

// ---------------------------
// Max width
// ---------------------------
// Its own function rather than the generic range control above, so arrange
// mode's side handles can drive the same value the slider does — same
// reasoning as applySearchWidth in settings.js.
const QUOTE_WIDTH_MIN = 240;
const QUOTE_WIDTH_MAX = 1200;
const QUOTE_WIDTH_DEFAULT = 680;

// Read by arrange.js as the drag's starting extent.
let quoteMaxWidth = QUOTE_WIDTH_DEFAULT;

function applyQuoteMaxWidth(value) {
    const width = Number(value);
    const usable = value !== null && value !== '' && Number.isFinite(width);

    quoteMaxWidth = usable
        ? Math.round(Math.min(Math.max(width, QUOTE_WIDTH_MIN), QUOTE_WIDTH_MAX))
        : QUOTE_WIDTH_DEFAULT;

    if (quoteMaxWidthSlider) {
        quoteMaxWidthSlider.value = quoteMaxWidth;
        const label = quoteMaxWidthSlider.parentElement.querySelector('.range-slider__value');
        if (label) label.textContent = quoteMaxWidth;
    }
    document.body.style.setProperty('--quote-max-width', `${quoteMaxWidth}px`);

    return quoteMaxWidth;
}

applyQuoteMaxWidth(localStorage.getItem(QUOTE_MAX_WIDTH_KEY));

if (quoteMaxWidthSlider) {
    quoteMaxWidthSlider.addEventListener('input', () => {
        localStorage.setItem(QUOTE_MAX_WIDTH_KEY, applyQuoteMaxWidth(quoteMaxWidthSlider.value));
    });
}

// ---------------------------
// Font family
// ---------------------------
// A select rather than a slider, so it saves on change — there is no dragging
// to debounce, and every change is one the user meant.
if (quoteFontSelect) {
    const saved = localStorage.getItem(QUOTE_FONT_KEY);
    if (saved !== null) quoteFontSelect.value = saved;
    // Assigning a value the list no longer offers leaves the select showing
    // nothing at all, so an option that has since been dropped falls back to
    // the first one rather than to a blank row.
    if (!quoteFontSelect.value) quoteFontSelect.selectedIndex = 0;

    document.body.style.setProperty('--quote-font-family', quoteFontSelect.value);

    quoteFontSelect.addEventListener('change', () => {
        document.body.style.setProperty('--quote-font-family', quoteFontSelect.value);
        localStorage.setItem(QUOTE_FONT_KEY, quoteFontSelect.value);
    });
}
