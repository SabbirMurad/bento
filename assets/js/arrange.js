// Arrange mode: drag widgets around the page instead of typing offsets into
// Settings — one at a time, or several at once after dragging a box around
// them. Dropping a widget hands the result to its position control, so the
// align buttons and the number inputs stay the source of truth.

// How close to a centre line counts as centred. Snapping to the class rather
// than to a pixel value matters: a centred widget has to stay centred when the
// window resizes, which a hard left offset would not.
const ARRANGE_SNAP = 14;

// How close to another widget's edge or centre counts as aligned — tighter
// than ARRANGE_SNAP on purpose: every other widget contributes six possible
// lines (left/centre/right, top/centre/bottom), and a tolerance as wide as
// the screen-centre one would have nearby lines fighting each other for the
// drag instead of settling on one.
const WIDGET_ALIGN_SNAP = 8;

// How long a value reads out for after it stops changing.
const ARRANGE_READOUT_LINGER = 1400;

const arrangeBar = document.getElementById('arrange-bar');
const arrangeStartBtn = document.getElementById('arrange-start');
const arrangeDoneBtn = document.getElementById('arrange-done');
const arrangeGuideX = document.getElementById('arrange-guide-x');
const arrangeGuideY = document.getElementById('arrange-guide-y');
const arrangeAlignGuides = document.getElementById('arrange-align-guides');
const arrangeReadout = document.getElementById('arrange-readout');
const searchResizeHandle = document.getElementById('search-resize-handle');

const arrangeTargets = [...widgetPositionControls.keys()]
    .map(id => document.getElementById(id))
    .filter(Boolean);

arrangeTargets.forEach(el => el.classList.add('arrange-target'));

function showGuides(x, y) {
    arrangeGuideX.classList.toggle('on', x);
    arrangeGuideY.classList.toggle('on', y);
}

function setArranging(on) {
    document.body.classList.toggle('arranging', on);
    if (!on) {
        setArrangeSelection([]);
        showGuides(false, false);
        clearAlignGuides();
        hideReadout();
    }
}

// ---------------------------
// Widget-to-widget alignment (Figma/Adobe XD style)
//
// The centre-line snap above answers "is this in the middle of the page?".
// This answers a different question — "does this line up with something
// else on the page?" — by comparing the dragged widget's own edges and
// centre against every other visible widget's, on top of the centre check
// rather than instead of it: centreOffsets' guide only ever wins when both
// would fire on the same axis (see the !snapX / !snapY checks in the drag
// handler below), since it is the simpler, more global alignment of the two.
// ---------------------------

// Captured once when a drag starts rather than re-measured on every
// pointermove: every other widget is stationary for the length of that one
// drag, so their rects do not change, and re-querying getBoundingClientRect
// on every widget on every mouse move is the kind of cost a drag can least
// afford.
// Everything selected is moving together, so none of it is a thing to line up
// with — only the widgets being left where they are.
function captureAlignTargets() {
    return arrangeTargets
        .filter(el => !arrangeSelection.has(el) && !el.classList.contains('widget-hidden'))
        .map(el => {
            const r = el.getBoundingClientRect();
            return { L: r.left, T: r.top, R: r.right, B: r.bottom, CX: (r.left + r.right) / 2, CY: (r.top + r.bottom) / 2 };
        });
}

// Finds the nearest matching edge or centre on each axis independently — a
// left edge can line up with something's right edge while the top lines up
// with a third widget's centre, same as Figma. Left/centre/right of the
// dragged box are tried against left/centre/right of every target in turn,
// and whichever pairing is closest (and within tolerance) wins that axis.
function snapToAlignTargets(left, top, width, height, targets) {
    const dX = [left, left + width / 2, left + width];
    const dY = [top, top + height / 2, top + height];
    let bestX = null, bestY = null;

    for (const r of targets) {
        for (const dv of dX) for (const tv of [r.L, r.CX, r.R]) {
            const delta = tv - dv;
            if (Math.abs(delta) <= WIDGET_ALIGN_SNAP && (!bestX || Math.abs(delta) < Math.abs(bestX.delta))) {
                bestX = { delta, line: tv, r };
            }
        }
        for (const dv of dY) for (const tv of [r.T, r.CY, r.B]) {
            const delta = tv - dv;
            if (Math.abs(delta) <= WIDGET_ALIGN_SNAP && (!bestY || Math.abs(delta) < Math.abs(bestY.delta))) {
                bestY = { delta, line: tv, r };
            }
        }
    }

    return { bestX, bestY };
}

