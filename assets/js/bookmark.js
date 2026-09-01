// Bookmarks, as a launcher.
//
// One icon on the page, and clicking it takes the whole screen the way the
// Google panel does: a centred grid of tiles over a blurred wallpaper. The
// tree is walked one folder at a time — a folder is a tile you open, and a
// breadcrumb walks you back out — rather than hung off the page as hover
// flyouts.
//
// That replaces both of the presentations this file used to carry: the bar
// across the top, with its overflow folder and the width arithmetic that kept
// it on one line, and the compact mode that collapsed the bar to one icon and
// opened the tree in a sidebar. Everything underneath the presentation is
// unchanged: the tree read, the saved order, and the drag that writes both
// back to chrome.storage.sync and chrome.bookmarks.

// One key per folder, holding that folder's children in the order they should
// be drawn. Chrome's own order is not touched by a reorder — only by a move.
const BOOKMARK_ORDER_PREFIX = 'bm_order_';

// How long a folder has to be hovered mid-drag before the grid opens it, the
// same spring-load the old flyouts had. Long enough that crossing a folder on
// the way somewhere else does not trigger it.
const BOOKMARK_SPRING_MS = 600;

const bookmarkBtn = document.getElementById('bookmark-btn');
const bookmarkOverlay = document.getElementById('bookmark-overview-overlay');
const bookmarkGrid = bookmarkOverlay && bookmarkOverlay.querySelector('.item-container');
const bookmarkCrumbs = bookmarkOverlay && bookmarkOverlay.querySelector('.bookmark-crumbs');

// The top level is not a real folder. It is the bookmarks bar's own children
// plus Other Bookmarks on the end, which is exactly what the bar used to show.
const BOOKMARK_ROOT_TITLE = 'Bookmarks';

let bookmarkRoot = [];
// The folders we have opened into, outermost first. Empty means the top level.
let bookmarkPath = [];
// id -> node, so a folder can be found without walking the tree again.
let bookmarkById = new Map();
// The bookmarks bar's own id, which is the folder the top level reorders.
let bookmarkBarId = null;
// Other Bookmarks. It is drawn at the top level beside the bar's children but
// is not one of them, so it neither moves nor appears in the bar's saved
// order — it is a place to put things, pinned on the end.
let bookmarkOtherId = null;

// ---------------------------
// Reading the tree
// ---------------------------
function applyCustomOrder(nodes, savedOrders) {
    for (const node of nodes) {
        if (!node.children || node.children.length === 0) continue;

        const order = savedOrders[node.id];
        if (order) {
            const byId = Object.fromEntries(node.children.map(c => [c.id, c]));
            const reordered = order.filter(id => byId[id]).map(id => byId[id]);
            const unseen = node.children.filter(c => !order.includes(c.id));
            node.children = [...reordered, ...unseen];
        }

        applyCustomOrder(node.children, savedOrders);
    }
}

function processBookmarks(nodes) {
    return nodes.map(node => ({
        id: node.id,
        title: node.title,
        url: node.url || null,
        children: node.children && node.children.length ? processBookmarks(node.children) : [],
    }));
}

function indexBookmarks(nodes) {
    for (const node of nodes) {
        bookmarkById.set(node.id, node);
        if (node.children.length) indexBookmarks(node.children);
    }
}

function loadBookmarks(callback) {
    chrome.bookmarks.getTree(tree => {
        const processed = processBookmarks(tree);

        chrome.storage.sync.get(null, allStorage => {
            const savedOrders = {};
            for (const key of Object.keys(allStorage)) {
                if (key.startsWith(BOOKMARK_ORDER_PREFIX)) {
                    savedOrders[key.slice(BOOKMARK_ORDER_PREFIX.length)] = allStorage[key];
                }
            }

            applyCustomOrder(processed, savedOrders);
            callback(processed);
        });
    });
}

function saveBookmarkOrder(folderId, ids) {
    if (!folderId) return;
    chrome.storage.sync.set({ [BOOKMARK_ORDER_PREFIX + folderId]: ids });
}

// ---------------------------
// Where we are looking
// ---------------------------
function currentFolder() {
    return bookmarkPath.length ? bookmarkPath[bookmarkPath.length - 1] : null;
}

function currentNodes() {
    const folder = currentFolder();
    return folder ? folder.children : bookmarkRoot;
}

// The folder a reorder in the current view writes to. At the top level that is
// the bookmarks bar: Other Bookmarks is shown alongside the bar's children but
// is not one of them, which is why its tile does not take part in a reorder.
function currentFolderId() {
    const folder = currentFolder();
    return folder ? folder.id : bookmarkBarId;
}

