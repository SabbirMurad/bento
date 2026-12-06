// ---------------------------
// Sidebar open/close
// ---------------------------
const settingsOverlay = document.getElementById('settings-sidebar-overlay');
const settingsBtn = document.querySelector('#settings-btn');

// The settings button, the tabs, the align buttons and the clock style picker
// are divs, list items and images with click handlers: unreachable by keyboard
// and silent to a screen reader. They are styled as table cells and flex
// children, so giving them button semantics here is safer than swapping the
// elements and rebuilding the CSS around them.
function makeActivatable(el, role, label) {
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', role);
    if (label) el.setAttribute('aria-label', label);
}

// One delegated handler rather than a listener per control, so the position
// panels and anything else built at runtime are keyboard-operable without
// having to be wired up individually after they are generated.
document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;

    const control = e.target.closest('[role="button"][tabindex], [role="tab"][tabindex]');
    if (!control) return;

    e.preventDefault();
    control.click();
});

makeActivatable(settingsBtn, 'button', 'Settings');
settingsBtn.setAttribute('aria-expanded', 'false');

function openSettings() {
    settingsOverlay.classList.remove('hidden');
    settingsOverlay.classList.add('show');
    settingsBtn.setAttribute('aria-expanded', 'true');
}

settingsBtn.onclick = openSettings;

// Ctrl+S (Cmd+S on a Mac) opens settings from anywhere on the page. Chrome
// lets a page take this one, so preventDefault stops the Save Page dialog
// appearing behind the panel — and there is nothing on a new tab page worth
// saving anyway.
document.addEventListener('keydown', e => {
    // Which key this is lives in keys.js, where it can be changed.
    if (!matchesKey(e, 'settings')) return;

    e.preventDefault();

    // Both panels are fixed overlays at the same depth, so leaving the console
    // open would stack two sheets of translucent glass on top of each other.
    // Guarded because console.js loads after this file.
    if (typeof closeConsole === 'function') closeConsole();

    openSettings();
});

// Every path that closes the panel goes through here, so aria-expanded stays
// truthful and focus returns to the button that opened it instead of being
// dropped on the body.
function closeSettings({ restoreFocus = false } = {}) {
    if (!settingsOverlay.classList.contains('show')) return;
    settingsOverlay.classList.remove('show');
    settingsBtn.setAttribute('aria-expanded', 'false');
    setTimeout(() => settingsOverlay.classList.add('hidden'), 250);
    if (restoreFocus) settingsBtn.focus();
}

settingsOverlay.onclick = e => {
    if (e.target === settingsOverlay) closeSettings();
};

// ---------------------------
// Escape key closes settings
// ---------------------------
document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    closeSettings({ restoreFocus: true });
});

// ---------------------------
// Text Colors
// ---------------------------
// 8 digits (#rrggbbaa) is the colour picker's own alpha-carrying form — see
// colorpicker.js — so a hex typed or pasted here has to accept that shape
// too, not just the 6-digit one this predates.
function normalizeHex(val) {
    val = val.trim().replace(/^#/, '');
    if (val.length === 3) val = val[0] + val[0] + val[1] + val[1] + val[2] + val[2];
    return /^[0-9a-fA-F]{6}$/.test(val) || /^[0-9a-fA-F]{8}$/.test(val) ? '#' + val.toLowerCase() : null;
}

// One widget each. The palette's three swatches carry data-palette and are
// wired below instead: they drive page-wide variables rather than a single
// widget's, and the naming this loop does — pane called X drives
// --X-text-color — does not describe any of them. The glass one was in here
// before that attribute existed, quietly writing a --general-text-color that
// nothing has ever read, on top of the block that actually drives the glass.
let textColorPickers = document.querySelectorAll(
    '#settings-sidebar-overlay .item-wrapper .color-swatch:not([data-palette])');

for (let colorPicker of textColorPickers) {
    // Whichever pane the picker is in, however deep. This counted two parents
    // up until the Clock pane grew sub-tabs and put a div between the .item and
    // the wrapper: the name came back null, the picker wrote --null-text-color,
    // and the clock colour silently stopped changing. Nothing here should care
    // how the panes are laid out.
    let itemName = colorPicker.closest('[item-name]').getAttribute('item-name');
    let hexInput = colorPicker.parentElement.querySelector('.hex-input');

    let savedTextColor = localStorage.getItem(itemName + '-text-color');
    if (savedTextColor) {
        document.querySelector('body').style.setProperty('--' + itemName + '-text-color', savedTextColor);
    }

    // White unless the shipped layout wants otherwise, which the markup says
    // on the picker itself rather than through a table of ids over here.
    const initialColor = savedTextColor || colorPicker.dataset.default || '#ffffff';
    if (!savedTextColor && colorPicker.dataset.default) {
        document.querySelector('body').style.setProperty('--' + itemName + '-text-color', initialColor);
    }
    colorPicker.value = initialColor;
    if (hexInput) hexInput.value = initialColor;

    let textInputTimer;

    // Generated rather than written into all six panes, and only on show once
    // there is something for it to undo: a widget with no colour of its own is
    // already following the palette, and a button offering to do what has
    // already happened is just a question mark.
    const usePaletteBtn = document.createElement('button');
    usePaletteBtn.type = 'button';
    usePaletteBtn.className = 'settings-button use-palette';
    usePaletteBtn.textContent = 'Use palette';
    usePaletteBtn.hidden = !savedTextColor;
    colorPicker.closest('.color-input-group').after(usePaletteBtn);

    function applyColor(hex) {
        document.querySelector('body').style.setProperty('--' + itemName + '-text-color', hex);
        usePaletteBtn.hidden = false;
        clearTimeout(textInputTimer);
        textInputTimer = setTimeout(() => {
            localStorage.setItem(itemName + '-text-color', hex);
        }, 1000);
    }

    usePaletteBtn.addEventListener('click', () => {
        // The pending write too, or a colour picked a moment ago would land in
        // storage after this had taken it out and be back on the next load.
        clearTimeout(textInputTimer);
        localStorage.removeItem(itemName + '-text-color');
        document.body.style.removeProperty('--' + itemName + '-text-color');
        usePaletteBtn.hidden = true;

        // Whatever the widget resolves to now that it is following again, so
        // the swatch stops advertising a colour nothing on the page is using.
        const followed = getComputedStyle(document.body)
            .getPropertyValue('--' + itemName + '-text-color').trim();
        colorPicker.value = followed || '#ffffff';
        if (hexInput) hexInput.value = colorPicker.value;
    });

    colorPicker.addEventListener('input', () => {
        if (hexInput) hexInput.value = colorPicker.value;
        applyColor(colorPicker.value);
    });

    if (hexInput) {
        hexInput.addEventListener('input', () => {
            const hex = normalizeHex(hexInput.value);
            if (hex) {
                hexInput.classList.remove('invalid');
                colorPicker.value = hex;
                applyColor(hex);
            } else {
                hexInput.classList.add('invalid');
            }
        });

        hexInput.addEventListener('blur', () => {
            const hex = normalizeHex(hexInput.value);
            if (hex) {
                hexInput.value = hex;
                hexInput.classList.remove('invalid');
            } else {
                hexInput.value = colorPicker.value;
                hexInput.classList.remove('invalid');
            }
        });
    }
}

// ---------------------------
// The palette
// ---------------------------
// Two colours the whole page falls back to. The glass tint is the third and
// keeps its own block further down, which predates there being a palette to
// put it in.
//
// Nothing here has to reach the widgets: style.css declares each widget's
// colour as var(--page-text-color), so setting one property moves everything
// that has not been given a colour of its own.

// rgba() takes three numbers and cannot be handed a colour, so the accent goes
// out as a hex and again as bare channels for the translucent tints. An
// alpha-carrying #rrggbbaa is fine here: the extra byte is past what is read.
function hexChannels(hex) {
    const value = hex.replace('#', '');
    return [0, 2, 4].map(i => parseInt(value.slice(i, i + 2), 16)).join(', ');
}

const PALETTE_COLORS = [
    {
        swatch: 'page-text-color-picker',
        hex: 'page-text-hex-input',
        key: 'page-text-color',
        fallback: '#ffffff',
        apply: hex => document.body.style.setProperty('--page-text-color', hex),
    },
    {
        swatch: 'accent-color-picker',
        hex: 'accent-hex-input',
        key: 'accent-color',
        fallback: '#1abc9c',
        apply: hex => {
            document.body.style.setProperty('--accent-color', hex);
            document.body.style.setProperty('--accent-rgb', hexChannels(hex));
        },
    },
];

PALETTE_COLORS.forEach(({ swatch: swatchId, hex: hexId, key, fallback, apply }) => {
    const swatch = document.getElementById(swatchId);
    if (!swatch) return;
    const hexInput = document.getElementById(hexId);

    const saved = localStorage.getItem(key) || fallback;
    apply(saved);
    swatch.value = saved;
    if (hexInput) hexInput.value = saved;

    let saveTimer;

    function set(value) {
        apply(value);
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => localStorage.setItem(key, value), 1000);
    }

    swatch.addEventListener('input', () => {
        if (hexInput) hexInput.value = swatch.value;
        set(swatch.value);
    });

    if (!hexInput) return;

    hexInput.addEventListener('input', () => {
        const normalized = normalizeHex(hexInput.value);
        hexInput.classList.toggle('invalid', !normalized);
        if (!normalized) return;

        swatch.value = normalized;
        set(normalized);
    });

    hexInput.addEventListener('blur', () => {
        const normalized = normalizeHex(hexInput.value);
        hexInput.value = normalized || swatch.value;
        hexInput.classList.remove('invalid');
    });
});