// Each guide spans from whichever of the dragged widget and its match
// extends furthest in the other direction, so the line reaches through both
// boxes rather than stopping short at one of them — the same "ruler between
// the two things that agree" look Figma draws.
function drawAlignGuides(guides) {
    arrangeAlignGuides.replaceChildren();
    guides.forEach(g => {
        const line = document.createElement('div');
        line.className = `arrange-align-guide ${g.type}`;
        if (g.type === 'v') {
            line.style.left = `${g.x}px`;
            line.style.top = `${g.a}px`;
            line.style.height = `${g.b - g.a}px`;
        } else {
            line.style.top = `${g.y}px`;
            line.style.left = `${g.a}px`;
            line.style.width = `${g.b - g.a}px`;
        }
        arrangeAlignGuides.appendChild(line);
    });
}

function clearAlignGuides() {
    arrangeAlignGuides.replaceChildren();
}

// ---------------------------
// Readout
// ---------------------------
// One badge in the bar for whichever number is currently being changed.
let arrangeReadoutTimer;

function hideReadout() {
    clearTimeout(arrangeReadoutTimer);
    arrangeReadout.classList.remove('on');
}

function showReadout(text) {
    arrangeReadout.textContent = text;
    arrangeReadout.classList.add('on');

    clearTimeout(arrangeReadoutTimer);
    arrangeReadoutTimer = setTimeout(() => {
        arrangeReadout.classList.remove('on');
    }, ARRANGE_READOUT_LINGER);
}

// ---------------------------
// Size
// ---------------------------
// The clock scales and the search bar takes a width, and neither is something
// every widget has — so both are wired up by name rather than dressed up as a
// general feature. Each one goes through the same apply function the settings
// slider does, so whichever you reach for, the other is showing the same
// number by the time you look at it.

// Four grips at the clock's own edges — Figma/Photoshop-style direct
// manipulation in place of the old scroll-to-scale control. The clock has
// only one size knob (--clock-scale, applied as zoom — see clock.css), so
// all four grips drive the same value; which one differs only in which axis
// it reads and which direction counts as growing.
const CLOCK_RESIZE_HANDLES = [
    { edge: 'top', axis: 'y', sign: -1, centerClass: 'vertical-center' },
    { edge: 'bottom', axis: 'y', sign: 1, centerClass: 'vertical-center' },
    { edge: 'left', axis: 'x', sign: -1, centerClass: 'horizontal-center' },
    { edge: 'right', axis: 'x', sign: 1, centerClass: 'horizontal-center' },
];

let clockResize = null;

CLOCK_RESIZE_HANDLES.forEach(({ edge, axis, sign, centerClass }) => {
    const handle = clockPositionWrapper.querySelector(`.clock-resize-handle[data-edge="${edge}"]`);

    handle.addEventListener('pointerdown', e => {
        if (!document.body.classList.contains('arranging')) return;

        // The wrapper underneath is a drag target — same reason the search
        // grip below stops the event here.
        e.stopPropagation();
        e.preventDefault();

        const rect = clockPositionWrapper.getBoundingClientRect();

        clockResize = {
            startPos: axis === 'x' ? e.clientX : e.clientY,
            startExtent: axis === 'x' ? rect.width : rect.height,
            startScale: clockScale,
            // Same reasoning as searchResize.factor further down: a centred
            // clock grows from its middle, so the edge under the pointer
            // only travels half as far as the box actually grows, and the
            // factor makes up the difference so the grip tracks the cursor.
            factor: clockPositionWrapper.classList.contains(centerClass) ? 2 : 1,
        };

        handle.setPointerCapture(e.pointerId);
        clockPositionWrapper.classList.add('arrange-resizing');
    });

    handle.addEventListener('pointermove', e => {
        if (!clockResize) return;

        const pos = axis === 'x' ? e.clientX : e.clientY;
        const travelled = (pos - clockResize.startPos) * sign * clockResize.factor;
        const ratio = (clockResize.startExtent + travelled) / clockResize.startExtent;
        const scale = applyClockScale(clockResize.startScale * ratio);

        showReadout(`${scale}×`);
    });

    ['pointerup', 'pointercancel'].forEach(type => handle.addEventListener(type, () => {
        if (!clockResize) return;
        clockResize = null;

        clockPositionWrapper.classList.remove('arrange-resizing');
        // Saved on the way out rather than on every move: one write for the
        // whole drag.
        localStorage.setItem('clock-scale', clockScale);
    }));
});

let searchResize = null;

