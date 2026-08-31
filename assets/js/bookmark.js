let bookmarkDragActive = false;
let draggedBookmark = null; // { el, sourceFolderId, sourceContainer }

// Matches the opacity/transform transition on .bookmark-children.
const BOOKMARK_CHILDREN_CLOSE_DELAY = 200;

// How close a menu is allowed to get to the edge of the screen.
const MENU_VIEWPORT_MARGIN = 12;

// Below this a capped menu is more frustrating than one that overhangs, so it
// is left to overhang instead.
const MENU_MIN_HEIGHT = 120;

function resetChildrenPosition(childrenContainer) {
    childrenContainer.style.top = '';
    childrenContainer.style.bottom = '';
    childrenContainer.style.left = '';
    childrenContainer.style.right = '';
    childrenContainer.style.maxHeight = '';
}

// The cap in bookmark.css is written for a menu hanging off the top bar. This
// is the real figure, measured from where the menu actually ended up — which
// depends on whether it had to be flipped to open upwards.
//
// Only menus that scroll may be capped. The stylesheet holds overflow back
// from any menu containing a sub-folder, so that its flyout is not clipped;
// capping one of those would hide the overflow with no way to reach it, which
// is worse than letting it overhang.
function clampMenuHeight(childrenContainer, opensUpward) {
    if (childrenContainer.querySelector('.bookmark-folder')) return;

    childrenContainer.style.maxHeight = '';
    const rect = childrenContainer.getBoundingClientRect();

    const available = opensUpward
        ? rect.bottom - MENU_VIEWPORT_MARGIN
        : window.innerHeight - rect.top - MENU_VIEWPORT_MARGIN;

    if (rect.height <= available) return;
    childrenContainer.style.maxHeight = `${Math.max(available, MENU_MIN_HEIGHT)}px`;
}

// classList.remove('show') starts the fade; the position offsets that flip a
// submenu away from the screen edge stay put until the fade finishes, or a
// flipped submenu would visibly snap back to its default corner mid-fade.
function closeChildren(childrenContainer) {
    clearTimeout(childrenContainer._closeTimer);
    childrenContainer.classList.remove('show');
    childrenContainer._closeTimer = setTimeout(
        () => resetChildrenPosition(childrenContainer),
        BOOKMARK_CHILDREN_CLOSE_DELAY
    );
}

function positionAndShowChildren(childrenContainer, isTopLevel) {
    clearTimeout(childrenContainer._closeTimer);
    childrenContainer.style.visibility = 'hidden';
    resetChildrenPosition(childrenContainer);
    childrenContainer.classList.add('show');

    const rect = childrenContainer.getBoundingClientRect();
    let opensUpward = false;

    if (rect.bottom > window.innerHeight - 4) {
        opensUpward = true;
        childrenContainer.style.top = 'unset';
        childrenContainer.style.bottom = isTopLevel ? '100%' : '0';
    }

    if (rect.right > window.innerWidth - 4) {
        childrenContainer.style.left = 'unset';
        childrenContainer.style.right = isTopLevel ? '0' : 'calc(100% + 8px)';
    }

    clampMenuHeight(childrenContainer, opensUpward);
    childrenContainer.style.visibility = '';
}