function openBookmarkFolder(node) {
    bookmarkPath.push(node);
    renderBookmarkGrid();
}

// ---------------------------
// Dragging
// ---------------------------
// { el, sourceFolderId } for the tile in flight.
let draggedBookmark = null;
// Set by a folder tile's own drop handler, which fires before dragend. Without
// it the drop would be read as a reorder of the folder we are looking at,
// because that is the grid the pointer was over.
let dropIntoFolderId = null;

function clearDropTargets() {
    document.querySelectorAll('.bookmark-tile.bm-drop-target')
        .forEach(tile => tile.classList.remove('bm-drop-target'));
}

// The grid wraps, so an insertion point cannot be found on the vertical axis
// alone the way it could in the old single-column flyouts. Reading order: a
// tile on a lower row is always after the pointer, one on a higher row always
// before, and within a row it is which side of the midpoint the pointer is on.
function tileAfterPointer(x, y) {
    return [...bookmarkGrid.children].find(tile => {
        if (tile === draggedBookmark.el) return false;

        const rect = tile.getBoundingClientRect();
        if (y < rect.top) return true;
        if (y > rect.bottom) return false;
        return x < rect.left + rect.width / 2;
    }) || null;
}

function gridIds() {
    return [...bookmarkGrid.children].map(tile => tile.dataset.bmId).filter(Boolean);
}

// Keeps the in-memory tree saying what the grid says, so the next render draws
// what was just dropped rather than snapping back to the order it was loaded
// with. Reloading the tree instead would race the move and the order write,
// both of which are async and neither of which reports back.
function reorderInModel(folderId, ids) {
    const folder = folderId === bookmarkBarId ? null : bookmarkById.get(folderId);
    const list = folder ? folder.children : bookmarkRoot;

    const byId = new Map(list.map(node => [node.id, node]));
    const reordered = ids.map(id => byId.get(id)).filter(Boolean);
    const rest = list.filter(node => !ids.includes(node.id));
    let next = [...reordered, ...rest];

    // Other Bookmarks stays on the end of the top level. It is a place to put
    // things rather than one of the bar's own items, so a tile dropped past it
    // must not leave it stranded in the middle of them.
    if (!folder && bookmarkOtherId) {
        const other = next.find(node => node.id === bookmarkOtherId);
        if (other) next = [...next.filter(node => node.id !== bookmarkOtherId), other];
    }

    if (folder) folder.children = next;
    else bookmarkRoot = next;
}

function moveInModel(id, sourceFolderId, destFolderId) {
    const node = bookmarkById.get(id);
    if (!node) return;

    const source = sourceFolderId === bookmarkBarId ? null : bookmarkById.get(sourceFolderId);
    const sourceList = source ? source.children : bookmarkRoot;
    const pruned = sourceList.filter(child => child.id !== id);
    if (source) source.children = pruned;
    else bookmarkRoot = pruned;

    const dest = destFolderId === bookmarkBarId ? null : bookmarkById.get(destFolderId);
    if (dest) dest.children = [...dest.children, node];
    else bookmarkRoot = [...bookmarkRoot, node];
}

function childIdsOf(folderId) {
    const folder = folderId === bookmarkBarId ? null : bookmarkById.get(folderId);
    return orderableIds((folder ? folder.children : bookmarkRoot).map(node => node.id));
}

// Other Bookmarks sits in the top-level list but not in the bar's saved order.
function orderableIds(ids) {
    return ids.filter(id => id !== bookmarkOtherId);
}

document.addEventListener('dragend', () => {
    if (!draggedBookmark) return;

    const { el, sourceFolderId } = draggedBookmark;
    const id = el.dataset.bmId;
    // A folder tile that was dropped on wins over the grid the pointer happened
    // to be inside.
    const destFolderId = dropIntoFolderId || bookmarkGrid.dataset.folderId;

    el.classList.remove('bm-dragging');
    clearDropTargets();
    draggedBookmark = null;
    dropIntoFolderId = null;

    if (!destFolderId || !id) return;

    if (sourceFolderId === destFolderId) {
        const ids = gridIds();
        reorderInModel(destFolderId, ids);
        saveBookmarkOrder(destFolderId, orderableIds(ids));
    } else {
        // Chrome's own tree is only touched when a bookmark actually changes
        // folder. A reorder is ours alone, kept in bm_order_.
        chrome.bookmarks.move(id, { parentId: destFolderId });
        moveInModel(id, sourceFolderId, destFolderId);
        saveBookmarkOrder(sourceFolderId, childIdsOf(sourceFolderId));
        saveBookmarkOrder(destFolderId, childIdsOf(destFolderId));
    }

    renderBookmarkGrid();
});

