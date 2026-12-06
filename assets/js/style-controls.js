// Style controls: the sliders that each drive one CSS variable, the named
// palettes, and the custom CSS box.
//
// Every slider here is described by its own markup rather than by a table in
// this file:
//
//   <input type="range" data-style-var="--glass-blur" data-unit="px" />
//
// writes the slider's value to that variable on <body>, with the unit after
// it, and keeps it in localStorage under the variable's name without the two
// dashes. data-scale multiplies first, for a 0-100 slider that drives a 0-1
// opacity. Adding a control is therefore one line of markup and one var() in a
// stylesheet, and the variable it writes is by construction one a person can
// also set by hand in the custom CSS box. The list at the bottom of that box
// is the documented set; treat those names as something presets and other
// people's CSS depend on, and do not rename them.

const styleSliders = document.querySelectorAll('input[data-style-var]');

function styleKey(slider) {
    return slider.dataset.styleVar.replace(/^--/, '');
}

function showStyleValue(slider) {
    const label = slider.parentElement.querySelector('.range-slider__value');
    if (label) label.textContent = slider.value;
}

function applyStyleSlider(slider) {
    const value = Number(slider.value) * Number(slider.dataset.scale || 1);
    // Rounded so 0.07 * 100 does not go out as 0.07000000000000001.
    document.body.style.setProperty(
        slider.dataset.styleVar, Math.round(value * 1000) / 1000 + (slider.dataset.unit || ''));
    showStyleValue(slider);
}

styleSliders.forEach(slider => {
    // What the markup ships with is the default, and is what Reset returns to.
    slider.dataset.default = slider.value;

    const saved = localStorage.getItem(styleKey(slider));
    if (saved !== null && saved !== '' && !Number.isNaN(Number(saved))) {
        slider.value = saved;
        applyStyleSlider(slider);
    }

    slider.addEventListener('input', () => {
        applyStyleSlider(slider);
        localStorage.setItem(styleKey(slider), slider.value);
    });
});

// A Reset button puts back every slider in the same block. Removing the
// property, not writing the default, is what hands the value back to the
// stylesheet, so a default that changes in a later version reaches everyone
// who never moved the slider.
document.querySelectorAll('[data-style-reset]').forEach(button => {
    button.addEventListener('click', () => {
        const scope = button.closest('.sub-pane, .item-wrapper');
        scope.querySelectorAll('input[data-style-var]').forEach(slider => {
            slider.value = slider.dataset.default;
            showStyleValue(slider);
            document.body.style.removeProperty(slider.dataset.styleVar);
            localStorage.removeItem(styleKey(slider));
        });
    });
});

// ---------------------------
// Todo panel side
// ---------------------------
const todoSideToggle = document.getElementById('todo-side-toggle');

if (todoSideToggle) {
    const right = localStorage.getItem('todo-panel-side') === 'right';
    document.body.classList.toggle('todo-panel-right', right);
    todoSideToggle.checked = right;

    todoSideToggle.addEventListener('change', () => {
        document.body.classList.toggle('todo-panel-right', todoSideToggle.checked);
        localStorage.setItem('todo-panel-side', todoSideToggle.checked ? 'right' : 'left');
    });
}

// ---------------------------
// Named palettes
// ---------------------------
// Each is the three palette colours and nothing else. Choosing one types the
// values into the three fields above it, so it goes through exactly the code a
// person typing them would, and the fields afterwards show what was applied.
const THEME_PALETTES = [
    { name: 'Bento', text: '#ffffff', accent: '#1abc9c', glass: '#99988b2e' },
    { name: 'Catppuccin', text: '#cdd6f4', accent: '#cba6f7', glass: '#1e1e2e99' },
    { name: 'Gruvbox', text: '#ebdbb2', accent: '#fabd2f', glass: '#28282899' },
    { name: 'Nord', text: '#eceff4', accent: '#88c0d0', glass: '#2e344099' },
    { name: 'Tokyo Night', text: '#c0caf5', accent: '#7aa2f7', glass: '#1a1b2699' },
    { name: 'Dracula', text: '#f8f8f2', accent: '#bd93f9', glass: '#282a3699' },
    { name: 'Rosé Pine', text: '#e0def4', accent: '#ebbcba', glass: '#19172499' },
    // The light one: dark text on pale glass, for a bright wallpaper.
    { name: 'Paper', text: '#1f2328', accent: '#0969da', glass: '#ffffffb3' },
];

const themeList = document.getElementById('theme-presets');

function typeInto(id, value) {
    const field = document.getElementById(id);
    if (!field) return;
    field.value = value;
    field.dispatchEvent(new Event('input', { bubbles: true }));
}

if (themeList) {
    THEME_PALETTES.forEach(palette => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'theme-chip';

        const dots = document.createElement('span');
        dots.className = 'theme-chip-dots';
        // The glass is drawn opaque in the dot: at its real alpha over the
        // dark settings panel every one of them would look the same grey.
        [palette.glass.slice(0, 7), palette.accent, palette.text].forEach(color => {
            const dot = document.createElement('i');
            dot.style.background = color;
            dots.append(dot);
        });

        const name = document.createElement('span');
        name.textContent = palette.name;

        chip.append(dots, name);
        chip.addEventListener('click', () => {
            typeInto('page-text-hex-input', palette.text);
            typeInto('accent-hex-input', palette.accent);
            typeInto('glass-hex-input', palette.glass);
        });

        themeList.append(chip);
    });
}

// ---------------------------
// Custom CSS
// ---------------------------
// Kept in localStorage like every other look setting, so an export and a
// saved preset carry it. It is a stylesheet and only that: the page's content
// security policy has no room for script, so nothing typed here can run code.
const CUSTOM_CSS_KEY = 'custom-css';
const CUSTOM_CSS_MAX = 20000;

const customCssSheet = document.createElement('style');
customCssSheet.id = 'custom-css';
customCssSheet.textContent = localStorage.getItem(CUSTOM_CSS_KEY) || '';
// Last in the head, so at equal specificity it wins over the page's own rules.
document.head.append(customCssSheet);

const customCssInput = document.getElementById('custom-css-input');
const customCssStatus = document.getElementById('custom-css-status');

if (customCssInput) {
    customCssInput.value = customCssSheet.textContent;
    customCssInput.maxLength = CUSTOM_CSS_MAX;

    let customCssTimer;

    customCssInput.addEventListener('input', () => {
        // Live, so the page behind the panel changes as you type.
        customCssSheet.textContent = customCssInput.value;

        clearTimeout(customCssTimer);
        customCssTimer = setTimeout(() => {
            if (customCssInput.value.trim()) localStorage.setItem(CUSTOM_CSS_KEY, customCssInput.value);
            else localStorage.removeItem(CUSTOM_CSS_KEY);
            if (customCssStatus) customCssStatus.textContent = 'Saved.';
        }, 600);
        if (customCssStatus) customCssStatus.textContent = '';
    });

    // Tab indents instead of leaving the box: this is a code field.
    customCssInput.addEventListener('keydown', event => {
        if (event.key !== 'Tab' || event.shiftKey) return;
        event.preventDefault();
        customCssInput.setRangeText('  ', customCssInput.selectionStart, customCssInput.selectionEnd, 'end');
        customCssInput.dispatchEvent(new Event('input'));
    });

    document.getElementById('custom-css-clear')?.addEventListener('click', () => {
        customCssInput.value = '';
        customCssInput.dispatchEvent(new Event('input'));
    });
}