searchResizeHandle.addEventListener('pointerdown', e => {
    if (!document.body.classList.contains('arranging')) return;

    // The bar underneath is a drag target. Without this, taking hold of the
    // grip would pick the whole widget up and move it as well.
    e.stopPropagation();
    e.preventDefault();

    searchResize = {
        startX: e.clientX,
        startWidth: searchRestWidth,
        // A centred bar grows from its middle, so the edge under the pointer
        // only travels half as far as the width changes — it has to change by
        // twice the drag to keep up. Anchored to an edge, the two move
        // together. A right-anchored bar grows leftwards and the grip stays
        // put, which is the one case where it cannot follow the pointer.
        factor: searchWrapper.classList.contains('horizontal-center') ? 2 : 1,
    };

    searchResizeHandle.setPointerCapture(e.pointerId);
    searchWrapper.classList.add('arrange-resizing');
});

searchResizeHandle.addEventListener('pointermove', e => {
    if (!searchResize) return;

    const travelled = (e.clientX - searchResize.startX) * searchResize.factor;
    showReadout(`${applySearchWidth(searchResize.startWidth + travelled)}px`);
});

['pointerup', 'pointercancel'].forEach(type => searchResizeHandle.addEventListener(type, () => {
    if (!searchResize) return;
    searchResize = null;

    searchWrapper.classList.remove('arrange-resizing');
    // Saved on the way out rather than on every move: one write for the
    // whole drag.
    localStorage.setItem('search-width', searchRestWidth);
}));

// The quote's two side grips — only x, since its box has no height knob of
// its own; the text sets that. Same dot as the clock and search bar grips,
// just mounted on quoteWrapper instead of a dedicated position wrapper,
// since the quote's box is the whole widget rather than a face inside one.
const QUOTE_RESIZE_HANDLES = [
    { edge: 'left', sign: -1 },
    { edge: 'right', sign: 1 },
];

let quoteResize = null;

QUOTE_RESIZE_HANDLES.forEach(({ edge, sign }) => {
    const handle = quoteWrapper.querySelector(`.quote-resize-handle[data-edge="${edge}"]`);
    if (!handle) return;

    handle.addEventListener('pointerdown', e => {
        if (!document.body.classList.contains('arranging')) return;

        // The wrapper underneath is a drag target — same reason the search
        // grip stops the event here.
        e.stopPropagation();
        e.preventDefault();

        quoteResize = {
            startX: e.clientX,
            startWidth: quoteMaxWidth,
            // A centred quote grows from its middle, so the edge under the
            // pointer only travels half as far as the box actually grows —
            // same reasoning as searchResize.factor above.
            factor: quoteWrapper.classList.contains('horizontal-center') ? 2 : 1,
        };

        handle.setPointerCapture(e.pointerId);
        quoteWrapper.classList.add('arrange-resizing');
    });

    handle.addEventListener('pointermove', e => {
        if (!quoteResize) return;

        const travelled = (e.clientX - quoteResize.startX) * sign * quoteResize.factor;
        showReadout(`${applyQuoteMaxWidth(quoteResize.startWidth + travelled)}px`);
    });

    ['pointerup', 'pointercancel'].forEach(type => handle.addEventListener(type, () => {
        if (!quoteResize) return;
        quoteResize = null;

        quoteWrapper.classList.remove('arrange-resizing');
        // Saved on the way out rather than on every move: one write for the
        // whole drag.
        localStorage.setItem(QUOTE_MAX_WIDTH_KEY, quoteMaxWidth);
    }));
});

arrangeStartBtn.addEventListener('click', () => {
    // The sidebar covers the page it is about to ask you to rearrange.
    settingsOverlay.classList.remove('show');
    setTimeout(() => settingsOverlay.classList.add('hidden'), 250);
    setArranging(true);
});

arrangeDoneBtn.addEventListener('click', () => setArranging(false));

document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('arranging')) {
        setArranging(false);
    }
});

// A widget that is only being dragged should not also follow its link.
document.addEventListener('click', e => {
    if (document.body.classList.contains('arranging') && e.target.closest('.arrange-target')) {
        e.preventDefault();
        e.stopPropagation();
    }
}, true);

// Keeps a widget inside the window, unless it is bigger than the window — a
// clock scaled up past the edges has no range to be held in, and max drops
// below min. Clamping then pins it to one spot it cannot be dragged out of,
// so that case is let through instead.
const clamp = (value, min, max) => (max < min ? value : Math.min(Math.max(value, min), max));