// Every position panel is the same six buttons and four inputs; only the
// widget it drives differs, and that is on the element as content-id. So the
// markup is written once here instead of copied into each settings tab. This
// has to run before the controls below go looking for those pieces.
const POSITION_AXES = [
    {
        values: ['left', 'horizontal-center', 'right'],
        icons: ['align-left', 'align-center-horizontal', 'align-right'],
        labels: ['L', 'R'],
    },
    {
        values: ['top', 'vertical-center', 'bottom'],
        icons: ['align-top', 'align-center-vertical', 'align-bottom'],
        labels: ['T', 'B'],
    },
];

document.querySelectorAll('#settings-sidebar .item.position').forEach(panel => {
    panel.innerHTML = '<p>Position</p>' + POSITION_AXES.map(axis => `
        <div class="position-axis-row">
            <div class="align-btn-group">
                ${axis.values.map((value, i) =>
                    `<div class="icon" data-value="${value}" role="button" tabindex="0" aria-pressed="false" aria-label="Align ${value.replace('-', ' ')}"><img src="/assets/icon/${axis.icons[i]}.svg" alt=""></div>`
                ).join('')}
            </div>
            <div class="pos-inputs">
                <div class="pos-input-field">
                    <label>${axis.labels[0]}</label>
                    <input type="number" side-type="${axis.values[0]}" disabled>
                </div>
                <div class="pos-input-field">
                    <label>${axis.labels[1]}</label>
                    <input type="number" side-type="${axis.values[2]}" disabled>
                </div>
                <span class="px-unit">px</span>
            </div>
        </div>`).join('');
});

// ---------------------------
// Positions are percentages
// ---------------------------
// A widget is stored as a percentage of the box it is measured in, not as a
// pixel offset, so it keeps its place as the window on this machine changes
// size. That is as far as it goes: the widgets themselves are a fixed size, so
// a percentage does not make a layout fit a different screen, which is why
// sync.js leaves positions on the machine they were arranged on. A backup or a
// setup can still carry one to another window, where it will want a nudge.
//
// The element gets the percentage in its inline style, rather than a pixel
// figure worked out from it here, so the browser re-resolves it while the
// window is being resized instead of waiting for the next load.
//
// The number boxes stay in pixels. That is the unit anyone nudging a widget by
// hand is thinking in, and it is what the drag hands over — percentages are the
// storage form, not the interface.

// The box a percentage resolves against: the padding box of the nearest
// positioned ancestor, which is what the browser measures the value we write
// against. That is #foreground for most widgets and <body> for the three that
// sit outside it, and both are exactly viewport-sized — so this agrees with
// arrange.js's window.inner* arithmetic today, and asking the element is what
// keeps it agreeing if either of those ever stops being true. A widget that is
// switched off has no offsetParent to ask, hence the fallback.
function positionBasis(el) {
    const box = el.offsetParent;
    return {
        width: box ? box.clientWidth : window.innerWidth,
        height: box ? box.clientHeight : window.innerHeight,
    };
}

// Three decimals is a tenth of a pixel across a 4K screen — past the point
// anyone can see, and short enough to keep float noise out of what is stored.
function toPercent(px, basis) {
    if (!basis) return '0%';
    return `${Math.round((px / basis) * 100000) / 1000}%`;
}

function fromPercent(value, basis) {
    return (parseFloat(value) / 100) * basis;
}

// Converts a position saved before any of this existed. Everything written by
// an earlier version is in pixels, and so is every bundled preset and every
// backup file exported until now — so this runs when a position is read rather
// than as a one-off sweep at startup, which would catch the first and miss the
// other two. Recognising the old form is just the unit: a pixel value cannot
// have got a % on the end by itself.
//
// The pixels are read against the window they are found in. Nothing recorded
// the screen they were set on, so this takes the one in front of you for it —
// right on the machine that arranged them, which is where an upgrade converts
// them, and the closest thing to right anywhere else.
function convertStoredPixels(pos, basis) {
    let converted = false;

    ['left', 'right', 'top', 'bottom'].forEach(side => {
        const value = pos[side];
        if (!value || value === 'unset' || value.endsWith('%')) return;

        const axis = side === 'left' || side === 'right' ? basis.width : basis.height;
        pos[side] = toPercent(parseFloat(value) || 0, axis);
        converted = true;
    });

    return converted;
}

// contentId -> { element, place() }. arrange.js drags a widget around the page
// and calls place() so these controls and localStorage end up agreeing with
// wherever it was dropped.
const widgetPositionControls = new Map();

