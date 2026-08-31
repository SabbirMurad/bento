// A custom colour picker that replaces every <input type="color"> in
// settings. The reason is opacity: the native picker has no alpha control at
// all, and on Windows its "custom colour" screen is RGB spinners with no hex
// field either — which is the opposite of what a hex-paste box is for.
//
// Markup stays a real <input type="text" class="color-swatch">, not a
// <button>: settings.js already reads/writes a native input's .value and
// listens for its 'input' event for every colour on the page, so making
// this element answer to the same two things means settings.js needed no
// changes beyond the selector that finds these inputs and normalizeHex
// accepting an optional alpha pair. See makeSwatchReactive below for how a
// plain-looking .value assignment still repaints the swatch.

// ---------------------------
// Colour math
// ---------------------------
function cpClampByte(n) {
    return Math.min(255, Math.max(0, Math.round(Number(n))));
}

function cpClamp01(n) {
    return Math.min(1, Math.max(0, Number(n)));
}

function cpByteHex(n) {
    return cpClampByte(n).toString(16).padStart(2, '0');
}

// 6 digits when fully opaque, 8 when not — the shortest form that still
// round-trips the alpha exactly, and the same shape normalizeHex already
// expects to hand back to callers that only ever dealt with 6-digit hex.
function cpToHex(r, g, b, a) {
    const base = '#' + cpByteHex(r) + cpByteHex(g) + cpByteHex(b);
    return a >= 1 ? base : base + cpByteHex(a * 255);
}

// Accepts #rgb, #rrggbb, #rrggbbaa or rgb()/rgba() — a paste from anywhere
// is more likely to be one of these than to already match whichever one this
// picker happens to output.
function cpParseColor(raw) {
    const s = String(raw || '').trim();

    let m = /^#?([0-9a-f]{3})$/i.exec(s);
    if (m) {
        const h = m[1];
        return { r: parseInt(h[0] + h[0], 16), g: parseInt(h[1] + h[1], 16), b: parseInt(h[2] + h[2], 16), a: 1 };
    }

    m = /^#?([0-9a-f]{6})$/i.exec(s);
    if (m) {
        const h = m[1];
        return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: 1 };
    }

    m = /^#?([0-9a-f]{8})$/i.exec(s);
    if (m) {
        const h = m[1];
        return {
            r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16),
            a: parseInt(h.slice(6, 8), 16) / 255,
        };
    }

    m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(s);
    if (m) {
        return { r: cpClampByte(m[1]), g: cpClampByte(m[2]), b: cpClampByte(m[3]), a: m[4] === undefined ? 1 : cpClamp01(m[4]) };
    }

    return null;
}

function cpRgbToHsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0;
    if (d !== 0) {
        if (max === r) h = ((g - b) / d) % 6;
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h *= 60;
        if (h < 0) h += 360;
    }
    return { h, s: max === 0 ? 0 : d / max, v: max };
}

function cpHsvToRgb(h, s, v) {
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let r = 0, g = 0, b = 0;
    if (h < 60) [r, g, b] = [c, x, 0];
    else if (h < 120) [r, g, b] = [x, c, 0];
    else if (h < 180) [r, g, b] = [0, c, x];
    else if (h < 240) [r, g, b] = [0, x, c];
    else if (h < 300) [r, g, b] = [x, 0, c];
    else [r, g, b] = [c, 0, x];
    return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 };
}

// ---------------------------
// Swatch painting
// ---------------------------
// A solid layer — which may itself be translucent — over a checkerboard, so
// any alpha below 100% reads as "see-through" instead of just a paler shade.
const CP_CHECKER = 'repeating-conic-gradient(rgba(255,255,255,0.25) 0% 25%, rgba(0,0,0,0.25) 0% 50%)';

function cpPaintSwatch(el, hex) {
    el.style.backgroundImage = `linear-gradient(${hex}, ${hex}), ${CP_CHECKER}`;
    el.style.backgroundSize = 'auto, 8px 8px';
}

// The one piece of indirection this file relies on: settings.js sets
// colorPicker.value the same way it always has (to restore a saved colour,
// to mirror a typed hex value back in). Overriding the accessor on just
// this element, rather than teaching settings.js to call a paint function
// after every assignment, is what let every existing call site keep working
// unchanged.
function cpMakeSwatchReactive(input) {
    let current = input.value || input.dataset.default || '#ffffff';
    Object.defineProperty(input, 'value', {
        get() { return current; },
        set(v) {
            current = v;
            cpPaintSwatch(input, v);
        },
        configurable: true,
    });
    input.value = current;
}