// ---------------------------
// Selection
// ---------------------------
// Which widgets a drag picks up. Pressing on one that is not selected selects
// just that one, so moving a single widget is the same one gesture it always
// was; a box dragged out over empty page selects everything it touches, and
// pressing on any member of that selection then moves all of it together.
const arrangeSelection = new Set();

function setArrangeSelection(elements) {
    arrangeSelection.forEach(el => el.classList.remove('arrange-selected'));
    arrangeSelection.clear();
    elements.forEach(el => {
        arrangeSelection.add(el);
        el.classList.add('arrange-selected');
    });
}

// Drawn from here rather than kept in the markup: it exists for the length of
// one press and nothing else needs to find it.
const arrangeMarquee = document.createElement('div');
arrangeMarquee.id = 'arrange-marquee';
arrangeMarquee.setAttribute('aria-hidden', 'true');
document.body.appendChild(arrangeMarquee);

let marquee = null;

// Anything that is its own control is left alone, so pressing Done, a resize
// grip or a task in the todo panel does not start a box underneath it.
const MARQUEE_IGNORES = '.arrange-target, #arrange-bar, #todo-panel, button, input, select, textarea, a';

document.addEventListener('pointerdown', e => {
    if (!document.body.classList.contains('arranging') || e.button !== 0) return;
    if (e.target.closest(MARQUEE_IGNORES)) return;

    // Otherwise the press starts a text selection across the page.
    e.preventDefault();

    marquee = {
        startX: e.clientX,
        startY: e.clientY,
        // Shift adds to what is already selected instead of replacing it.
        base: e.shiftKey ? [...arrangeSelection] : [],
        // Measured once: nothing moves while a box is being drawn.
        candidates: arrangeTargets
            .filter(el => !el.classList.contains('widget-hidden'))
            .map(el => ({ el, rect: el.getBoundingClientRect() }))
            .filter(({ rect }) => rect.width && rect.height),
    };

    setArrangeSelection(marquee.base);
    document.documentElement.setPointerCapture(e.pointerId);
});

document.addEventListener('pointermove', e => {
    if (!marquee) return;

    const left = Math.min(marquee.startX, e.clientX);
    const top = Math.min(marquee.startY, e.clientY);
    const right = Math.max(marquee.startX, e.clientX);
    const bottom = Math.max(marquee.startY, e.clientY);

    arrangeMarquee.style.left = `${left}px`;
    arrangeMarquee.style.top = `${top}px`;
    arrangeMarquee.style.width = `${right - left}px`;
    arrangeMarquee.style.height = `${bottom - top}px`;
    arrangeMarquee.classList.add('on');

    // Touching counts, the way it does in Figma: a widget does not have to be
    // wholly inside the box, which matters for one as wide as the search bar.
    const touched = marquee.candidates
        .filter(({ rect }) => rect.left < right && rect.right > left && rect.top < bottom && rect.bottom > top)
        .map(({ el }) => el);

    setArrangeSelection(new Set([...marquee.base, ...touched]));
});

['pointerup', 'pointercancel'].forEach(type => document.addEventListener(type, () => {
    if (!marquee) return;
    marquee = null;
    arrangeMarquee.classList.remove('on');
}));

// ---------------------------
// Dragging
// ---------------------------
let arrangeDrag = null;

function centreOffsets(rect) {
    return {
        x: window.innerWidth / 2 - rect.width / 2,
        y: window.innerHeight / 2 - rect.height / 2,
    };
}