// Walks the position panels themselves rather than one per settings tab. A
// tab that drives two widgets — the Buttons tab does — needs two of these, and
// looking for one inside each tab could only ever find the first.
document.querySelectorAll('#settings-sidebar .item.position').forEach(positionControlWrapper => {
    const positionIcons = positionControlWrapper.querySelectorAll('.icon');
    const leftTextInput = positionControlWrapper.querySelector('input[side-type="left"]');
    const rightTextInput = positionControlWrapper.querySelector('input[side-type="right"]');
    const topTextInput = positionControlWrapper.querySelector('input[side-type="top"]');
    const bottomTextInput = positionControlWrapper.querySelector('input[side-type="bottom"]');

    let inputDelayTimer;

    let contentId = positionControlWrapper.getAttribute('content-id');
    const actualContentWrapper = document.getElementById(contentId);


    function savePosition() {
        let pos = {
            horizontal: actualContentWrapper.classList.contains('horizontal-center') ? 'horizontal-center' : null,
            vertical: actualContentWrapper.classList.contains('vertical-center') ? 'vertical-center' : null,
            left: actualContentWrapper.style.left,
            right: actualContentWrapper.style.right,
            top: actualContentWrapper.style.top,
            bottom: actualContentWrapper.style.bottom,
        };

        if (!pos.horizontal) {
            pos.horizontal = pos.left !== 'unset' && pos.left !== '' ? 'left' : 'right';
        }
        if (!pos.vertical) {
            pos.vertical = pos.top !== 'unset' && pos.top !== '' ? 'top' : 'bottom';
        }

        // Pixel copies of the two number boxes. Nothing here reads them any
        // more — loadPosition works the boxes out from the percentages above.
        // They are still written because an install still on the pixel version
        // reads them if it is handed a backup made here: it takes the
        // percentage for the inline style, which CSS resolves perfectly well,
        // and these for its number boxes. Droppable once no one is running a
        // version that predates this.
        pos.leftVal = leftTextInput.value;
        pos.rightVal = rightTextInput.value;
        pos.topVal = topTextInput.value;
        pos.bottomVal = bottomTextInput.value;

        localStorage.setItem(contentId + '-position', JSON.stringify(pos));
    }

    function setActiveIcon(value) {
        const icon = positionControlWrapper.querySelector(`.icon[data-value="${value}"]`);
        if (!icon) return;
        const group = icon.closest('.align-btn-group');
        if (group) {
            group.querySelectorAll('.icon').forEach(i => {
                i.classList.remove('active');
                i.setAttribute('aria-pressed', 'false');
            });
            icon.classList.add('active');
            icon.setAttribute('aria-pressed', 'true');
        }
    }

    function loadPosition() {
        let saved = localStorage.getItem(contentId + '-position');

        if (!saved) {
            // Which edge the widget's own CSS anchors it to, declared in the
            // markup. It cannot be read off the element: an absolutely
            // positioned box resolves left and top to pixels even when the
            // stylesheet only ever set right and bottom.
            const hDefault = actualContentWrapper.classList.contains('horizontal-center')
                ? 'horizontal-center'
                : positionControlWrapper.getAttribute('default-horizontal') || 'left';
            const vDefault = actualContentWrapper.classList.contains('vertical-center')
                ? 'vertical-center'
                : positionControlWrapper.getAttribute('default-vertical') || 'bottom';

            setActiveIcon(hDefault);
            setActiveIcon(vDefault);
            return;
        }

        let pos = JSON.parse(saved);

        const basis = positionBasis(actualContentWrapper);

        if (convertStoredPixels(pos, basis)) {
            // Written straight back, so the converted form is what the next
            // export carries. Left unwritten,
            // the pixels would sit there being re-read against whatever window
            // happened to be open — which is the whole problem, one load later.
            localStorage.setItem(contentId + '-position', JSON.stringify(pos));
        }

        // What the number boxes show: the stored percentage, in the pixels it
        // comes to on this screen. Worked out rather than read back, because a
        // pixel figure saved on one screen is the wrong number on the next.
        const shownPx = (value, axis) => String(Math.round(fromPercent(value || '0', axis)));

        if (pos.horizontal === 'horizontal-center') {
            actualContentWrapper.style.left = 'unset';
            actualContentWrapper.style.right = 'unset';
            actualContentWrapper.classList.add('horizontal-center');
            leftTextInput.setAttribute('disabled', true);
            rightTextInput.setAttribute('disabled', true);
        } else if (pos.horizontal === 'left') {
            actualContentWrapper.classList.remove('horizontal-center');
            actualContentWrapper.style.right = 'unset';
            actualContentWrapper.style.left = pos.left || '0';
            leftTextInput.value = shownPx(pos.left, basis.width);
            leftTextInput.removeAttribute('disabled');
            rightTextInput.setAttribute('disabled', true);
        } else if (pos.horizontal === 'right') {
            actualContentWrapper.classList.remove('horizontal-center');
            actualContentWrapper.style.left = 'unset';
            actualContentWrapper.style.right = pos.right || '0';
            rightTextInput.value = shownPx(pos.right, basis.width);
            rightTextInput.removeAttribute('disabled');
            leftTextInput.setAttribute('disabled', true);
        }

        if (pos.vertical === 'vertical-center') {
            actualContentWrapper.style.top = 'unset';
            actualContentWrapper.style.bottom = 'unset';
            actualContentWrapper.classList.add('vertical-center');
            topTextInput.setAttribute('disabled', true);
            bottomTextInput.setAttribute('disabled', true);
        } else if (pos.vertical === 'top') {
            actualContentWrapper.classList.remove('vertical-center');
            actualContentWrapper.style.bottom = 'unset';
            actualContentWrapper.style.top = pos.top || '0';
            topTextInput.value = shownPx(pos.top, basis.height);
            topTextInput.removeAttribute('disabled');
            bottomTextInput.setAttribute('disabled', true);
        } else if (pos.vertical === 'bottom') {
            actualContentWrapper.classList.remove('vertical-center');
            actualContentWrapper.style.top = 'unset';
            actualContentWrapper.style.bottom = pos.bottom || '0';
            bottomTextInput.value = shownPx(pos.bottom, basis.height);
            bottomTextInput.removeAttribute('disabled');
            topTextInput.setAttribute('disabled', true);
        }

        setActiveIcon(pos.horizontal);
        setActiveIcon(pos.vertical);
    }

    loadPosition();

    [leftTextInput, rightTextInput, topTextInput, bottomTextInput].forEach(textInput => {
        textInput.addEventListener('input', (e) => {
            let side = textInput.getAttribute('side-type');
            let val = textInput.value;

            clearTimeout(inputDelayTimer);

            inputDelayTimer = setTimeout(() => {
                const basis = positionBasis(actualContentWrapper);
                const axis = side === 'left' || side === 'right' ? basis.width : basis.height;

                actualContentWrapper.style.setProperty(side, toPercent(parseFloat(val) || 0, axis));
                savePosition();
            }, 500);
        });
    })

    // One place that moves a widget on an axis and leaves the align buttons,
    // the number inputs and the element itself all saying the same thing.
    // Both the buttons and the on-page drag go through here.
    function setAxis(value, px) {
        const horizontal = value === 'left' || value === 'right' || value === 'horizontal-center';
        const centre = horizontal ? 'horizontal-center' : 'vertical-center';
        const [nearInput, farInput] = horizontal
            ? (value === 'left' ? [leftTextInput, rightTextInput] : [rightTextInput, leftTextInput])
            : (value === 'top' ? [topTextInput, bottomTextInput] : [bottomTextInput, topTextInput]);

        setActiveIcon(value);

        if (value === centre) {
            const [a, b] = horizontal ? ['left', 'right'] : ['top', 'bottom'];
            actualContentWrapper.style[a] = 'unset';
            actualContentWrapper.style[b] = 'unset';
            actualContentWrapper.classList.add(centre);

            (horizontal ? [leftTextInput, rightTextInput] : [topTextInput, bottomTextInput])
                .forEach(input => {
                    input.value = '';
                    input.setAttribute('disabled', true);
                });
            return;
        }

        const opposite = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' }[value];
        // Pixels in — from an align button or the end of a drag — and a
        // percentage out. Typing in a number box is the one route that does not
        // come through here, and it converts the same way on its own.
        const basis = positionBasis(actualContentWrapper);
        const offset = Math.round(px);

        actualContentWrapper.classList.remove(centre);
        actualContentWrapper.style[value] = toPercent(
            offset, horizontal ? basis.width : basis.height);
        actualContentWrapper.style[opposite] = 'unset';

        nearInput.value = offset;
        nearInput.removeAttribute('disabled');
        farInput.value = '';
        farInput.setAttribute('disabled', true);
    }

    positionIcons.forEach(icon => {
        icon.addEventListener('click', (e) => {
            setAxis(e.currentTarget.getAttribute('data-value'), 0);
            savePosition();
        });
    });

    widgetPositionControls.set(contentId, {
        element: actualContentWrapper,
        place(horizontal, horizontalPx, vertical, verticalPx) {
            setAxis(horizontal, horizontalPx);
            setAxis(vertical, verticalPx);
            savePosition();
        },
    });
});

