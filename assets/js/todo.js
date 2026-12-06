// The todo widget: a small task list, addable and manageable either from the
// icon's floating panel or from the console's "todo" command.
//
// Numbers shown next to a pending task are its position in the pending list,
// sorted by priority — the exact order buildTodoRow renders and console.js's
// "todo done"/"todo rm" count against, so a number typed in one place always
// names the same task in the other.

const TODO_PRIORITIES = ['high', 'medium', 'low'];
const TODO_PRIORITY_RANK = { high: 0, medium: 1, low: 2 };
const TODO_PRIORITY_LABEL = { high: 'High', medium: 'Medium', low: 'Low' };
const TODO_DEFAULT_PRIORITY = 'medium';

const todoBtn = document.getElementById('todo-btn');
const todoBadge = document.getElementById('todo-badge');
const todoPanel = document.getElementById('todo-panel');
const todoPanelClose = document.getElementById('todo-panel-close');
const todoListEl = document.getElementById('todo-list');
const todoTextInput = document.getElementById('todo-text-input');
const todoPriorityInput = document.getElementById('todo-priority-input');

// ---------------------------
// Storage
// ---------------------------
function requireTodoStorage() {
    if (!globalThis.chrome || !chrome.storage || !chrome.storage.sync) {
        throw new Error('Todo is only reachable once this is installed as an extension.');
    }
}

async function readTodos() {
    requireTodoStorage();
    const { todos } = await chrome.storage.sync.get('todos');
    return todos || [];
}

async function writeTodos(todos) {
    requireTodoStorage();
    await chrome.storage.sync.set({ todos });
    renderTodos(todos);
}

// Pending, priority first then oldest first — the one order the sidebar, the
// console's numbering and findPendingByNumber below all agree on.
function sortedPending(todos) {
    return todos
        .filter(todo => !todo.done)
        .sort((a, b) => TODO_PRIORITY_RANK[a.priority] - TODO_PRIORITY_RANK[b.priority] || a.createdAt - b.createdAt);
}

function completedTodos(todos) {
    return todos.filter(todo => todo.done).sort((a, b) => b.createdAt - a.createdAt);
}

// Accepts the number "todo list" printed next to a pending task — there is
// nothing else short enough to type that would not also need spelling out
// the task's text in full.
function findPendingByNumber(todos, raw) {
    const number = Number(String(raw).trim());
    const pending = sortedPending(todos);
    if (!Number.isInteger(number) || number < 1 || number > pending.length) {
        throw new Error(pending.length
            ? `There is no pending task ${raw}. Run todo list.`
            : 'There are no pending tasks. Run todo add <text> to make one.');
    }
    return pending[number - 1];
}

function normalizePriority(raw) {
    const wanted = String(raw || '').trim().toLowerCase();
    if (!wanted) return TODO_DEFAULT_PRIORITY;
    const match = TODO_PRIORITIES.find(level => level === wanted || level.startsWith(wanted));
    if (!match) throw new Error(`"${raw}" is not a priority. Try high, medium or low.`);
    return match;
}

// ---------------------------
// Mutating helpers — shared by the sidebar and the console, so a change made
// one way is a change made both ways.
// ---------------------------
async function addTodo(text, priority = TODO_DEFAULT_PRIORITY) {
    const trimmed = (text || '').trim();
    if (!trimmed) throw new Error('Give the task some words.');

    const todos = await readTodos();
    todos.push({
        id: crypto.randomUUID(),
        text: trimmed,
        priority: normalizePriority(priority),
        done: false,
        createdAt: Date.now(),
    });
    await writeTodos(todos);
    return trimmed;
}

async function setTodoDoneById(id, done) {
    const todos = await readTodos();
    const todo = todos.find(t => t.id === id);
    if (!todo) return;
    todo.done = done;
    await writeTodos(todos);
}

async function removeTodoById(id) {
    const todos = await readTodos();
    await writeTodos(todos.filter(t => t.id !== id));
}

async function setTodoPriorityById(id, priority) {
    const todos = await readTodos();
    const todo = todos.find(t => t.id === id);
    if (!todo) return;
    todo.priority = normalizePriority(priority);
    await writeTodos(todos);
}

async function clearCompletedTodos() {
    const todos = await readTodos();
    const remaining = todos.filter(t => !t.done);
    const removed = todos.length - remaining.length;
    await writeTodos(remaining);
    return removed;
}