// ---------------------------
// Tiles
// ---------------------------
// The icon and label every bookmark tile carries. Built rather than
// interpolated into innerHTML: a title is whatever the page that was saved
// called itself, so one holding a quote or an angle bracket would otherwise be
// parsed as markup here instead of shown as text. The <img> is left unlabelled
// on purpose — the span beside it already names the link, and an alt repeating
// it only makes a screen reader read the same thing twice.
function fillBookmarkLink(item, node) {
    const icon = document.createElement('img');
    icon.alt = '';
    applyLinkIcon(icon, node.url, node.title);

    const label = document.createElement('span');
    label.textContent = node.title || node.url;

    item.replaceChildren(icon, label);
}

function folderTileIcon() {
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M3 7a2 2 0 0 1 2-2h3.5l2 2.5H19a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z');
    icon.appendChild(path);

    return icon;
}

function makeBookmarkDraggable(tile, node) {
    tile.draggable = true;
    tile.dataset.bmId = node.id;

    tile.addEventListener('dragstart', e => {
        draggedBookmark = { el: tile, sourceFolderId: bookmarkGrid.dataset.folderId };
        tile.classList.add('bm-dragging');
        e.stopPropagation();
    });
}

function bookmarkLinkTile(node) {
    const tile = document.createElement('a');
    tile.className = 'item bookmark-tile';
    tile.href = node.url;
    tile.title = node.title || node.url;
    fillBookmarkLink(tile, node);
    makeBookmarkDraggable(tile, node);
    return tile;
}

function bookmarkFolderTile(node, { draggable = true } = {}) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'item bookmark-tile bookmark-tile-folder';
    tile.title = node.title || 'Folder';

    const label = document.createElement('span');
    label.textContent = node.title || 'Folder';
    tile.replaceChildren(folderTileIcon(), label);

    tile.addEventListener('click', () => openBookmarkFolder(node));

    if (draggable) makeBookmarkDraggable(tile, node);
    else tile.dataset.bmId = node.id;

    let springTimer = null;

    const cancelSpring = () => {
        clearTimeout(springTimer);
        springTimer = null;
    };

    tile.addEventListener('dragover', e => {
        if (!draggedBookmark || draggedBookmark.el === tile) return;
        e.preventDefault();
        e.stopPropagation();
        tile.classList.add('bm-drop-target');

        // Spring-load. The grid is redrawn under the drag, which is safe only
        // because renderBookmarkGrid puts the tile in flight back rather than
        // building a new one for it — see the note there.
        if (springTimer) return;
        springTimer = setTimeout(() => {
            springTimer = null;
            openBookmarkFolder(node);
        }, BOOKMARK_SPRING_MS);
    });

    tile.addEventListener('dragleave', () => {
        tile.classList.remove('bm-drop-target');
        cancelSpring();
    });

    tile.addEventListener('drop', e => {
        if (!draggedBookmark || draggedBookmark.el === tile) return;
        e.preventDefault();
        e.stopPropagation();
        cancelSpring();
        dropIntoFolderId = node.id;
    });

    return tile;
}

// ---------------------------
// Drawing the grid
// ---------------------------
function renderBookmarkCrumbs() {
    const titles = [BOOKMARK_ROOT_TITLE, ...bookmarkPath.map(node => node.title || 'Folder')];
    const parts = [];

    titles.forEach((title, depth) => {
        if (depth) {
            const separator = document.createElement('span');
            separator.className = 'bookmark-crumb-sep';
            separator.textContent = '›';
            separator.setAttribute('aria-hidden', 'true');
            parts.push(separator);
        }

        const crumb = document.createElement('button');
        crumb.type = 'button';
        crumb.className = 'bookmark-crumb';
        crumb.textContent = title;

        // The last one is where you already are, so it names the place rather
        // than offering to go there.
        if (depth === titles.length - 1) {
            crumb.disabled = true;
            crumb.setAttribute('aria-current', 'true');
        } else {
            crumb.addEventListener('click', () => {
                bookmarkPath = bookmarkPath.slice(0, depth);
                renderBookmarkGrid();
            });
        }

        parts.push(crumb);
    });

    bookmarkCrumbs.replaceChildren(...parts);
}