// Clock style changer
const clockStyleWrapper = document.querySelector('#clock-settings-wrapper .clock-style-wrapper');
const clockStyles = clockStyleWrapper.querySelectorAll('img');

const DEFAULT_CLOCK_STYLE = 'clock-v4';

clockStyleWrapper.setAttribute('role', 'group');
clockStyleWrapper.setAttribute('aria-label', 'Clock style');
clockStyles.forEach(style => makeActivatable(style, 'button', style.getAttribute('alt') || 'Clock style'));

function applyClockStyle(clockName) {
    document.querySelectorAll('#clock-position-wrapper .clock-item').forEach(clock => {
        clock.style.display = clock.classList.contains(clockName) ? 'flex' : 'none';
    });

    clockStyles.forEach(style => {
        const selected = style.getAttribute('clock-name') === clockName;
        style.classList.toggle('selected', selected);
        style.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });

    // clock.js only draws the face on screen, so tell it which that is. It
    // loads after this file, and this runs once at parse time before it
    // exists — that first call is covered by clock.js reading the same key.
    if (typeof setActiveClockFace === 'function') setActiveClockFace(clockName);
}

clockStyles.forEach(style => {
    style.addEventListener('click', () => {
        const clockName = style.getAttribute('clock-name');
        localStorage.setItem('clock-style', clockName);
        applyClockStyle(clockName);
    });
})

applyClockStyle(localStorage.getItem('clock-style') || DEFAULT_CLOCK_STYLE);

// Clock scale
//
// The faces are drawn at fixed pixel sizes, and which of them is legible from
// across a room — or small enough to sit under a quote — is not something one
// set of numbers can answer. This is the one control that covers all eleven.
const CLOCK_SCALE_MIN = 0.2;
const CLOCK_SCALE_MAX = 3;
const DEFAULT_CLOCK_SCALE = 1;

const clockPositionWrapper = document.getElementById('clock-position-wrapper');
const clockScaleSlider = document.getElementById('clock-scale-slider');
const clockScaleValue = clockScaleSlider.parentElement.querySelector('.range-slider__value');

// arrange.js reads this to step the scale up and down from the current value.
let clockScale = DEFAULT_CLOCK_SCALE;

function clampClockScale(value) {
    const scale = Number(value);

    // Covers a key that was never written and one holding something
    // unparseable: Number turns null and '' into 0, which is not a scale
    // either.
    if (!Number.isFinite(scale) || scale <= 0) return DEFAULT_CLOCK_SCALE;

    // Two decimals because arrange mode steps by a proportion of the current
    // value rather than by a fixed amount, and 1.157625 has nowhere to show.
    return Math.round(Math.min(Math.max(scale, CLOCK_SCALE_MIN), CLOCK_SCALE_MAX) * 100) / 100;
}

// Sets the scale and brings the slider and its readout along, wherever the
// change came from. Saving is left to the caller so that the value restored on
// load is not written straight back.
function applyClockScale(value) {
    clockScale = clampClockScale(value);

    clockPositionWrapper.style.setProperty('--clock-scale', clockScale);
    clockScaleSlider.value = clockScale;
    clockScaleValue.textContent = clockScale;

    return clockScale;
}

clockScaleSlider.addEventListener('input', () => {
    localStorage.setItem('clock-scale', applyClockScale(clockScaleSlider.value));
});

applyClockScale(localStorage.getItem('clock-scale'));

const settingTabIcons = document.querySelectorAll('#settings-sidebar .tabs li');

document.querySelector('#settings-sidebar .tabs').setAttribute('role', 'tablist');

settingTabIcons.forEach(tab => {
    makeActivatable(tab, 'tab');
    tab.setAttribute('aria-selected', tab.classList.contains('active') ? 'true' : 'false');
});

settingTabIcons.forEach(icon => {
    icon.addEventListener('click', (e) => {
        let preSelectedTab = document.querySelector('#settings-sidebar .tabs li.active');

        if (e.currentTarget === preSelectedTab) {
            return;
        }

        preSelectedTab.classList.remove('active');
        preSelectedTab.setAttribute('aria-selected', 'false');
        e.currentTarget.classList.add('active');
        e.currentTarget.setAttribute('aria-selected', 'true');

        let tabName = e.currentTarget.getAttribute('setting-btn');
        let allItems = document.querySelectorAll('#settings-sidebar .item-wrapper');


        allItems.forEach(item => {
            if (item.getAttribute('item-name') === tabName) {
                item.style.display = 'flex';
            }
            else {
                item.style.display = 'none';
            }
        });
    });
})

// ---------------------------
// Pane sub-tabs — Background's Presets/Uploaded videos/Added links/Other
// settings, Clock's Style/Other settings, and any pane that later outgrows a
// single screen. Same active/hover pattern as the sidebar tabs above, scoped
// per pane: each .item-wrapper carries its own independent .sub-tabs group,
// found via closest() rather than a hardcoded pane id, so two panes with sub-
// tabs never fight over which one is active.
// ---------------------------
const subTabButtons = document.querySelectorAll('#settings-sidebar .sub-tabs > li');

subTabButtons.forEach(tab => {
    makeActivatable(tab, 'tab');
    tab.setAttribute('aria-selected', tab.classList.contains('active') ? 'true' : 'false');
});

subTabButtons.forEach(tab => {
    tab.addEventListener('click', () => {
        const group = tab.closest('.item-wrapper');
        const preSelectedTab = group.querySelector('.sub-tabs > li.active');

        if (tab === preSelectedTab) return;

        preSelectedTab.classList.remove('active');
        preSelectedTab.setAttribute('aria-selected', 'false');
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');

        const paneName = tab.getAttribute('sub-tab-btn');
        group.querySelectorAll('.sub-pane').forEach(pane => {
            pane.classList.toggle('active', pane.getAttribute('sub-pane') === paneName);
        });
    });
});

