// Search options: where suggestions come from, whether the bar moves when it
// is focused, and keywords that send a search somewhere specific.
//
// What Enter does by default is not one of the options and must not become
// one: it goes to chrome.search, which is whatever engine the person has set
// in Chrome. Everything here is beside that, never instead of it.
//
// settings.js owns the search bar itself and calls into this file at the
// moment something happens (a keystroke, a focus, an Enter), which is why this
// can load after it.

// ---------------------------
// Suggestions
// ---------------------------
// There is no API that says which engine Chrome searches with, so the page
// cannot follow it by itself. The person says instead. Each of these answers
// in the same shape: ["what you typed", ["first", "second", ...]].
//
// Google is the only host the extension is installed with. The others are
// optional permissions, asked for at the moment one is chosen, so nobody is
// shown a permission for an engine they never picked.
const SUGGEST_PROVIDERS = {
    google: {
        label: 'Google',
        endpoint: 'https://suggestqueries.google.com/complete/search?client=firefox&q=',
    },
    duckduckgo: {
        label: 'DuckDuckGo',
        endpoint: 'https://duckduckgo.com/ac/?type=list&q=',
        origin: 'https://duckduckgo.com/*',
    },
    bing: {
        label: 'Bing',
        endpoint: 'https://www.bing.com/osjson.aspx?query=',
        origin: 'https://www.bing.com/*',
    },
    brave: {
        label: 'Brave',
        endpoint: 'https://search.brave.com/api/suggest?q=',
        origin: 'https://search.brave.com/*',
    },
    // Nothing leaves the machine while typing; history still answers.
    off: { label: 'Off' },
};

const SUGGEST_PROVIDER_KEY = 'search-suggest-provider';

function suggestProvider() {
    const saved = localStorage.getItem(SUGGEST_PROVIDER_KEY);
    return SUGGEST_PROVIDERS[saved] ? saved : 'google';
}

// Read by fetchSuggestions in settings.js. Null means do not ask anyone.
function searchSuggestEndpoint() {
    return SUGGEST_PROVIDERS[suggestProvider()].endpoint || null;
}

const suggestSelect = document.getElementById('search-suggest-select');
const suggestStatus = document.getElementById('search-suggest-status');

if (suggestSelect) {
    Object.entries(SUGGEST_PROVIDERS).forEach(([id, provider]) => {
        const option = document.createElement('option');
        option.value = id;
        option.textContent = provider.label;
        suggestSelect.append(option);
    });
    suggestSelect.value = suggestProvider();

    suggestSelect.addEventListener('change', async () => {
        const id = suggestSelect.value;
        const { origin, label } = SUGGEST_PROVIDERS[id];
        suggestStatus.textContent = '';
        suggestStatus.classList.remove('error');

        if (origin) {
            let granted = false;
            try {
                // Has to be asked from inside the click that changed the
                // select: Chrome only shows the prompt for a user gesture.
                granted = await chrome.permissions.request({ origins: [origin] });
            } catch {
                granted = false;
            }

            if (!granted) {
                suggestSelect.value = suggestProvider();
                suggestStatus.textContent = `${label} suggestions need that permission. Nothing was changed.`;
                suggestStatus.classList.add('error');
                return;
            }
        }

        localStorage.setItem(SUGGEST_PROVIDER_KEY, id);
        suggestStatus.textContent = id === 'off'
            ? 'Suggestions are off. Your history still shows.'
            : `Suggestions now come from ${label}.`;
    });
}

// ---------------------------
// Focus animation
// ---------------------------
// On is what the page has always done: the bar slides to the middle of the
// screen and everything behind it blurs. Off leaves it where it was put.
const SEARCH_FOCUS_MOVE_KEY = 'search-focus-move';

function searchFocusMoves() {
    return localStorage.getItem(SEARCH_FOCUS_MOVE_KEY) !== 'off';
}

const focusMoveToggle = document.getElementById('search-focus-toggle');

if (focusMoveToggle) {
    focusMoveToggle.checked = searchFocusMoves();
    focusMoveToggle.addEventListener('change', () => {
        localStorage.setItem(SEARCH_FOCUS_MOVE_KEY, focusMoveToggle.checked ? 'on' : 'off');
    });
}

