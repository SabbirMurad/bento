// Exercises the percentage conversion in assets/js/settings.js, including the
// one-way trip that every existing install makes the first time it loads a
// position saved in pixels.
//
// The browser is a poor place to check this: the interesting case is a window
// that is not the one in front of you, and the conversion happens once and then
// looks like it was always that way.
const fs = require('fs');
const path = require('path');

const SRC = fs.readFileSync(path.resolve(__dirname, '../assets/js/settings.js'), 'utf8');

// The three helpers are pure, so they can be lifted out and run on their own —
// and lifting them out of the file means this tests the shipped source rather
// than a copy of it that can drift.
function grab(name) {
    const start = SRC.indexOf(`function ${name}(`);
    if (start < 0) throw new Error(`${name} is not in settings.js any more`);
    const end = SRC.indexOf('\n}', start);
    return SRC.slice(start, end + 2);
}

eval([grab('toPercent'), grab('fromPercent'), grab('convertStoredPixels')].join('\n'));

let failures = 0;
function check(label, actual, expected) {
    const a = JSON.stringify(actual);
    const e = JSON.stringify(expected);
    if (a === e) {
        console.log(`ok    ${label}`);
        return;
    }
    failures++;
    console.log(`FAIL  ${label}\n        got  ${a}\n        want ${e}`);
}

const laptop = { width: 1440, height: 900 };
const monitor = { width: 2560, height: 1440 };

// ---------------------------
// The arithmetic
// ---------------------------
check('120px of 1440 is 8.333%', toPercent(120, 1440), '8.333%');
check('a zero basis does not divide by it', toPercent(120, 0), '0%');
check('back to px on the same screen', Math.round(fromPercent('8.333%', 1440)), 120);
check('back to px on a wider one', Math.round(fromPercent('8.333%', 2560)), 213);

// ---------------------------
// What an existing install has stored
// ---------------------------
const saved = {
    horizontal: 'left', left: '120px', right: 'unset', leftVal: '120', rightVal: '',
    vertical: 'bottom', top: 'unset', bottom: '213px', topVal: '', bottomVal: '213',
};

const migrated = JSON.parse(JSON.stringify(saved));
check('it reports having converted', convertStoredPixels(migrated, laptop), true);
check('left became a percentage', migrated.left, '8.333%');
check('bottom became a percentage', migrated.bottom, '23.667%');
check('unset is left alone', [migrated.right, migrated.top], ['unset', 'unset']);
check('the legacy px copies are untouched', [migrated.leftVal, migrated.bottomVal], ['120', '213']);

// Read again on any later load, on any screen: there is nothing left to do.
const again = JSON.parse(JSON.stringify(migrated));
check('a second pass converts nothing', convertStoredPixels(again, monitor), false);
check('and changes nothing', again, migrated);

// ---------------------------
// The point of the exercise
// ---------------------------
const wasAt = [
    Math.round((parseFloat(saved.left) / laptop.width) * 1000),
    Math.round((parseFloat(saved.bottom) / laptop.height) * 1000),
];
const nowAt = [
    Math.round((fromPercent(migrated.left, monitor.width) / monitor.width) * 1000),
    Math.round((fromPercent(migrated.bottom, monitor.height) / monitor.height) * 1000),
];
check('the same fraction of a 2560x1440 screen', nowAt, wasAt);
console.log(`        1440x900 → left ${Math.round(fromPercent(migrated.left, laptop.width))}px, `
    + `bottom ${Math.round(fromPercent(migrated.bottom, laptop.height))}px`);
console.log(`        2560x1440 → left ${Math.round(fromPercent(migrated.left, monitor.width))}px, `
    + `bottom ${Math.round(fromPercent(migrated.bottom, monitor.height))}px`);

// ---------------------------
// The shapes that are not a plain pixel value
// ---------------------------
const odd = { left: '0', right: undefined, top: '', bottom: '7.5%' };
convertStoredPixels(odd, laptop);
check('a bare zero still converts', odd.left, '0%');
check('missing and empty stay as they were', [odd.right, odd.top], [undefined, '']);
check('an already-converted value is not converted twice', odd.bottom, '7.5%');

// A bundled preset ships pixels too, and reaches this the same way: through
// restoreBackup, into localStorage, and out again on the reload after it.
const preset = { horizontal: 'right', right: '12px', vertical: 'top', top: '72px' };
convertStoredPixels(preset, laptop);
check('a preset applied on a laptop', [preset.right, preset.top], ['0.833%', '8%']);

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