// ---------------------------
// Glass color picker
// ---------------------------
;(function () {
    const glassColorPicker = document.getElementById('glass-color-picker');
    const glassHexInput = document.getElementById('glass-hex-input');

    // Kept 8-digit everywhere here — in storage and on the swatch — so a
    // bare 6-digit value can only ever mean "saved before this picker had
    // an alpha channel", handled once below, never "just chosen as fully
    // opaque" (cpToHex in colorpicker.js hands back 6 digits for that case,
    // same as it does for every other swatch, since alpha 1 needs none).
    function ensureAlpha(hex) {
        return /^#[0-9a-fA-F]{6}$/.test(hex) ? hex + 'ff' : hex;
    }

    // The colour is applied exactly as stored — no more fixed 18%. That was
    // always what --glass-bg-color needed to be an alpha-carrying colour in
    // the first place; hexToRgba only existed because the picker underneath
    // it had no way to say what the alpha should be.
    function applyGlassColor(hex) {
        document.body.style.setProperty('--glass-bg-color', hex);
    }

    let savedGlassColor = localStorage.getItem('glass-color');
    if (savedGlassColor && /^#[0-9a-fA-F]{6}$/.test(savedGlassColor)) {
        // Migrated once: this shape only ever came from before the picker
        // could carry alpha, when 18% was hardcoded regardless of what was
        // stored — read back the same way rather than suddenly opaque.
        savedGlassColor += '2e';
        localStorage.setItem('glass-color', savedGlassColor);
    }
    savedGlassColor = savedGlassColor || '#99988b2e';

    glassColorPicker.value = savedGlassColor;
    glassHexInput.value = savedGlassColor;
    applyGlassColor(savedGlassColor);

    let glassColorTimer;

    glassColorPicker.addEventListener('input', () => {
        const hex = ensureAlpha(glassColorPicker.value);
        glassColorPicker.value = hex;
        glassHexInput.value = hex;
        applyGlassColor(hex);
        clearTimeout(glassColorTimer);
        glassColorTimer = setTimeout(() => localStorage.setItem('glass-color', hex), 1000);
    });

    glassHexInput.addEventListener('input', () => {
        const normalized = normalizeHex(glassHexInput.value);
        if (normalized) {
            const hex = ensureAlpha(normalized);
            glassHexInput.classList.remove('invalid');
            glassColorPicker.value = hex;
            applyGlassColor(hex);
            clearTimeout(glassColorTimer);
            glassColorTimer = setTimeout(() => localStorage.setItem('glass-color', hex), 1000);
        } else {
            glassHexInput.classList.add('invalid');
        }
    });

    glassHexInput.addEventListener('blur', () => {
        const normalized = normalizeHex(glassHexInput.value);
        if (normalized) {
            glassHexInput.value = ensureAlpha(normalized);
            glassHexInput.classList.remove('invalid');
        } else {
            glassHexInput.value = glassColorPicker.value;
            glassHexInput.classList.remove('invalid');
        }
    });
})();

// ---------------------------
// Widget visibility
//
// A widget becomes hideable by putting data-widget-toggle="<id of the
// element to hide>" on its checkbox. Adding one is a line of markup, not
// another block of code down here.
// ---------------------------
const WIDGET_VISIBILITY_PREFIX = 'widget-visible:';

// The search bar had its own key before this was generalised.
const LEGACY_VISIBILITY_KEYS = { 'search-wrapper': 'search-visible' };

function widgetVisibilityKey(targetId) {
    return WIDGET_VISIBILITY_PREFIX + targetId;
}

function readWidgetVisibility(targetId, defaultVisible = true) {
    const key = widgetVisibilityKey(targetId);
    const legacyKey = LEGACY_VISIBILITY_KEYS[targetId];

    if (legacyKey && localStorage.getItem(key) === null) {
        const saved = localStorage.getItem(legacyKey);
        if (saved !== null) {
            localStorage.setItem(key, saved);
        }
        localStorage.removeItem(legacyKey);
    }

    const saved = localStorage.getItem(key);
    // Nothing stored means nobody has touched this toggle, so the shipped
    // default stands — on for everything except the quote, which starts off.
    if (saved === null) return defaultVisible;
    return saved !== 'false';
}

document.querySelectorAll('[data-widget-toggle]').forEach(input => {
    const targetId = input.dataset.widgetToggle;
    const target = document.getElementById(targetId);
    if (!target) return;

    function apply(visible) {
        target.classList.toggle('widget-hidden', !visible);
        input.checked = visible;
    }

    // data-default-hidden on the checkbox is how a widget says it ships off.
    apply(readWidgetVisibility(targetId, !('defaultHidden' in input.dataset)));

    input.addEventListener('change', () => {
        localStorage.setItem(widgetVisibilityKey(targetId), input.checked);
        apply(input.checked);
    });
});

const searchWrapper = document.getElementById('search-wrapper');
const searchInput = searchWrapper.querySelector('input');

// Ctrl+/ (Cmd+/ on a Mac) focuses the search bar from anywhere on the page —
// same modifier pattern as Ctrl+S for settings and Ctrl+K for the console.
document.addEventListener('keydown', e => {
    // Which key this is lives in keys.js, where it can be changed.
    if (!matchesKey(e, 'search')) return;

    e.preventDefault();
    searchInput.focus();
});

// ---------------------------
// Shortcuts layout toggle (horizontal / vertical)
// ---------------------------
const shortcutsLayoutWrapper = document.getElementById('shortcuts-wrapper');
const shortcutLayoutToggle = document.getElementById('shortcut-layout-toggle');

// Vertical is the shipped default, so the test is for the setting having been
// turned off rather than for it having been turned on. The wrapper already
// carries .vertical from the markup; this only has to take it away again.
const verticalShortcuts = (localStorage.getItem('shortcuts-layout') || 'vertical') === 'vertical';
shortcutsLayoutWrapper.classList.toggle('vertical', verticalShortcuts);
shortcutLayoutToggle.checked = verticalShortcuts;

shortcutLayoutToggle.addEventListener('change', () => {
    const vertical = shortcutLayoutToggle.checked;
    shortcutsLayoutWrapper.classList.toggle('vertical', vertical);
    localStorage.setItem('shortcuts-layout', vertical ? 'vertical' : 'horizontal');
});

// The shape of the card behind each icon — six of them where there used to be
// one Icon Background switch. The class goes on the wrapper, which survives the
// rewrites loadShortcuts does to its children; see the note in shortcuts.css.
const SHORTCUT_CONTAINER_STYLES = [
    'glass', 'rounded', 'circle', 'square',
    'diamond', 'hexagon', 'leaf', 'blob', 'notch',
    'outline', 'none',
];
const SHORTCUT_CONTAINER_KEY = 'shortcuts-container-style';

const shortcutStyleOptions = document.querySelectorAll('#shortcut-settings-wrapper .shortcut-style');

