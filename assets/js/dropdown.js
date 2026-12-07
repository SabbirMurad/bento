// Dropdowns drawn by the page instead of the operating system.
//
// A native <select> opens a list the OS draws, which cannot be styled: on
// this page it came out as a white system menu over dark glass. Every select
// is therefore given a button and a list of its own, and the select itself is
// kept, hidden, as the thing that holds the value.
//
// Keeping it is what makes this a drop-in. Everything else on the page still
// reads select.value and listens for its change event, and none of it has to
// know this file exists: picking from the list sets the select and fires the
// same input and change events a real pick would, and a value set from code
// (a preset being applied, a setting being read back) is noticed here and
// shown on the button.
//
// The focus never leaves the button while the list is open; the highlighted
// row is announced through aria-activedescendant. That keeps the list out of
// the tab order and out of the way of the settings panel's own focus handling.
//
// Loaded last, and it also watches for selects added later, so the priority
// pill on a todo row gets one the moment the row is built.

const DROPDOWN_CHEVRON = '<svg class="dd-chevron" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const DROPDOWN_CHECK = '<svg class="dd-check" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const selectValue = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
const selectIndex = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');

let dropdownCount = 0;
// The one list that is open, if any: { select, button, menu, items, active }.
let openDropdown = null;

function dropdownOptions(select) {
    return [...select.options];
}

function closeDropdown({ focus = false } = {}) {
    if (!openDropdown) return;
    const { button, menu } = openDropdown;
    openDropdown = null;
    menu.remove();
    button.setAttribute('aria-expanded', 'false');
    button.removeAttribute('aria-activedescendant');
    button.classList.remove('open');
    if (focus) button.focus();
}

function setActiveDropdownItem(index, { scroll = true } = {}) {
    if (!openDropdown) return;
    const { items, button } = openDropdown;
    if (!items.length) return;

    const next = Math.max(0, Math.min(items.length - 1, index));
    items.forEach((item, i) => item.el.classList.toggle('active', i === next));
    openDropdown.active = next;
    button.setAttribute('aria-activedescendant', items[next].el.id);
    if (scroll) items[next].el.scrollIntoView({ block: 'nearest' });
}

function pickDropdownItem(index) {
    if (!openDropdown) return;
    const { select, items } = openDropdown;
    const item = items[index];
    if (!item) return;

    const changed = selectIndex.get.call(select) !== item.option.index;
    closeDropdown({ focus: true });
    if (!changed) return;

    select.selectedIndex = item.option.index;
    // What a real pick fires, in the order it fires them.
    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));
}

// Under the button, as wide as it; above it when there is more room there.
function placeDropdown() {
    if (!openDropdown) return;
    const { button, menu } = openDropdown;
    const box = button.getBoundingClientRect();
    const gap = 6;
    const margin = 8;

    const below = window.innerHeight - box.bottom - gap - margin;
    const above = box.top - gap - margin;
    const wanted = Math.min(menu.scrollHeight + 2, 320);
    const up = below < Math.min(wanted, 160) && above > below;

    menu.style.maxHeight = Math.max(96, Math.min(320, up ? above : below)) + 'px';
    menu.style.minWidth = Math.max(box.width, 132) + 'px';

    // Measured after the width is set: a wide option makes the list wider
    // than its button, and it should grow away from the nearer screen edge.
    const width = menu.offsetWidth;
    const left = Math.max(margin, Math.min(box.left, window.innerWidth - width - margin));
    menu.style.left = left + 'px';

    if (up) {
        menu.style.top = '';
        menu.style.bottom = (window.innerHeight - box.top + gap) + 'px';
    } else {
        menu.style.bottom = '';
        menu.style.top = (box.bottom + gap) + 'px';
    }
    menu.classList.toggle('up', up);
}