// isTopLevel is stored on the folder itself, and read fresh on every hover,
// rather than captured once here — a folder that started life on the bar
// stops being top-level once bookmark.js's overflow menu relocates it one
// level deeper (see setTopLevelChrome), and its flyout has to switch from
// "bar folder near the screen edge" positioning to "nested flyout" or it
// opens on top of its own siblings instead of beside them.
function attachSmartHover(folder, childrenContainer, isTopLevel) {
    folder._isTopLevel = isTopLevel;
    let springTimer = null;

    folder.addEventListener('mouseenter', () => {
        // An empty folder has nothing to show but its own padding — leave it
        // closed on a plain hover. Dragging a bookmark over it still opens it
        // below, since dropping into an empty folder is the one time it is
        // worth opening anyway.
        if (!childrenContainer.childElementCount) return;
        positionAndShowChildren(childrenContainer, folder._isTopLevel);
    });

    folder.addEventListener('mouseleave', () => {
        if (bookmarkDragActive) return;
        closeChildren(childrenContainer);
    });

    // Spring-load: open folder automatically when hovering over it during a drag
    folder.addEventListener('dragenter', () => {
        if (!draggedBookmark) return;
        folder.classList.add('bm-drop-target');
        if (springTimer) return;
        springTimer = setTimeout(() => {
            positionAndShowChildren(childrenContainer, folder._isTopLevel);
            springTimer = null;
        }, 600);
    });

    folder.addEventListener('dragleave', (e) => {
        if (!folder.contains(e.relatedTarget)) {
            folder.classList.remove('bm-drop-target');
            clearTimeout(springTimer);
            springTimer = null;
        }
    });

    // Allow dropping directly on the folder title (not just inside the children panel)
    folder.addEventListener('dragover', (e) => {
        if (!draggedBookmark) return;
        if (draggedBookmark.el.contains(childrenContainer)) return; // prevent circular drop
        e.preventDefault();
        e.stopPropagation();
    });

    folder.addEventListener('drop', (e) => {
        if (!draggedBookmark) return;
        if (draggedBookmark.el.contains(childrenContainer)) return;
        e.preventDefault();
        e.stopPropagation();
        // Only append if not already inside this folder's children (dragover may have done it)
        if (draggedBookmark.el.parentElement !== childrenContainer) {
            childrenContainer.appendChild(draggedBookmark.el);
        }
    });
}

// Global dragend: handles both same-folder reorder and cross-folder move
document.addEventListener('dragend', () => {
    if (!draggedBookmark) return;
    const { el, sourceFolderId, sourceContainer } = draggedBookmark;
    const destContainer = el.parentElement;
    const destFolderId = destContainer?.dataset.folderId;

    el.classList.remove('bm-dragging');
    document.querySelectorAll('.bookmark-folder.bm-drop-target').forEach(f => f.classList.remove('bm-drop-target'));

    if (destFolderId) {
        const destIds = [...destContainer.children].map(c => c.dataset.bmId).filter(Boolean);

        if (sourceFolderId !== destFolderId) {
            // Physically move the Chrome bookmark to the new folder
            chrome.bookmarks.move(el.dataset.bmId, { parentId: destFolderId });
            // Update source folder stored order (item removed)
            const srcIds = [...sourceContainer.children].map(c => c.dataset.bmId).filter(Boolean);
            chrome.storage.sync.set({ [`bm_order_${sourceFolderId}`]: srcIds });
        }

        chrome.storage.sync.set({ [`bm_order_${destFolderId}`]: destIds });
    }

    // Close all open submenus so the state is clean after drag
    document.querySelectorAll('.bookmark-children.show').forEach(closeChildren);

    draggedBookmark = null;
    bookmarkDragActive = false;
});

function attachDragSort(container, folderId) {
    container.addEventListener('dragstart', (e) => {
        const item = e.target.closest('[data-bm-id]');
        if (!item || item.parentElement !== container) return;
        draggedBookmark = { el: item, sourceFolderId: folderId, sourceContainer: container };
        bookmarkDragActive = true;
        item.classList.add('bm-dragging');
        e.stopPropagation();
    });

    // Accept drops from any folder's children (cross-folder reorder)
    container.addEventListener('dragover', (e) => {
        if (!draggedBookmark) return;
        if (draggedBookmark.el.contains(container)) return; // prevent circular drop
        e.preventDefault();
        e.stopPropagation();
        const items = [...container.children].filter(c => c !== draggedBookmark.el);
        const nextItem = items.find(item => {
            const rect = item.getBoundingClientRect();
            return e.clientY < rect.top + rect.height / 2;
        });
        if (nextItem) {
            container.insertBefore(draggedBookmark.el, nextItem);
        } else {
            container.appendChild(draggedBookmark.el);
        }
    });
}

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
    let results = [];

    for (const node of nodes) {
        const item = {
            id: node.id,
            title: node.title,
            url: node.url || null,
            children: []
        };

        if (node.children && node.children.length > 0) {
            item.children = processBookmarks(node.children);
        }

        results.push(item);
    }

    return results;
}