// What the old switch meant, for anyone upgrading: off was the bare icons, on
// was the glass tile. Read only when the new key has nothing to say, and the
// old key is left where it is rather than retired here — sync.js sweeps
// RETIRED_KEYS before this file ever runs, so retiring it would take it away
// before this could read it. It can go in a version where nobody is coming
// from one that wrote it.
function savedShortcutContainer() {
    const saved = localStorage.getItem(SHORTCUT_CONTAINER_KEY);
    if (SHORTCUT_CONTAINER_STYLES.includes(saved)) return saved;

    return localStorage.getItem('shortcuts-icon-card') === 'off' ? 'none' : 'glass';
}

function applyShortcutContainer(style) {
    SHORTCUT_CONTAINER_STYLES.forEach(name =>
        shortcutsLayoutWrapper.classList.toggle('container-' + name, name === style));

    shortcutStyleOptions.forEach(option => {
        const chosen = option.dataset.containerStyle === style;
        option.classList.toggle('selected', chosen);
        option.setAttribute('aria-pressed', String(chosen));
    });
}

shortcutStyleOptions.forEach(option => {
    makeActivatable(option, 'button', option.querySelector('p').textContent);
    option.addEventListener('click', () => {
        applyShortcutContainer(option.dataset.containerStyle);
        localStorage.setItem(SHORTCUT_CONTAINER_KEY, option.dataset.containerStyle);
    });
});

applyShortcutContainer(savedShortcutContainer());

// Colour is what ships, so unlike the two above this one is read the other way
// round — the saved value has to say 'on' for anything to change.
const shortcutMonoToggle = document.getElementById('shortcut-mono-toggle');

const shortcutMono = localStorage.getItem('shortcuts-icon-mono') === 'on';
shortcutsLayoutWrapper.classList.toggle('mono', shortcutMono);
shortcutMonoToggle.checked = shortcutMono;

shortcutMonoToggle.addEventListener('change', () => {
    const on = shortcutMonoToggle.checked;
    shortcutsLayoutWrapper.classList.toggle('mono', on);
    localStorage.setItem('shortcuts-icon-mono', on ? 'on' : 'off');
});

// ---------------------------
// Shortcuts spacing control
// ---------------------------
const shortcutGapSlider = document.getElementById('shortcut-gap-slider');

function applyShortcutGap(gap) {
    shortcutsLayoutWrapper.style.gap = gap + 'px';
    // Groups lay their own tiles out, and read the spacing from here.
    shortcutsLayoutWrapper.style.setProperty('--shortcut-gap', gap + 'px');
    shortcutGapSlider.parentElement.querySelector('.range-slider__value').textContent = gap;
}

const savedShortcutGap = localStorage.getItem('shortcuts-gap');
if (savedShortcutGap) {
    shortcutGapSlider.value = savedShortcutGap;
    applyShortcutGap(savedShortcutGap);
}

shortcutGapSlider.addEventListener('input', () => {
    applyShortcutGap(shortcutGapSlider.value);
    localStorage.setItem('shortcuts-gap', shortcutGapSlider.value);
});

// ---------------------------
// Search dropdown: history + query suggestions
// ---------------------------
// Two sources feed one list. History is local and answers instantly, so it is
// redrawn on every keystroke. Suggestions cost a network round trip, so they
// wait for a pause in the typing — see queueSuggestions.
//
// There is no API that reports the browser's default search provider, so who
// is asked for suggestions is a setting: searchSuggestEndpoint() in
// search-options.js answers with the chosen engine's address, or null when
// suggestions are switched off. The search itself still goes wherever the user
// has pointed Chrome.
const SUGGEST_DEBOUNCE_MS = 150;
// Ten rows is already a tall panel, so once both sources are in play the
// budget is split evenly rather than letting either crowd the other out. An
// empty box has nothing to suggest against, though, and there history is the
// only thing there is to show — so it gets the whole ten to itself.
const HISTORY_LIMIT = 5;
const HISTORY_LIMIT_EMPTY = 10;
const SUGGEST_LIMIT = 5;

const historyDropdown = document.getElementById('search-history-dropdown');
const searchGhost = document.getElementById('search-ghost');
const searchGhostTyped = searchGhost.querySelector('.ghost-typed');
const searchGhostRest = searchGhost.querySelector('.ghost-rest');

let highlightIndex = -1;
// What the list is currently showing, in display order: { kind: 'history',
// item } for a visit, { kind: 'suggest', text } for a query.
let dropdownItems = [];
let historyResults = [];
let suggestResults = [];

function openHistoryDropdown() {
    // Freeze at the current (pre-change) height first, then force a reflow
    // before growing to the new target — otherwise the browser can collapse
    // both style changes into a single frame and skip the transition.
    historyDropdown.style.height = historyDropdown.offsetHeight + 'px';
    void historyDropdown.offsetHeight;

    historyDropdown.classList.add('open');
    // Animate to the list's actual content height instead of a fixed value,
    // so the reveal/collapse matches however many items are actually showing.
    historyDropdown.style.height = historyDropdown.scrollHeight + 'px';
}

function closeHistoryDropdown() {
    // Same freeze-then-reflow trick in reverse, so collapsing always has a
    // concrete starting height to transition from.
    historyDropdown.style.height = historyDropdown.offsetHeight + 'px';
    void historyDropdown.offsetHeight;

    historyDropdown.classList.remove('open');
    historyDropdown.style.height = '0px';
}

// Routes through the user's chosen default search provider instead of
// hardcoding one, per the Chrome Web Store single-purpose policy. The one
// exception is a search that starts with a keyword the user added themselves
// (see search-options.js): that goes to the site the keyword names.
function runSearch(text) {
    const keywordUrl = keywordSearchUrl(text);
    if (keywordUrl) {
        location.href = keywordUrl;
        return;
    }
    chrome.search.query({ text, disposition: 'CURRENT_TAB' });
}

// ---- Suggestions ----
let suggestTimer;
let suggestAbort;

async function fetchSuggestions(query) {
    // The request in flight is abandoned rather than awaited: its answer is for
    // a prefix the user has already typed past.
    suggestAbort?.abort();
    suggestAbort = new AbortController();

    const endpoint = searchSuggestEndpoint();
    if (!endpoint) return [];

    try {
        const res = await fetch(endpoint + encodeURIComponent(query), {
            signal: suggestAbort.signal
        });
        if (!res.ok) return [];
        // The endpoint answers ["what you typed", ["first", "second", ...]].
        const [, suggestions] = await res.json();
        return Array.isArray(suggestions) ? suggestions.slice(0, SUGGEST_LIMIT) : [];
    } catch {
        // Aborted by the next keystroke, or offline. Either way the list keeps
        // what it already has rather than flashing an error at someone who is
        // still in the middle of typing.
        return [];
    }
}

// The timer restarts on every character, so a run of typing spends nothing and
// only the pause at the end of it costs a request.
function queueSuggestions(query, allowInline) {
    clearTimeout(suggestTimer);
    suggestTimer = setTimeout(async () => {
        const results = query.trim() ? await fetchSuggestions(query) : [];
        // Only worth drawing if it still describes what is in the box — an
        // abort can lose the race against a fast typist.
        if (query !== searchInput.value) return;

        suggestResults = results;
        renderDropdown();
        if (allowInline) drawInlineCompletion(results[0]);
    }, SUGGEST_DEBOUNCE_MS);
}