function buildDropdownMenu(select, button) {
    const menu = document.createElement('ul');
    menu.className = 'dd-menu';
    menu.id = button.id + '-list';
    menu.setAttribute('role', 'listbox');
    if (button.getAttribute('aria-label')) menu.setAttribute('aria-label', button.getAttribute('aria-label'));

    const items = [];
    const inFont = select.classList.contains('font-select');

    const addOption = option => {
        const el = document.createElement('li');
        el.className = 'dd-item';
        el.id = menu.id + '-' + items.length;
        el.setAttribute('role', 'option');
        el.setAttribute('aria-selected', String(option.selected));
        if (option.selected) el.classList.add('selected');
        if (option.disabled) {
            el.classList.add('disabled');
            el.setAttribute('aria-disabled', 'true');
        }

        const label = document.createElement('span');
        label.className = 'dd-item-label';
        label.textContent = option.textContent;
        // A font picker shows each family in itself: the value is the stack.
        if (inFont && option.value) label.style.fontFamily = option.value;

        el.append(label);
        el.insertAdjacentHTML('beforeend', DROPDOWN_CHECK);

        const index = items.length;
        if (!option.disabled) {
            el.addEventListener('pointermove', () => {
                if (openDropdown && openDropdown.active !== index) setActiveDropdownItem(index, { scroll: false });
            });
            el.addEventListener('click', () => pickDropdownItem(index));
            items.push({ el, option });
        }
        return el;
    };

    [...select.children].forEach(child => {
        if (child.tagName === 'OPTGROUP') {
            const heading = document.createElement('li');
            heading.className = 'dd-group';
            heading.setAttribute('role', 'presentation');
            heading.textContent = child.label;
            menu.append(heading, ...[...child.children].map(addOption));
        } else if (child.tagName === 'OPTION') {
            menu.append(addOption(child));
        }
    });

    // Keeps the button focused: a press on the list would otherwise blur it,
    // and blur is one of the things that closes the list.
    menu.addEventListener('mousedown', e => e.preventDefault());

    return { menu, items };
}

function openDropdownFor(select, button) {
    if (openDropdown && openDropdown.select === select) return;
    closeDropdown();
    if (select.disabled) return;

    const { menu, items } = buildDropdownMenu(select, button);
    document.body.append(menu);

    openDropdown = { select, button, menu, items, active: -1 };
    button.setAttribute('aria-expanded', 'true');
    button.setAttribute('aria-controls', menu.id);
    button.classList.add('open');

    placeDropdown();
    const selected = items.findIndex(item => item.option.selected);
    setActiveDropdownItem(selected < 0 ? 0 : selected);
}

// Typing a letter jumps to the next option that starts with what was typed.
let dropdownTyped = '';
let dropdownTypedTimer;

function dropdownTypeahead(key) {
    if (!openDropdown) return;
    clearTimeout(dropdownTypedTimer);
    dropdownTyped += key.toLowerCase();
    dropdownTypedTimer = setTimeout(() => { dropdownTyped = ''; }, 600);

    const { items, active } = openDropdown;
    const from = dropdownTyped.length === 1 ? active + 1 : active;
    for (let step = 0; step < items.length; step++) {
        const index = (from + step + items.length) % items.length;
        if (items[index].option.textContent.trim().toLowerCase().startsWith(dropdownTyped)) {
            setActiveDropdownItem(index);
            return;
        }
    }
}

function handleDropdownKey(event, select, button) {
    const open = openDropdown && openDropdown.select === select;

    if (!open) {
        if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
            event.preventDefault();
            openDropdownFor(select, button);
        }
        return;
    }

    const { active, items } = openDropdown;
    switch (event.key) {
        case 'ArrowDown': event.preventDefault(); setActiveDropdownItem(active + 1); break;
        case 'ArrowUp': event.preventDefault(); setActiveDropdownItem(active - 1); break;
        case 'Home': event.preventDefault(); setActiveDropdownItem(0); break;
        case 'End': event.preventDefault(); setActiveDropdownItem(items.length - 1); break;
        case 'PageDown': event.preventDefault(); setActiveDropdownItem(active + 8); break;
        case 'PageUp': event.preventDefault(); setActiveDropdownItem(active - 8); break;
        case 'Enter':
        case ' ':
            event.preventDefault();
            pickDropdownItem(active);
            break;
        case 'Escape':
            // The panels close on Escape from a listener on document; this
            // Escape is for the list, and should go no further.
            event.preventDefault();
            event.stopPropagation();
            closeDropdown({ focus: true });
            break;
        case 'Tab':
            closeDropdown();
            break;
        default:
            if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
                event.preventDefault();
                dropdownTypeahead(event.key);
            }
    }
    // Single letters open panels elsewhere on the page; while a list is open
    // every key is the list's.
    if (event.key !== 'Tab') event.stopPropagation();
}