function loadBookmarks(callback) {
    chrome.bookmarks.getTree((tree) => {
        const processedTree = processBookmarks(tree);
        chrome.storage.sync.get(null, (allStorage) => {
            const savedOrders = {};
            for (const key of Object.keys(allStorage)) {
                if (key.startsWith('bm_order_')) {
                    savedOrders[key.slice(9)] = allStorage[key];
                }
            }
            applyCustomOrder(processedTree, savedOrders);
            callback(processedTree);
        });
    });
}

// Must match the 64px `gap` on #bookmark-container in bookmark.css — that
// gap is what actually renders the space, this is what keeps content from
// being laid out into it in the first place.
const MIN_BAR_GAP = 64;

// Matches .container's own `gap` in bookmark.css: the space the overflow
// button itself needs held open once it's showing.
const BAR_ITEM_GAP = 12;

// Top-level bar items get the glass-card chip look; the same items shown
// inside a dropdown (nested folders, or this overflow menu) don't — that
// class carries a 30px padding meant for a standalone chip, not a menu row.
// Toggle it to match wherever the item currently lives.
//
// A folder also gets its own flyout's positioning switched here: see the
// comment on attachSmartHover for why that has to track the same move.
function setTopLevelChrome(item, isTopLevel) {
    if (!item.classList.contains("bookmark-folder")) {
        item.classList.toggle("glass-card", isTopLevel);
        return;
    }

    item.querySelector(".folder-title").classList.toggle("glass-card", isTopLevel);
    item._isTopLevel = isTopLevel;
}

