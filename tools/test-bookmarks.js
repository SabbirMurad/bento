// Exercises the bookmark tree bookkeeping in assets/js/bookmark.js: the saved
// order applied on load, and the in-memory tree the grid is redrawn from after
// a drag.
//
// That model is the part a browser is a poor place to check. A reorder and a
// move both write to chrome.storage.sync and chrome.bookmarks asynchronously
// with nothing reporting back, so what the grid shows a moment later comes
// from this tree rather than from either of them — and if it disagrees, the
// tile you just dropped springs back to where it was.
const fs = require('fs');
const path = require('path');

const SRC = fs.readFileSync(path.resolve(__dirname, '../assets/js/bookmark.js'), 'utf8');

// Lifted out of the file rather than copied into it, so this cannot drift from
// what ships. They read and write module-level state, which the declarations
// below stand in for.
function grab(name) {
    const start = SRC.indexOf(`function ${name}(`);
    if (start < 0) throw new Error(`${name} is not in bookmark.js any more`);
    const end = SRC.indexOf('\n}', start);
    return SRC.slice(start, end + 2);
}

let bookmarkRoot = [];
let bookmarkById = new Map();
let bookmarkBarId = null;
let bookmarkOtherId = null;

eval([
    grab('applyCustomOrder'),
    grab('reorderInModel'),
    grab('moveInModel'),
    grab('childIdsOf'),
    grab('orderableIds'),
].join('\n'));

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

const folder = (id, title, children = []) => ({ id, title, url: null, children });
const link = (id, title) => ({ id, title, url: `https://${title}.example`, children: [] });

// A bar with three links and a folder, plus Other Bookmarks beside it — the
// shape loadBookmarks hands over.
function freshTree() {
    const refs = folder('20', 'Refs', [link('21', 'mdn'), link('22', 'specs')]);
    const work = folder('10', 'Work', [link('11', 'jira'), link('12', 'repo'), refs]);
    const other = folder('2', 'Other Bookmarks', [link('30', 'saved')]);

    bookmarkBarId = '1';
    bookmarkOtherId = '2';
    bookmarkRoot = [link('3', 'docs'), work, link('4', 'mail'), other];

    bookmarkById = new Map();
    (function index(nodes) {
        nodes.forEach(node => {
            bookmarkById.set(node.id, node);
            index(node.children);
        });
    })(bookmarkRoot);

    return { work, refs, other };
}

const ids = list => list.map(node => node.id);

// ---------------------------
// The saved order, applied on load
// ---------------------------
{
    const bar = folder('1', 'Bar', [link('a', 'a'), link('b', 'b'), link('c', 'c')]);
    applyCustomOrder([bar], { 1: ['c', 'a'] });
    check('saved order first, anything new after', ids(bar.children), ['c', 'a', 'b']);

    const untouched = folder('1', 'Bar', [link('a', 'a'), link('b', 'b')]);
    applyCustomOrder([untouched], {});
    check('no saved order leaves Chrome\'s own', ids(untouched.children), ['a', 'b']);

    const stale = folder('1', 'Bar', [link('a', 'a')]);
    applyCustomOrder([stale], { 1: ['gone', 'a'] });
    check('an id that no longer exists is dropped', ids(stale.children), ['a']);
}

// ---------------------------
// Reordering
// ---------------------------
{
    const { work } = freshTree();
    reorderInModel('10', ['20', '11', '12']);
    check('a folder reorders', ids(work.children), ['20', '11', '12']);
}

{
    freshTree();
    // The top level is the bar, so a reorder there rewrites bookmarkRoot.
    reorderInModel('1', ['10', '3', '4', '2']);
    check('the top level reorders', ids(bookmarkRoot), ['10', '3', '4', '2']);
    check('and Other stays out of the saved order', childIdsOf('1'), ['10', '3', '4']);
}

{
    freshTree();
    // A tile dropped past Other Bookmarks. Other is pinned to the end, so it
    // does not end up stranded among the bar's own items.
    reorderInModel('1', ['10', '4', '2', '3']);
    check('Other is pinned last however it is dropped', ids(bookmarkRoot), ['10', '4', '3', '2']);
    check('and still out of the saved order', childIdsOf('1'), ['10', '4', '3']);
}

// ---------------------------
// Moving between folders
// ---------------------------
{
    const { work } = freshTree();
    moveInModel('3', '1', '10');
    check('gone from the top level', ids(bookmarkRoot), ['10', '4', '2']);
    check('arrived in the folder', ids(work.children), ['11', '12', '20', '3']);
    check('source order written without it', childIdsOf('1'), ['10', '4']);
    check('destination order written with it', childIdsOf('10'), ['11', '12', '20', '3']);
}

{
    const { other } = freshTree();
    moveInModel('3', '1', '2');
    check('into Other Bookmarks', ids(other.children), ['30', '3']);
    check('and out of the bar', ids(bookmarkRoot), ['10', '4', '2']);
}

{
    const { work, refs } = freshTree();
    moveInModel('11', '10', '20');
    check('one folder into another', ids(refs.children), ['21', '22', '11']);
    check('leaving the first', ids(work.children), ['12', '20']);
}

{
    freshTree();
    moveInModel('does-not-exist', '1', '10');
    check('an unknown id changes nothing', ids(bookmarkRoot), ['3', '10', '4', '2']);
}

console.log(failures ? `\n${failures} FAILED` : '\nall passed');
process.exit(failures ? 1 : 0);