// ---------------------------
// The popover — one instance, reused for whichever swatch was clicked
// ---------------------------
let cpPopover, cpSv, cpSvThumb, cpHue, cpHueThumb, cpAlpha, cpAlphaFill, cpAlphaThumb;
let cpActiveSwatch = null;
let cpState = { h: 0, s: 0, v: 1, a: 1 };

function cpBuildPopover() {
    cpPopover = document.createElement('div');
    cpPopover.className = 'color-picker-popover hidden';
    cpPopover.innerHTML = `
        <div class="cp-sv" id="cp-sv">
            <div class="cp-sv-white"></div>
            <div class="cp-sv-black"></div>
            <div class="cp-sv-thumb"></div>
        </div>
        <div class="cp-hue" id="cp-hue">
            <div class="cp-hue-thumb"></div>
        </div>
        <div class="cp-alpha" id="cp-alpha" style="background-image: ${CP_CHECKER}; background-size: 8px 8px;">
            <div class="cp-alpha-fill"></div>
            <div class="cp-alpha-thumb"></div>
        </div>
    `;
    document.body.appendChild(cpPopover);

    cpSv = cpPopover.querySelector('#cp-sv');
    cpSvThumb = cpPopover.querySelector('.cp-sv-thumb');
    cpHue = cpPopover.querySelector('#cp-hue');
    cpHueThumb = cpPopover.querySelector('.cp-hue-thumb');
    cpAlpha = cpPopover.querySelector('#cp-alpha');
    cpAlphaFill = cpPopover.querySelector('.cp-alpha-fill');
    cpAlphaThumb = cpPopover.querySelector('.cp-alpha-thumb');

    cpWireDrag(cpSv, (x, y) => cpSetFromSv(x, y));
    cpWireDrag(cpHue, x => cpSetFromHue(x));
    cpWireDrag(cpAlpha, x => cpSetFromAlpha(x));

    document.addEventListener('pointerdown', e => {
        if (!cpPopover.classList.contains('show')) return;
        if (cpPopover.contains(e.target) || e.target === cpActiveSwatch) return;
        cpClosePopover();
    });

    // Capture phase, and only while the popover is actually open. settings.js
    // has its own document-level Escape listener that closes the whole
    // settings panel; left alone, Escape-to-dismiss-the-popover would close
    // settings out from under it. Bubble-phase listeners on the same node run
    // in registration order, and this one is registered lazily — cpBuildPopover
    // does not run until the first swatch is clicked, long after settings.js
    // loaded — so consuming the key there would always be too late. Capture
    // runs on the way down, ahead of every bubble listener no matter who
    // registered first, which is what actually keeps the two independent.
    document.addEventListener('keydown', e => {
        if (e.key !== 'Escape' || !cpPopover.classList.contains('show')) return;
        e.stopImmediatePropagation();
        cpClosePopover();
    }, true);
}

// Pointer capture rather than a document-level mousemove/mouseup pair kept
// per drag: the element itself keeps receiving move events even once the
// pointer leaves it, which is what lets a drag continue past the edge of a
// 140px-tall square without losing tracking.
function cpWireDrag(el, onMove) {
    function fractionAt(e) {
        const rect = el.getBoundingClientRect();
        const x = cpClamp01((e.clientX - rect.left) / rect.width);
        const y = cpClamp01((e.clientY - rect.top) / rect.height);
        return { x, y };
    }

    el.addEventListener('pointerdown', e => {
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        const { x, y } = fractionAt(e);
        onMove(x, y);
    });

    el.addEventListener('pointermove', e => {
        if (e.buttons !== 1) return;
        const { x, y } = fractionAt(e);
        onMove(x, y);
    });
}

function cpSetFromSv(x, y) {
    cpState.s = x;
    cpState.v = 1 - y;
    cpCommit();
}

function cpSetFromHue(x) {
    cpState.h = x * 360;
    cpCommit();
}

function cpSetFromAlpha(x) {
    cpState.a = x;
    cpCommit();
}

function cpPaintPopover() {
    const hueRgb = cpHsvToRgb(cpState.h, 1, 1);
    const rgb = cpHsvToRgb(cpState.h, cpState.s, cpState.v);
    const opaqueHex = cpToHex(rgb.r, rgb.g, rgb.b, 1);

    cpSv.style.backgroundColor = `rgb(${hueRgb.r}, ${hueRgb.g}, ${hueRgb.b})`;
    cpSvThumb.style.left = `${cpState.s * 100}%`;
    cpSvThumb.style.top = `${(1 - cpState.v) * 100}%`;

    cpHueThumb.style.left = `${(cpState.h / 360) * 100}%`;

    cpAlphaFill.style.backgroundImage = `linear-gradient(to right, rgba(0,0,0,0), ${opaqueHex})`;
    cpAlphaThumb.style.left = `${cpState.a * 100}%`;
}