function enhanceSelect(select) {
    if (select.dataset.dropdown || select.multiple) return;
    select.dataset.dropdown = 'on';

    const wrap = document.createElement('span');
    wrap.className = 'dd';
    if (select.closest('.todo-priority-flag')) wrap.classList.add('dd--pill');
    else if (select.id === 'todo-priority-input') wrap.classList.add('dd--compact');
    else if (select.closest('.quote-every')) wrap.classList.add('dd--inline');

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'dd-button';
    button.id = 'dd-' + (++dropdownCount);
    button.setAttribute('role', 'combobox');
    button.setAttribute('aria-haspopup', 'listbox');
    button.setAttribute('aria-expanded', 'false');

    const label = document.createElement('span');
    label.className = 'dd-label';
    button.append(label);
    button.insertAdjacentHTML('beforeend', DROPDOWN_CHEVRON);
    wrap.append(button);

    const refresh = () => {
        const option = select.options[selectIndex.get.call(select)];
        label.textContent = option ? option.textContent : '';
        label.style.fontFamily = select.classList.contains('font-select') && option ? option.value : '';
        button.disabled = select.disabled;
        // The name a screen reader says: what the select was called, then
        // what it is set to.
        const name = select.getAttribute('aria-label');
        if (name) button.setAttribute('aria-label', name + ': ' + label.textContent);
        // A list left open while its options changed under it is stale.
        if (openDropdown && openDropdown.select === select) closeDropdown();
    };

    // A value set from code changes nothing a listener can hear, so the two
    // properties code sets are watched on this element directly.
    Object.defineProperty(select, 'value', {
        configurable: true,
        get() { return selectValue.get.call(this); },
        set(value) { selectValue.set.call(this, value); refresh(); },
    });
    Object.defineProperty(select, 'selectedIndex', {
        configurable: true,
        get() { return selectIndex.get.call(this); },
        set(value) { selectIndex.set.call(this, value); refresh(); },
    });
    select.addEventListener('change', refresh);
    new MutationObserver(refresh).observe(select, {
        childList: true, subtree: true, characterData: true,
        attributes: true, attributeFilter: ['disabled', 'selected', 'label', 'aria-label'],
    });

    button.addEventListener('click', () => {
        if (openDropdown && openDropdown.select === select) closeDropdown();
        else openDropdownFor(select, button);
    });
    button.addEventListener('keydown', event => handleDropdownKey(event, select, button));
    button.addEventListener('blur', () => {
        if (openDropdown && openDropdown.select === select) closeDropdown();
    });

    // Before the select, so that a <label> wrapped round both hands its click
    // to the button and not to the hidden select.
    select.before(wrap);
    select.classList.add('dd-native');
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');

    refresh();
}

// A click anywhere else closes the list; so does anything that moves the
// button out from under it.
document.addEventListener('pointerdown', event => {
    if (!openDropdown) return;
    if (openDropdown.menu.contains(event.target) || openDropdown.button.contains(event.target)) return;
    closeDropdown();
}, true);
window.addEventListener('resize', () => closeDropdown());
document.addEventListener('scroll', event => {
    if (openDropdown && !openDropdown.menu.contains(event.target)) closeDropdown();
}, true);

document.querySelectorAll('select').forEach(enhanceSelect);

new MutationObserver(records => {
    records.forEach(record => record.addedNodes.forEach(node => {
        if (node.nodeType !== 1) return;
        if (node.tagName === 'SELECT') enhanceSelect(node);
        else node.querySelectorAll?.('select').forEach(enhanceSelect);
    }));
}).observe(document.body, { childList: true, subtree: true });