function createOverflowFolder() {
    const folder = document.createElement("div");
    folder.className = "bookmark-folder bookmark-overflow";

    const title = document.createElement("div");
    title.className = "folder-title glass-card";
    title.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none">
            <defs><style>.cls-chevron{stroke:var(--bookmark-text-color);stroke-width:2;stroke-linecap:round;stroke-linejoin:round;}</style></defs>
            <polyline class="cls-chevron" points="13 17 18 12 13 7"></polyline>
            <polyline class="cls-chevron" points="6 17 11 12 6 7"></polyline>
        </svg>
    `;

    const children = document.createElement("div");
    children.className = "bookmark-children glass-card";

    folder.appendChild(title);
    folder.appendChild(children);
    attachSmartHover(folder, children, true);

    return { folder, children };
}

// Chrome's bookmarks bar hides whichever trailing items don't fit before the
// gap it keeps clear for "Other bookmarks", behind a ">>" menu, rather than
// wrapping. Re-run on every resize: it always resets to the full item order
// first and re-measures, so items move back out of the overflow menu once
// there's room for them again.
function layoutBookmarkBar(bookmarkContainer, mainContainer, otherContainer, overflowFolder, overflowChildren, items) {
    items.forEach((item) => {
        mainContainer.insertBefore(item, overflowFolder);
        setTopLevelChrome(item, true);
    });
    overflowFolder.style.display = "none";

    if (items.length === 0) return;

    const containerRect = bookmarkContainer.getBoundingClientRect();
    const otherWidth = otherContainer.getBoundingClientRect().width;
    const available = containerRect.width - otherWidth - MIN_BAR_GAP;

    const rightEdge = (item) => item.getBoundingClientRect().right - containerRect.left;

    const firstOverflow = items.findIndex((item) => rightEdge(item) > available);
    if (firstOverflow === -1) return;

    // Showing the button eats into the space left for items, so it can push
    // one or two more of them into overflow too — re-measure against it.
    overflowFolder.style.display = "";
    const chevronWidth = overflowFolder.getBoundingClientRect().width;
    const availableWithChevron = available - chevronWidth - BAR_ITEM_GAP;

    let cutoff = items.findIndex((item) => rightEdge(item) > availableWithChevron);
    if (cutoff === -1) cutoff = items.length;

    for (let i = cutoff; i < items.length; i++) {
        overflowChildren.appendChild(items[i]);
        setTopLevelChrome(items[i], false);
    }
}

loadBookmarks((tree) => {
    const bookmarkContainer = document.getElementById("bookmark-container");
    const main = renderMainBookmark(tree[0].children[0].children);
    const other = renderMainBookmark([tree[0].children[1]]);
    other.classList.add("other-bookmarks");
    bookmarkContainer.appendChild(main);
    bookmarkContainer.appendChild(other);

    const items = [...main.children];
    const { folder: overflowFolder, children: overflowChildren } = createOverflowFolder();
    main.appendChild(overflowFolder);

    const relayout = () => layoutBookmarkBar(bookmarkContainer, main, other, overflowFolder, overflowChildren, items);
    relayout();

    let resizeTimer = null;
    window.addEventListener("resize", () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(relayout, 100);
    });

    // Same two groups the bar itself shows — the bookmarks bar's own
    // children, plus "Other bookmarks" as one more folder — just laid out
    // as a list instead of a row.
    renderBookmarkSidebar([...tree[0].children[0].children, tree[0].children[1]]);
});


// The icon and label every bookmark link carries. Built rather than
// interpolated into innerHTML: a title is whatever the page that was saved
// called itself, so one holding a quote or an angle bracket would otherwise be
// parsed as markup here instead of shown as text. The <img> is left unlabelled
// on purpose — the span beside it already names the link, and an alt repeating
// it only makes a screen reader read the same thing twice.
function fillBookmarkLink(item, node) {
    const icon = document.createElement("img");
    icon.alt = "";
    applyLinkIcon(icon, node.url);

    const label = document.createElement("span");
    label.textContent = node.title || node.url;

    item.replaceChildren(icon, label);
}

function renderMainBookmark(nodes) {
    const container = document.createElement("div");
    container.classList.add("container");

    for (const node of nodes) {
        if (node.url) {
            const item = document.createElement("a");
            item.setAttribute("href", node.url);
            item.className = "bookmark-item";
            item.classList.add("glass-card");
            fillBookmarkLink(item, node);

            container.appendChild(item);
        }
        else {
            const folder = document.createElement("div");
            folder.className = "bookmark-folder";

            const title = document.createElement("div");
            title.className = "folder-title";
            title.classList.add("glass-card");

            const folderIcon = document.createElement("div");
            folderIcon.innerHTML = `
                <?xml version="1.0" encoding="UTF-8"?><svg id="Layer_1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 409.02 347.44"><defs><style>.cls-1{fill:var(--bookmark-text-color);}</style></defs><path class="cls-1" d="M0,303.29V44.6C4.66,19.56,23.49,2.41,49.07.65c29.95,1.69,62.16-2.15,91.84.04,35.89,2.65,49.84,37.23,74.25,57.5,4.53,3.77,7.59,5.16,13.56,5.6,42.76,3.18,89.82-3.22,132.61-.07,24.55,1.81,45.15,21.34,47.46,45.95-.83,66.3,1.74,132.98-1.31,199.07-4.66,18.9-20.38,33.22-39.19,37.46-109.07,1.63-218.7,1.67-327.76-.02-19.79-3.68-38.24-22.69-40.53-42.91v.02ZM47.72,32.03c-8.74,1.55-16.15,8.67-16.6,17.73v248.37c.53,9.87,9.16,17.35,18.76,17.96,104.75-.74,209.83,1.35,314.39-1.05,7.23-2.52,13.23-8.96,13.43-16.92V112.83c-.36-9.52-8.75-17.15-17.96-17.97l-136.35-.19c-27.16-3.06-47.07-33.72-65.27-52.1-5.52-5.57-9.5-10.02-17.95-10.79-29.25-2.67-62.76,1.9-92.44.24h-.01Z"/></svg>
            `;
            folderIcon.className = "folder-icon";

            const text = document.createElement("span");
            text.innerText = node.title || "Folder";

            title.appendChild(folderIcon);
            title.appendChild(text);

            const childrenContainer = renderBookmarkChildren(node.children, node.id);

            folder.appendChild(title);
            folder.appendChild(childrenContainer);
            attachSmartHover(folder, childrenContainer, true);

            container.appendChild(folder);
        }
    }

    return container;
}

function renderBookmarkChildren(nodes, folderId) {
    const container = document.createElement("div");
    container.classList.add("bookmark-children");
    container.classList.add("glass-card");
    container.dataset.folderId = folderId;

    for (const node of nodes) {
        if (node.url) {
            const item = document.createElement("a");
            item.setAttribute("href", node.url);
            item.className = "bookmark-item";
            item.draggable = true;
            item.dataset.bmId = node.id;
            fillBookmarkLink(item, node);

            container.appendChild(item);
        }
        else {
            const folder = document.createElement("div");
            folder.className = "bookmark-folder";
            folder.draggable = true;
            folder.dataset.bmId = node.id;

            const title = document.createElement("div");
            title.className = "folder-title";

            const folderIcon = document.createElement("div");
            folderIcon.innerHTML = `
                <?xml version="1.0" encoding="UTF-8"?><svg id="Layer_1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 409.02 347.44"><defs><style>.cls-1{fill:var(--bookmark-text-color);}</style></defs><path class="cls-1" d="M0,303.29V44.6C4.66,19.56,23.49,2.41,49.07.65c29.95,1.69,62.16-2.15,91.84.04,35.89,2.65,49.84,37.23,74.25,57.5,4.53,3.77,7.59,5.16,13.56,5.6,42.76,3.18,89.82-3.22,132.61-.07,24.55,1.81,45.15,21.34,47.46,45.95-.83,66.3,1.74,132.98-1.31,199.07-4.66,18.9-20.38,33.22-39.19,37.46-109.07,1.63-218.7,1.67-327.76-.02-19.79-3.68-38.24-22.69-40.53-42.91v.02ZM47.72,32.03c-8.74,1.55-16.15,8.67-16.6,17.73v248.37c.53,9.87,9.16,17.35,18.76,17.96,104.75-.74,209.83,1.35,314.39-1.05,7.23-2.52,13.23-8.96,13.43-16.92V112.83c-.36-9.52-8.75-17.15-17.96-17.97l-136.35-.19c-27.16-3.06-47.07-33.72-65.27-52.1-5.52-5.57-9.5-10.02-17.95-10.79-29.25-2.67-62.76,1.9-92.44.24h-.01Z"/></svg>
            `;
            folderIcon.className = "folder-icon";

            const text = document.createElement("span");
            text.innerText = node.title || "Folder";

            title.appendChild(folderIcon);
            title.appendChild(text);

            const childrenContainer = renderBookmarkChildren(node.children || [], node.id);

            folder.appendChild(title);
            folder.appendChild(childrenContainer);
            attachSmartHover(folder, childrenContainer, false);

            container.appendChild(folder);
        }
    }

    if (folderId) attachDragSort(container, folderId);

    return container;
}

// ---------------------------
// Compact View
// ---------------------------
// A checkbox in Settings collapses the bar to a single icon. Its hover
// flyouts have nowhere to hang off that one icon, so the tree opens in a
// sidebar instead — the same two groups the bar shows, drawn as a plain
// scrollable list.
function renderSidebarNode(node) {
    if (node.url) {
        const item = document.createElement("a");
        item.setAttribute("href", node.url);
        item.className = "bookmark-sidebar-item";
        fillBookmarkLink(item, node);
        return item;
    }

    const details = document.createElement("details");
    details.className = "bookmark-sidebar-folder";

    const summary = document.createElement("summary");
    const folderIcon = document.createElement("div");
    folderIcon.innerHTML = `
        <?xml version="1.0" encoding="UTF-8"?><svg id="Layer_1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 409.02 347.44"><defs><style>.cls-1{fill:var(--bookmark-text-color);}</style></defs><path class="cls-1" d="M0,303.29V44.6C4.66,19.56,23.49,2.41,49.07.65c29.95,1.69,62.16-2.15,91.84.04,35.89,2.65,49.84,37.23,74.25,57.5,4.53,3.77,7.59,5.16,13.56,5.6,42.76,3.18,89.82-3.22,132.61-.07,24.55,1.81,45.15,21.34,47.46,45.95-.83,66.3,1.74,132.98-1.31,199.07-4.66,18.9-20.38,33.22-39.19,37.46-109.07,1.63-218.7,1.67-327.76-.02-19.79-3.68-38.24-22.69-40.53-42.91v.02ZM47.72,32.03c-8.74,1.55-16.15,8.67-16.6,17.73v248.37c.53,9.87,9.16,17.35,18.76,17.96,104.75-.74,209.83,1.35,314.39-1.05,7.23-2.52,13.23-8.96,13.43-16.92V112.83c-.36-9.52-8.75-17.15-17.96-17.97l-136.35-.19c-27.16-3.06-47.07-33.72-65.27-52.1-5.52-5.57-9.5-10.02-17.95-10.79-29.25-2.67-62.76,1.9-92.44.24h-.01Z"/></svg>
    `;
    folderIcon.className = "folder-icon";

    const text = document.createElement("span");
    text.innerText = node.title || "Folder";

    summary.appendChild(folderIcon);
    summary.appendChild(text);
    details.appendChild(summary);

    const children = document.createElement("div");
    children.className = "bookmark-sidebar-children";
    (node.children || []).forEach(child => children.appendChild(renderSidebarNode(child)));
    details.appendChild(children);

    return details;
}

function renderBookmarkSidebar(nodes) {
    const list = document.querySelector('#bookmark-sidebar .bookmark-sidebar-list');
    list.replaceChildren(...nodes.map(renderSidebarNode));
}

const BOOKMARK_COMPACT_KEY = 'bookmark-compact';
const bookmarkCompactToggle = document.getElementById('bookmark-compact-toggle');
const bookmarkCompactBtn = document.getElementById('bookmark-compact-btn');
const bookmarkSidebarOverlay = document.getElementById('bookmark-sidebar-overlay');

function applyBookmarkCompact(compact) {
    document.getElementById('bookmark-container').classList.toggle('compact', compact);
    if (bookmarkCompactToggle) bookmarkCompactToggle.checked = compact;
}

applyBookmarkCompact(localStorage.getItem(BOOKMARK_COMPACT_KEY) === 'true');

if (bookmarkCompactToggle) {
    bookmarkCompactToggle.addEventListener('change', () => {
        const compact = bookmarkCompactToggle.checked;
        localStorage.setItem(BOOKMARK_COMPACT_KEY, compact);
        applyBookmarkCompact(compact);
    });
}

function openBookmarkSidebar() {
    bookmarkSidebarOverlay.classList.remove('hidden');
    bookmarkSidebarOverlay.classList.add('show');
}

function closeBookmarkSidebar() {
    if (!bookmarkSidebarOverlay.classList.contains('show')) return;
    bookmarkSidebarOverlay.classList.remove('show');
    setTimeout(() => bookmarkSidebarOverlay.classList.add('hidden'), 250);
}

if (bookmarkCompactBtn) bookmarkCompactBtn.addEventListener('click', openBookmarkSidebar);

bookmarkSidebarOverlay.onclick = e => {
    if (e.target === bookmarkSidebarOverlay) closeBookmarkSidebar();
};

// A link followed from the sidebar navigates the tab away; closing it too is
// only for the ctrl/cmd-click case, where the tab stays put and the panel
// would otherwise be left open over it.
document.querySelector('#bookmark-sidebar .bookmark-sidebar-list').addEventListener('click', e => {
    if (e.target.closest('a')) closeBookmarkSidebar();
});

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeBookmarkSidebar();
});

// Ctrl+B (Cmd+B on a Mac) opens the sidebar from anywhere on the page,
// compact bar or not — it is the fastest way to the full tree either way,
// and the bar's own hover flyouts have no keyboard equivalent of their own.
// Google's own shortcut is a bare "g" rather than Ctrl+G: Chrome reserves
// that one (and Ctrl+Shift+G) for find-next/previous, and preventDefault
// cannot take a combination back from the browser chrome itself.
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

    openBookmarkSidebar();
});