// Applied to the active swatch (and its sibling hex field, if it has one) on
// every drag step — the same 'input' event the native colour input used to
// fire, so settings.js's existing listeners do the rest: writing the CSS
// variable and, after its own debounce, localStorage.
function cpCommit() {
    cpPaintPopover();
    if (!cpActiveSwatch) return;

    const rgb = cpHsvToRgb(cpState.h, cpState.s, cpState.v);
    const hex = cpToHex(rgb.r, rgb.g, rgb.b, cpState.a);

    cpActiveSwatch.value = hex;
    cpActiveSwatch.dispatchEvent(new Event('input', { bubbles: true }));

    const hexInput = cpActiveSwatch.parentElement.querySelector('.hex-input');
    if (hexInput) {
        hexInput.value = hex;
        hexInput.classList.remove('invalid');
    }
}

function cpPositionPopover(swatch) {
    const rect = swatch.getBoundingClientRect();
    const margin = 8;
    // Laid out first so its real size is known, then clamped to the
    // viewport — the same two-step arrange.js already uses for a dropped
    // widget near an edge.
    cpPopover.style.left = '0px';
    cpPopover.style.top = '0px';
    const popRect = cpPopover.getBoundingClientRect();

    let left = rect.left;
    left = Math.min(left, window.innerWidth - popRect.width - margin);
    left = Math.max(margin, left);

    let top = rect.bottom + margin;
    if (top + popRect.height > window.innerHeight - margin) {
        top = rect.top - popRect.height - margin;
    }
    top = Math.max(margin, top);

    cpPopover.style.left = `${left}px`;
    cpPopover.style.top = `${top}px`;
}

let cpHideTimer;

function cpOpenPopover(swatch) {
    if (!cpPopover) cpBuildPopover();

    // Otherwise switching straight from one swatch to another leaves the
    // previous close still pending, and it lands 150ms later — hiding the
    // popover this call just opened for the new swatch.
    clearTimeout(cpHideTimer);

    cpActiveSwatch = swatch;
    const parsed = cpParseColor(swatch.value) || { r: 255, g: 255, b: 255, a: 1 };
    const hsv = cpRgbToHsv(parsed.r, parsed.g, parsed.b);
    cpState = { h: hsv.h, s: hsv.s, v: hsv.v, a: parsed.a };
    cpPaintPopover();

    cpPopover.classList.remove('hidden');
    // Positioned only once it is visible (and therefore measurable), then
    // shown on the next frame so the entrance transition still plays rather
    // than snapping straight to its resting state.
    cpPositionPopover(swatch);
    requestAnimationFrame(() => cpPopover.classList.add('show'));
}

function cpClosePopover() {
    if (!cpPopover || !cpPopover.classList.contains('show')) return;
    cpPopover.classList.remove('show');
    cpActiveSwatch = null;
    clearTimeout(cpHideTimer);
    cpHideTimer = setTimeout(() => cpPopover.classList.add('hidden'), 150);
}

// ---------------------------
// Wiring up every swatch on the page
// ---------------------------
document.querySelectorAll('.color-swatch').forEach(input => {
    input.type = 'text';
    input.readOnly = true;
    input.setAttribute('role', 'button');
    input.setAttribute('tabindex', '0');
    if (!input.getAttribute('aria-label')) input.setAttribute('aria-label', 'Choose color');

    cpMakeSwatchReactive(input);

    // Prevents the readonly input from taking a caret on click, without
    // stopping the click itself — the standard way to keep a native text
    // input from ever looking editable while it is still a real input.
    input.addEventListener('mousedown', e => e.preventDefault());

    const toggle = () => {
        if (cpPopover && cpPopover.classList.contains('show') && cpActiveSwatch === input) {
            cpClosePopover();
        } else {
            cpOpenPopover(input);
        }
    };

    input.addEventListener('click', toggle);

    // role="button" and a tab stop only get you to the swatch. An <input> does
    // not turn Enter or Space into a click the way a real <button> does, so
    // without this the swatch is reachable by keyboard and then does nothing.
    input.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        toggle();
    });
});