// With the bar staying put, the list under it has to fit where the bar is: a
// bar in the lower half of the screen opens its list upward instead. Called by
// settings.js on focus and on blur.
function setSearchInPlace(focused) {
    const wrapper = document.getElementById('search-wrapper');
    wrapper.classList.toggle('focused-in-place', focused);
    if (!focused) return;

    const rect = wrapper.getBoundingClientRect();
    wrapper.classList.toggle('drop-up', rect.top + rect.height / 2 > window.innerHeight / 2);
}

// ---------------------------
// Keywords
// ---------------------------
// "yt lofi" searches YouTube; "lofi" searches wherever Chrome searches. A
// keyword is something a person adds and then types on purpose, each time, so
// it is a shortcut to a site's own search rather than a change of search
// engine. There are none until somebody adds one.
const SEARCH_KEYWORDS_KEY = 'search-keywords';
const SEARCH_KEYWORD_LIMIT = 30;

function readSearchKeywords() {
    try {
        const saved = JSON.parse(localStorage.getItem(SEARCH_KEYWORDS_KEY) || '[]');
        return Array.isArray(saved)
            ? saved.filter(entry => entry && typeof entry.keyword === 'string' && typeof entry.url === 'string')
            : [];
    } catch {
        return [];
    }
}

function writeSearchKeywords(list) {
    if (list.length) localStorage.setItem(SEARCH_KEYWORDS_KEY, JSON.stringify(list));
    else localStorage.removeItem(SEARCH_KEYWORDS_KEY);
}

// The address to go to if `text` starts with a keyword, or null to search the
// ordinary way. Read by runSearch in settings.js.
function keywordSearchUrl(text) {
    const match = text.trim().match(/^(\S+)\s+(.+)$/);
    if (!match) return null;

    const wanted = match[1].toLowerCase();
    const entry = readSearchKeywords().find(item => item.keyword === wanted);
    if (!entry) return null;

    return entry.url.split('%s').join(encodeURIComponent(match[2].trim()));
}

const keywordList = document.getElementById('search-keyword-list');
const keywordForm = document.getElementById('search-keyword-form');
const keywordInput = document.getElementById('search-keyword-input');
const keywordUrlInput = document.getElementById('search-keyword-url');
const keywordStatus = document.getElementById('search-keyword-status');

function showKeywordStatus(message, isError = false) {
    keywordStatus.textContent = message;
    keywordStatus.classList.toggle('error', isError);
}

function renderSearchKeywords() {
    const list = readSearchKeywords();

    keywordList.replaceChildren(...list.map(entry => {
        const row = document.createElement('li');
        row.className = 'keyword-row';

        const keyword = document.createElement('b');
        keyword.textContent = entry.keyword;

        const url = document.createElement('span');
        url.textContent = entry.url;
        url.title = entry.url;

        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'settings-button setup-action';
        remove.textContent = 'Remove';
        remove.addEventListener('click', () => {
            writeSearchKeywords(readSearchKeywords().filter(item => item.keyword !== entry.keyword));
            renderSearchKeywords();
            showKeywordStatus(`Removed ${entry.keyword}.`);
        });

        row.append(keyword, url, remove);
        return row;
    }));

    keywordList.hidden = !list.length;
}

if (keywordForm) {
    renderSearchKeywords();

    keywordForm.addEventListener('submit', event => {
        event.preventDefault();

        const keyword = keywordInput.value.trim().toLowerCase();
        const url = keywordUrlInput.value.trim();
        const list = readSearchKeywords();

        if (!/^[a-z0-9!@._-]{1,12}$/.test(keyword)) {
            showKeywordStatus('A keyword is one short word, like yt or wiki.', true);
            keywordInput.focus();
            return;
        }
        if (!/^https:\/\/\S+$/i.test(url) || !url.includes('%s')) {
            showKeywordStatus('The address has to start with https:// and have %s where the search goes.', true);
            keywordUrlInput.focus();
            return;
        }
        if (list.some(item => item.keyword === keyword)) {
            showKeywordStatus(`${keyword} is already a keyword. Remove it first to change it.`, true);
            return;
        }
        if (list.length >= SEARCH_KEYWORD_LIMIT) {
            showKeywordStatus(`That is ${SEARCH_KEYWORD_LIMIT} keywords already.`, true);
            return;
        }

        writeSearchKeywords([...list, { keyword, url }]);
        keywordInput.value = '';
        keywordUrlInput.value = '';
        renderSearchKeywords();
        showKeywordStatus(`Added. Type "${keyword} something" in the search bar to use it.`);
    });
}