arrangeTargets.forEach(el => {
    el.addEventListener('pointerdown', e => {
        if (!document.body.classList.contains('arranging') || e.button !== 0) return;
        e.preventDefault();

        // Shift+click adds or removes one widget without moving anything.
        if (e.shiftKey) {
            const next = new Set(arrangeSelection);
            if (!next.delete(el)) next.add(el);
            setArrangeSelection(next);
            return;
        }

        if (!arrangeSelection.has(el)) setArrangeSelection([el]);

        // Every rect is read before any widget is touched, so taking one off
        // its centring class cannot shift what the next one measures.
        const items = [...arrangeSelection]
            .filter(member => member === el || !member.classList.contains('widget-hidden'))
            .map(member => ({ el: member, rect: member.getBoundingClientRect() }));

        // The box around everything being moved. It is what gets clamped to
        // the window and snapped, as if the selection were one widget — for a
        // single widget it is simply that widget's own rect.
        const box = {
            left: Math.min(...items.map(i => i.rect.left)),
            top: Math.min(...items.map(i => i.rect.top)),
            right: Math.max(...items.map(i => i.rect.right)),
            bottom: Math.max(...items.map(i => i.rect.bottom)),
        };

        items.forEach(item => {
            // Take over from the centring classes, which use !important, so the
            // move is a plain left/top change rather than a fight with the CSS.
            item.el.classList.remove('horizontal-center', 'vertical-center');
            item.el.style.left = `${item.rect.left}px`;
            item.el.style.top = `${item.rect.top}px`;
            item.el.style.right = 'unset';
            item.el.style.bottom = 'unset';
            item.el.classList.add('arrange-dragging');

            // Where this widget sits inside the box, which is what stays fixed
            // while the box moves.
            item.dx = item.rect.left - box.left;
            item.dy = item.rect.top - box.top;
        });

        arrangeDrag = {
            el,
            items,
            grabX: e.clientX - box.left,
            grabY: e.clientY - box.top,
            width: box.right - box.left,
            height: box.bottom - box.top,
            alignTargets: captureAlignTargets(),
        };

        el.setPointerCapture(e.pointerId);
    });

    el.addEventListener('pointermove', e => {
        if (!arrangeDrag || arrangeDrag.el !== el) return;

        const { width, height } = arrangeDrag;
        const centre = centreOffsets({ width, height });

        let left = clamp(e.clientX - arrangeDrag.grabX, 0, window.innerWidth - width);
        let top = clamp(e.clientY - arrangeDrag.grabY, 0, window.innerHeight - height);

        const snapX = Math.abs(left - centre.x) <= ARRANGE_SNAP;
        const snapY = Math.abs(top - centre.y) <= ARRANGE_SNAP;
        if (snapX) left = centre.x;
        if (snapY) top = centre.y;
        showGuides(snapX, snapY);

        // Widget-to-widget alignment fills in whichever axis the centre
        // snap above left alone — an axis it already claimed keeps that
        // result rather than being pulled off it toward some other widget.
        const { bestX, bestY } = snapToAlignTargets(left, top, width, height, arrangeDrag.alignTargets);
        const alignGuides = [];
        if (!snapX && bestX) {
            left += bestX.delta;
            alignGuides.push({
                type: 'v', x: bestX.line,
                a: Math.min(top, bestX.r.T), b: Math.max(top + height, bestX.r.B),
            });
        }
        if (!snapY && bestY) {
            top += bestY.delta;
            alignGuides.push({
                type: 'h', y: bestY.line,
                a: Math.min(left, bestY.r.L), b: Math.max(left + width, bestY.r.R),
            });
        }
        drawAlignGuides(alignGuides);

        arrangeDrag.items.forEach(item => {
            item.el.style.left = `${left + item.dx}px`;
            item.el.style.top = `${top + item.dy}px`;
        });
    });

    ['pointerup', 'pointercancel'].forEach(type => el.addEventListener(type, () => {
        if (!arrangeDrag || arrangeDrag.el !== el) return;
        const { items } = arrangeDrag;
        arrangeDrag = null;

        showGuides(false, false);
        clearAlignGuides();

        // A widget moved on its own counts as centred anywhere inside the snap
        // distance, as it always has. One moved as part of a group has to be
        // on the line itself: the group was placed as a whole, and pulling
        // whichever members happened to land near the middle onto it would
        // shift them against the ones beside them.
        const centreTolerance = items.length > 1 ? 1 : ARRANGE_SNAP;

        // Measured before any is placed, for the same reason as on the way in.
        items.forEach(item => { item.rect = item.el.getBoundingClientRect(); });

        items.forEach(({ el: member, rect }) => {
            member.classList.remove('arrange-dragging');

            const centre = centreOffsets(rect);

            // Anchor to whichever edge the widget ended up nearer, so it keeps
            // its relationship to that edge when the window changes size.
            let horizontal = 'left';
            let horizontalPx = rect.left;
            if (Math.abs(rect.left - centre.x) <= centreTolerance) {
                horizontal = 'horizontal-center';
                horizontalPx = 0;
            } else if (rect.left > window.innerWidth - rect.right) {
                horizontal = 'right';
                horizontalPx = window.innerWidth - rect.right;
            }

            let vertical = 'top';
            let verticalPx = rect.top;
            if (Math.abs(rect.top - centre.y) <= centreTolerance) {
                vertical = 'vertical-center';
                verticalPx = 0;
            } else if (rect.top > window.innerHeight - rect.bottom) {
                vertical = 'bottom';
                verticalPx = window.innerHeight - rect.bottom;
            }

            widgetPositionControls.get(member.id).place(horizontal, horizontalPx, vertical, verticalPx);
        });
    }));
});