function renderBookmarkGrid() {
    if (!bookmarkGrid) return;

    renderBookmarkCrumbs();

    const nodes = currentNodes();
    const tiles = nodes.map(node => (node.url
        ? bookmarkLinkTile(node)
        : bookmarkFolderTile(node, { draggable: node.id !== bookmarkOtherId })));

    // Spring-loading redraws the grid in the middle of a drag. The tile in
    // flight has to come through as the same element: HTML5 drag events are
    // bound to the node the drag started on, so a fresh tile in its place
    // would leave dragend firing on something detached and the drop lost.
    if (draggedBookmark && !nodes.some(node => node.id === draggedBookmark.el.dataset.bmId)) {
        tiles.push(draggedBookmark.el);
    }

    if (!tiles.length) {
        const empty = document.createElement('p');
        empty.className = 'bookmark-empty';
        empty.textContent = 'Nothing in here.';
        bookmarkGrid.replaceChildren(empty);
    } else {
        bookmarkGrid.replaceChildren(...tiles);
    }

    bookmarkGrid.dataset.folderId = currentFolderId() || '';
}

// A drop on the grid's own background is a reorder, and the browser only
// treats it as a drop at all if the dragover is prevented.
if (bookmarkGrid) {
    bookmarkGrid.addEventListener('dragover', e => {
        if (!draggedBookmark) return;
        e.preventDefault();

        const next = tileAfterPointer(e.clientX, e.clientY);
        if (next) bookmarkGrid.insertBefore(draggedBookmark.el, next);
        else bookmarkGrid.appendChild(draggedBookmark.el);
    });

    bookmarkGrid.addEventListener('drop', e => {
        if (draggedBookmark) e.preventDefault();
    });
}

// ---------------------------
// Opening and closing
// ---------------------------
function openBookmarkPanel() {
    if (!bookmarkOverlay) return;

    bookmarkOverlay.classList.remove('hidden');
    bookmarkOverlay.classList.add('show');
    document.body.classList.add('bookmark-open');
    if (bookmarkBtn) bookmarkBtn.setAttribute('aria-expanded', 'true');
}

function closeBookmarkPanel() {
    if (!bookmarkOverlay || !bookmarkOverlay.classList.contains('show')) return;

    bookmarkOverlay.classList.remove('show');
    document.body.classList.remove('bookmark-open');
    if (bookmarkBtn) bookmarkBtn.setAttribute('aria-expanded', 'false');

    setTimeout(() => bookmarkOverlay.classList.add('hidden'), 250);

    // Back to the top level for next time. Reopening two folders deep, into a
    // place you left days ago, is not where anyone means to start.
    if (bookmarkPath.length) {
        bookmarkPath = [];
        renderBookmarkGrid();
    }
}

if (bookmarkBtn) {
    bookmarkBtn.addEventListener('click', () => {
        if (bookmarkOverlay.classList.contains('show')) closeBookmarkPanel();
        else openBookmarkPanel();
    });
}

if (bookmarkOverlay) {
    bookmarkOverlay.addEventListener('click', e => {
        if (e.target === bookmarkOverlay) closeBookmarkPanel();
    });

    // A link followed from here navigates the tab away; closing the panel too
    // is only for the ctrl/cmd-click case, where the tab stays put and the
    // panel would otherwise be left open over it.
    bookmarkGrid.addEventListener('click', e => {
        if (e.target.closest('a')) closeBookmarkPanel();
    });
}

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeBookmarkPanel();
});

// Ctrl+B (Cmd+B on a Mac) opens the panel from anywhere on the page, with the
// icon showing or hidden — it is the fastest way to the tree either way.
document.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
    if (e.key.toLowerCase() !== 'b') return;

    e.preventDefault();

    // Every fixed overlay lives at the same depth, so leaving one of the
    // others open would stack two (or three) sheets of glass on top of
    // each other.
    if (typeof closeSettings === 'function') closeSettings();
    if (typeof closeConsole === 'function') closeConsole();
    if (typeof closeGooglePanel === 'function') closeGooglePanel();
    if (typeof closeTodoPanel === 'function') closeTodoPanel();

    openBookmarkPanel();
});

// ---------------------------
// Start
// ---------------------------
loadBookmarks(tree => {
    const bar = tree[0].children[0];
    const other = tree[0].children[1];

    bookmarkBarId = bar.id;
    bookmarkOtherId = other.id;
    // The bar's children, then Other Bookmarks as one more folder — the same
    // two groups the bar across the top used to show.
    bookmarkRoot = [...bar.children, other];

    bookmarkById = new Map();
    indexBookmarks(bookmarkRoot);

    renderBookmarkGrid();
});