// ---- Inline completion ----
// The full text of the suggestion currently previewed in the box, or '' when
// there is nothing to accept. Tab reads this.
let inlineCompletion = '';

function clearInlineCompletion() {
    inlineCompletion = '';
    searchGhostTyped.textContent = '';
    searchGhostRest.textContent = '';
}

// The ghost is positioned against the wrapper rather than the input, so it has
// to be told where the input sits — which moves when the bar animates on focus.
function syncGhostBox() {
    searchGhost.style.left = searchInput.offsetLeft + 'px';
    searchGhost.style.top = searchInput.offsetTop + 'px';
    searchGhost.style.width = searchInput.offsetWidth + 'px';
    searchGhost.style.height = searchInput.offsetHeight + 'px';
}

function drawInlineCompletion(suggestion) {
    clearInlineCompletion();

    const typed = searchInput.value;
    if (!typed || !suggestion) return;
    // Matched case-insensitively so "YOUT" still completes, but the prefix is
    // drawn from `typed` verbatim so its width matches the real input to the
    // pixel whatever casing the suggestion came back in.
    if (!suggestion.toLowerCase().startsWith(typed.toLowerCase())) return;
    if (suggestion.length <= typed.length) return;
    // Only with the caret at the very end and nothing selected; anywhere else
    // the tail would appear in the middle of the word being edited.
    if (searchInput.selectionStart !== typed.length) return;
    if (searchInput.selectionEnd !== typed.length) return;
    // Once the value is long enough to scroll the input, the two copies stop
    // lining up: the input has scrolled its text and the ghost has not.
    if (searchInput.scrollWidth > searchInput.clientWidth) return;

    inlineCompletion = suggestion;
    searchGhostTyped.textContent = typed;
    searchGhostRest.textContent = suggestion.slice(typed.length);
    syncGhostBox();
}

// ---- The list ----
function renderDropdown() {
    dropdownItems = [
        ...historyResults.map(item => ({ kind: 'history', item })),
        ...suggestResults.map(text => ({ kind: 'suggest', text }))
    ];
    highlightIndex = -1;
    historyDropdown.innerHTML = '';

    if (dropdownItems.length === 0) {
        closeHistoryDropdown();
        return;
    }

    dropdownItems.forEach(entry => {
        const el = document.createElement('div');
        el.className = 'history-item';

        if (entry.kind === 'history') {
            const { url, title } = entry.item;
            // Only the skeleton is markup. A page title is text some other site
            // chose, so it goes in through textContent rather than being pasted
            // into an innerHTML string.
            el.innerHTML =
                '<img alt=""><span class="history-title"></span><span class="history-url"></span>';
            applyLinkIcon(el.querySelector('img'), url, title);
            el.querySelector('.history-title').textContent = title || url;
            el.querySelector('.history-url').textContent = url;
            el.addEventListener('mousedown', e => {
                e.preventDefault(); // prevent blur from closing dropdown before click fires
                window.location.href = url;
            });
        } else {
            el.classList.add('suggest-item');
            el.innerHTML =
                '<img src="assets/icon/search.svg" alt=""><span class="history-title"></span>';
            el.querySelector('.history-title').textContent = entry.text;
            el.addEventListener('mousedown', e => {
                e.preventDefault();
                runSearch(entry.text);
            });
        }

        historyDropdown.appendChild(el);
    });

    openHistoryDropdown();
}

async function updateDropdown(query) {
    const typing = Boolean(query.trim());

    // Anything still in hand describes a prefix that has since been deleted,
    // and an empty box cannot suggest against nothing. Cleared here rather than
    // waiting for the debounce, so emptying the box does not leave the last
    // query's suggestions sitting under the history for another 150ms.
    if (!typing) suggestResults = [];

    if (chrome?.history) {
        historyResults = await chrome.history.search({
            text: query || '',
            maxResults: typing ? HISTORY_LIMIT : HISTORY_LIMIT_EMPTY,
            startTime: 0
        });
    }
    renderDropdown();
}

function setHighlight(index) {
    const items = historyDropdown.querySelectorAll('.history-item');
    items.forEach((el, i) => el.classList.toggle('highlighted', i === index));
    highlightIndex = index;
}

// ---------------------------
// Search bar width
// ---------------------------
// This is the resting width and nothing else. Focus animates the bar out to
// SEARCH_FOCUS_WIDTH — the width it ships at — so however narrow it has been
// set to sit on the page, it is always the same size once you are typing in
// it. Setting it wider than that is allowed, and focusing then draws it back
// in; the focused size is fixed either way.
const SEARCH_FOCUS_WIDTH = 684;
const SEARCH_WIDTH_MIN = 240;
const SEARCH_WIDTH_MAX = 1200;

const searchWidthSlider = document.getElementById('search-width-slider');
const searchWidthValue = searchWidthSlider.parentElement.querySelector('.range-slider__value');

// Read by unfocusSearchBar to animate the bar back to its resting size.
let searchRestWidth = SEARCH_FOCUS_WIDTH;

function applySearchWidth(value) {
    const width = Number(value);

    // Only a value that is not a number at all falls back to the size the bar
    // ships at — a missing key or a blank one, which Number would otherwise
    // turn into a perfectly clampable 0. A real number is clamped however far
    // out of range it is: dragging the grip in arrange mode past the left of
    // the bar computes a negative width, and that has to land on the minimum
    // rather than snapping the bar back to its default.
    const usable = value !== null && value !== '' && Number.isFinite(width);

    searchRestWidth = usable
        ? Math.round(Math.min(Math.max(width, SEARCH_WIDTH_MIN), SEARCH_WIDTH_MAX))
        : SEARCH_FOCUS_WIDTH;

    searchWidthSlider.value = searchRestWidth;
    searchWidthValue.textContent = searchRestWidth;
    searchWrapper.style.setProperty('--search-rest-width', `${searchRestWidth}px`);

    return searchRestWidth;
}

searchWidthSlider.addEventListener('input', () => {
    localStorage.setItem('search-width', applySearchWidth(searchWidthSlider.value));
});

applySearchWidth(localStorage.getItem('search-width'));

// Only now is the bar allowed to animate its width — see the note on the
// transition in search.css.
requestAnimationFrame(() => {
    searchWrapper.style.setProperty('--search-width-anim', '0.35s');
});

// ---------------------------
// Search bar focus animation (center + blur backdrop)
// ---------------------------
const searchFocusOverlay = document.getElementById('search-focus-overlay');
let searchUnfocusTimer;

const SEARCH_POSITION_PROPS = ['position', 'left', 'top', 'right', 'bottom', 'transform', 'width'];
const SEARCH_ANIM_MS = 350;
let savedSearchInlineStyles = null;
let searchBarFocused = false;
let searchRestPosition = null;

function restoreSearchInlineProp(prop) {
    const saved = savedSearchInlineStyles[prop];
    if (saved.value) {
        searchWrapper.style.setProperty(prop, saved.value, saved.priority);
    } else {
        searchWrapper.style.removeProperty(prop);
    }
}

function restoreAllSearchInlineProps() {
    SEARCH_POSITION_PROPS.forEach(restoreSearchInlineProp);
}