// ---------------------------
// Rendering
// ---------------------------
function buildTodoRow(todo, number) {
    const row = document.createElement('div');
    row.className = `todo-item priority-${todo.priority}${todo.done ? ' done' : ''}`;

    const check = document.createElement('button');
    check.type = 'button';
    check.className = 'todo-check';
    check.setAttribute('aria-label', todo.done ? 'Mark as not done' : 'Mark as done');
    check.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 13l4 4 10-10" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    check.addEventListener('click', () => setTodoDoneById(todo.id, !todo.done));

    const numberEl = document.createElement('span');
    numberEl.className = 'todo-number';
    numberEl.textContent = number === null ? '' : number;

    const text = document.createElement('span');
    text.className = 'todo-text';
    text.textContent = todo.text;

    // A dropdown inside the flag pill. It used to be a button that cycled to
    // the next priority on each click, which meant going from high to low
    // took two clicks and a re-sort of the list in between — the row moved
    // out from under the pointer after the first. Picking from a list is one
    // choice and one re-sort. A label rather than a div, so a click on the
    // flag itself lands on the select too.
    const priority = document.createElement('label');
    priority.className = 'todo-priority-flag';
    priority.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 21V4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 4h12l-4 4 4 4H6z" fill="currentColor"/></svg>';
    const prioritySelect = document.createElement('select');
    prioritySelect.setAttribute('aria-label', `Priority of: ${todo.text}`);
    TODO_PRIORITIES.forEach(level => {
        const option = document.createElement('option');
        option.value = level;
        option.textContent = TODO_PRIORITY_LABEL[level];
        prioritySelect.appendChild(option);
    });
    prioritySelect.value = todo.priority;
    prioritySelect.addEventListener('change', () => setTodoPriorityById(todo.id, prioritySelect.value));
    priority.appendChild(prioritySelect);

    // A button like the check and the flag beside it rather than a bare <img>
    // with a click handler, so it is not the one control on the row that
    // cannot be tabbed to. The icon is decorative once the button is named.
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'todo-remove';
    remove.setAttribute('aria-label', `Remove: ${todo.text}`);

    const removeIcon = document.createElement('img');
    removeIcon.src = 'assets/icon/close.svg';
    removeIcon.alt = '';
    remove.appendChild(removeIcon);

    remove.addEventListener('click', () => removeTodoById(todo.id));

    row.append(check, numberEl, text, priority, remove);
    return row;
}

function renderTodos(todos) {
    todoListEl.replaceChildren();

    const pending = sortedPending(todos);
    const done = completedTodos(todos);

    // Empty text is what hides the badge (see #todo-badge:empty in
    // todo.css), so nothing pending is the same "don't show it" case as
    // never having rendered at all — one rule instead of a separate
    // show/hide toggle to keep in sync with this count.
    todoBadge.textContent = pending.length ? (pending.length > 9 ? '9+' : String(pending.length)) : '';

    if (!pending.length && !done.length) {
        const empty = document.createElement('p');
        empty.className = 'todo-empty';
        empty.textContent = 'Nothing on your list yet.';
        todoListEl.appendChild(empty);
        return;
    }

    pending.forEach((todo, i) => todoListEl.appendChild(buildTodoRow(todo, i + 1)));

    if (done.length) {
        const heading = document.createElement('h2');
        heading.textContent = 'Done';
        todoListEl.appendChild(heading);
        done.forEach(todo => todoListEl.appendChild(buildTodoRow(todo, null)));
    }
}

async function loadTodos() {
    renderTodos(await readTodos());
}

loadTodos();

// ---------------------------
// Adding a task
// ---------------------------
todoTextInput.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    if (!todoTextInput.value.trim()) return;

    addTodo(todoTextInput.value, todoPriorityInput.value);
    todoTextInput.value = '';
});

// ---------------------------
// Panel open/close
//
// No backdrop: the cards sit directly on the page, everything behind them
// stays clickable, and clicking the page elsewhere is not a way to close
// them — only the close button, the icon itself (toggle) or Escape are.
// ---------------------------
// The tooltip is a ::after, which a screen reader may not announce, so the
// shortcut goes in the label too.
makeActivatable(todoBtn, 'button', 'Todo (T)');
todoBtn.setAttribute('aria-expanded', 'false');

// Pinned at top-left (see todo.css) rather than anchored to the icon, so
// there is nothing to compute here beyond the class toggle itself — the
// slide in and out is CSS driven.

// Cleared on the way back in, same as cpHideTimer in colorpicker.js: .hidden
// carries visibility:hidden and pointer-events:none while .show only overrides
// the transform, so a close still pending when the panel is reopened lands
// 300ms later and leaves it slid into place but invisible and unclickable —
// open as far as the toggle is concerned, gone as far as the eye is.
let todoHideTimer;

function openTodoPanel() {
    clearTimeout(todoHideTimer);
    todoPanel.classList.remove('hidden');
    todoPanel.classList.add('show');
    todoBtn.setAttribute('aria-expanded', 'true');
}

function closeTodoPanel() {
    if (!todoPanel.classList.contains('show')) return;
    todoPanel.classList.remove('show');
    todoBtn.setAttribute('aria-expanded', 'false');
    clearTimeout(todoHideTimer);
    todoHideTimer = setTimeout(() => todoPanel.classList.add('hidden'), 300);
}

todoBtn.addEventListener('click', () => {
    if (todoPanel.classList.contains('show')) closeTodoPanel();
    else openTodoPanel();
});

todoPanelClose.addEventListener('click', closeTodoPanel);

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeTodoPanel();
});

// "t" opens the panel from anywhere on the page — bare, the same reasoning
// as Google's "g": Ctrl+T is new-tab and cannot be taken back from the
// browser chrome. Guarded to editable elements so typing "t" anywhere else
// still works.
document.addEventListener('keydown', e => {
    if (e.key.toLowerCase() !== 't' || e.ctrlKey || e.metaKey || e.altKey) return;

    const target = e.target;
    const isEditable = target.isContentEditable
        || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
    if (isEditable) return;

    e.preventDefault();

    if (typeof closeSettings === 'function') closeSettings();
    if (typeof closeConsole === 'function') closeConsole();
    if (typeof closeBookmarkPanel === 'function') closeBookmarkPanel();
    if (typeof closeGooglePanel === 'function') closeGooglePanel();

    openTodoPanel();
});