// Pin the bar where it currently sits, as fixed px coordinates, fully taking
// over left/top/transform from the position classes (.horizontal-center /
// .vertical-center use `!important`, so plain inline styles would be
// overridden by them without also using `important` here).
function freezeSearchBarAt(rect, width) {
    searchWrapper.style.setProperty('position', 'fixed', 'important');
    searchWrapper.style.setProperty('left', `${rect.left}px`, 'important');
    searchWrapper.style.setProperty('top', `${rect.top}px`, 'important');
    searchWrapper.style.setProperty('right', 'auto', 'important');
    searchWrapper.style.setProperty('bottom', 'auto', 'important');
    searchWrapper.style.setProperty('transform', 'none', 'important');
    searchWrapper.style.setProperty('width', `${width}px`);
}

function focusSearchBar() {
    // Switched off in Settings, Search, Behaviour: the bar stays where it is,
    // and only its list is told which way to open.
    if (!searchFocusMoves()) {
        setSearchInPlace(true);
        return;
    }
    // Left over from a focus made while the bar stayed put; the centred bar
    // always opens its list downward.
    searchWrapper.classList.remove('drop-up');

    clearTimeout(searchUnfocusTimer);

    // Save whatever inline positioning styles are already on the element
    // (e.g. a custom position picked in Settings) *before* we override them,
    // so unfocus can restore that exact position instead of falling back to
    // the CSS defaults. Skipped when a previous unfocus is still animating,
    // since the element is carrying our frozen styles at that point, not the
    // user's.
    if (!savedSearchInlineStyles) {
        savedSearchInlineStyles = {};
        SEARCH_POSITION_PROPS.forEach(prop => {
            savedSearchInlineStyles[prop] = {
                value: searchWrapper.style.getPropertyValue(prop),
                priority: searchWrapper.style.getPropertyPriority(prop),
            };
        });
    }

    searchBarFocused = true;

    const rect = searchWrapper.getBoundingClientRect();

    // Both measured before anything is written, so a focus that lands while an
    // unfocus is still animating starts from where the bar actually is rather
    // than from where it was going.
    //
    // The width has to be the used one and not rect.width: box-sizing is
    // content-box here, so the rect also carries the 12px of padding either
    // side and the glass card's border. Pinning that as the width would widen
    // the bar by 26px the instant it was written. That same 26px is what the
    // target position below has to add back to centre the bar on screen.
    const width = parseFloat(getComputedStyle(searchWrapper).width);
    const chrome = rect.width - width;

    // Remember where the bar rests so unfocus can animate back to it. Reading
    // it again later would mean briefly restoring the real styles to measure
    // them, and that round trip through `position: absolute` cancels the
    // transition — the bar snaps home instead of sliding.
    searchRestPosition = { left: rect.left, top: rect.top };

    freezeSearchBarAt(rect, width);

    // Force layout so the browser registers the frozen starting point
    // before animating to the target, otherwise the transition is skipped.
    void searchWrapper.offsetHeight;

    searchWrapper.style.removeProperty('z-index');
    searchWrapper.classList.add('focused');
    searchFocusOverlay.classList.add('active');

    // Centred on the width the bar is going to end up at rather than the one
    // it is leaving, so the slide and the resize land together on the middle
    // of the screen.
    const targetLeft = window.innerWidth / 2 - (SEARCH_FOCUS_WIDTH + chrome) / 2;
    const targetTop = window.innerHeight / 2 - 200 - rect.height / 2;

    searchWrapper.style.setProperty('left', `${targetLeft}px`, 'important');
    searchWrapper.style.setProperty('top', `${targetTop}px`, 'important');
    searchWrapper.style.setProperty('width', `${SEARCH_FOCUS_WIDTH}px`);
    // No scale here: a transform:scale() on this element combined with the
    // history dropdown's clipped/ellipsis text underneath causes the text to
    // fail to paint in Chromium (confirmed — icon rendered, text vanished).
}

function unfocusSearchBar() {
    setSearchInPlace(false);
    if (!savedSearchInlineStyles || !searchBarFocused) return;
    searchBarFocused = false;
    clearTimeout(searchUnfocusTimer);

    // Drop .focused now so its box-shadow fades along with the movement, but
    // keep the stacking order until the bar is home so it does not slide
    // behind the overlay that is fading out.
    searchWrapper.style.setProperty('z-index', '950');
    searchWrapper.classList.remove('focused');
    searchFocusOverlay.classList.remove('active');

    // Still `position: fixed` here, so this is a plain px-to-px move that the
    // transition can interpolate. The real styles only go back once the bar
    // has arrived, where swapping them in is invisible.
    searchWrapper.style.setProperty('left', `${searchRestPosition.left}px`, 'important');
    searchWrapper.style.setProperty('top', `${searchRestPosition.top}px`, 'important');
    // searchRestPosition was measured at the resting width, so the two agree
    // and the bar arrives home the size it left. Restoring the real styles
    // afterwards hands the width back to --search-rest-width at the same
    // value, which is why that swap stays invisible.
    searchWrapper.style.setProperty('width', `${searchRestWidth}px`);

    searchUnfocusTimer = setTimeout(() => {
        restoreAllSearchInlineProps();
        searchWrapper.style.removeProperty('z-index');
        savedSearchInlineStyles = null;
    }, SEARCH_ANIM_MS);
}

searchFocusOverlay.addEventListener('click', () => {
    searchInput.blur();
});

searchInput.addEventListener('focus', () => {
    updateDropdown(searchInput.value);
    focusSearchBar();
});

searchInput.addEventListener('input', e => {
    // Dropped straight away rather than left standing while the request runs:
    // it describes the previous prefix and is already wrong.
    clearInlineCompletion();
    updateDropdown(searchInput.value);
    // No tail while deleting. It would grow back the character just removed and
    // make backspace look like it had not worked.
    queueSuggestions(searchInput.value, !e.inputType?.startsWith('delete'));
});

searchInput.addEventListener('blur', () => {
    clearInlineCompletion();
    setTimeout(() => closeHistoryDropdown(), 150);
    unfocusSearchBar();
});

searchInput.addEventListener('keydown', e => {
    if (e.key === 'Tab') {
        // The key is only claimed when there is something to accept, so Tab
        // still moves focus out of an empty or already-complete box.
        if (!inlineCompletion) return;
        e.preventDefault();
        searchInput.value = inlineCompletion;
        clearInlineCompletion();
        updateDropdown(searchInput.value);
        // Asked again from the completed text, so a longer suggestion can offer
        // itself and Tab can be pressed a second time.
        queueSuggestions(searchInput.value, true);
    } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlight(Math.min(highlightIndex + 1, dropdownItems.length - 1));
    } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlight(Math.max(highlightIndex - 1, -1));
    } else if (e.key === 'Escape') {
        clearInlineCompletion();
        closeHistoryDropdown();
        searchInput.blur();
    } else if (e.key === 'Enter') {
        const entry = dropdownItems[highlightIndex];
        if (entry?.kind === 'history') {
            window.location.href = entry.item.url;
        } else if (entry?.kind === 'suggest') {
            runSearch(entry.text);
        } else if (searchInput.value.trim()) {
            // Deliberately what was typed, not the dimmed tail. Until Tab takes
            // it the tail is a preview, the way a shell autosuggestion is.
            runSearch(searchInput.value.trim());
        }
    }
});