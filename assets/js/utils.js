// Chrome's own new tab, and this extension's page, which is what stands in for
// it. A bookmark or a shortcut pointing at either is pointing at this page.
const NEW_TAB_URLS = new Set([
    'chrome://newtab',
    'chrome://new-tab-page',
    'about:newtab',
    'edge://newtab',
]);

function hostOf(url) {
    try {
        return new URL(String(url).includes('://') ? url : 'https://' + url).hostname;
    } catch {
        return String(url || '');
    }
}

function isNewTabUrl(url) {
    if (!url) return false;

    const trimmed = String(url).trim().toLowerCase().replace(/\/+$/, '');
    if (NEW_TAB_URLS.has(trimmed)) return true;

    // Our own page is what Chrome opens for a new tab. chrome.runtime is there
    // on any extension page and costs no permission; served over http for
    // layout work (see the README) it is not, and this simply does not apply.
    const own = typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL
        ? chrome.runtime.getURL('').toLowerCase()
        : null;

    return !!own && trimmed.startsWith(own.replace(/\/+$/, ''));
}

// Hosts the favicon service cannot know. It does not fail for these — it
// answers 200 with a grey globe of its own — so the <img> error handler never
// runs and the tile quietly wears Google's placeholder instead of ours. That
// is why a localhost bookmark came out looking broken rather than blank.
function isUnreachableHost(hostname) {
    if (!hostname) return true;

    const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');

    if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) return true;
    if (host === '::1' || /^127\./.test(host)) return true;
    if (/^10\./.test(host) || /^192\.168\./.test(host)) return true;
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return true;

    // No dot at all is a bare machine name on a local network.
    return !host.includes('.');
}

// A tile carrying the site's own initial, on a colour derived from its name.
// Better than one globe for everything: two placeholders in a row can be told
// apart, and the colour is stable, so a site keeps the same tile every time it
// is drawn. A data: URI rather than a file because it differs per site — the
// page's CSP allows data: images for exactly this kind of thing.
function letterIcon(seed) {
    const text = String(seed || '').replace(/^www\./, '');
    // Whatever comes out is a single letter or digit, so there is nothing here
    // that could close the attribute or the element it is written into.
    const letter = (text.match(/[a-z0-9]/i) || ['?'])[0].toUpperCase();

    let hash = 0;
    for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;

    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
        + `<rect width="64" height="64" rx="14" fill="hsl(${hash % 360} 38% 44%)"/>`
        + '<text x="32" y="33" text-anchor="middle" dominant-baseline="central"'
        + ' font-family="Archivo, Arial, sans-serif" font-size="34" font-weight="600"'
        + ` fill="#ffffff">${letter}</text></svg>`;

    return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

function getFavicon(domain) {
    try {
        const url = new URL(domain.includes("://") ? domain : "https://" + domain);
        // Asking about a host the service cannot resolve costs a request and
        // comes back as its globe, so these never get asked.
        if (isUnreachableHost(url.hostname)) return letterIcon(url.hostname);

        return `https://www.google.com/s2/favicons?domain=${url.origin}&sz=64`;
    } catch {
        return letterIcon(domain);
    }
}

// Points an <img> at the best icon for a link, and keeps it pointed at
// something that renders. Used by anything that draws a list of links:
// shortcuts, bookmarks, the search history dropdown.
//
// The service above answers per host, and a host has only one favicon — so
// every Google product sharing one comes back wearing the same picture. A
// link to a spreadsheet showed the Docs icon, because Sheets, Slides and
// Forms all live on docs.google.com too. The Google panel already keeps a
// proper icon for each of those, so ask it first and leave the favicon
// service everything else.
//
// findGoogleProduct comes from google.js, which index.html loads ahead of
// every file that draws a list of links. It used to load after them, and a
// guard here quietly took the favicon whenever it was not defined yet —
// which is why Google bookmarks and shortcuts came out generic while the
// search dropdown, which only draws once you type, came out right.
// `label` is what the link is called where it is being drawn — a bookmark's
// title, a history entry's page title. It seeds the placeholder when there is
// no favicon to be had, and it is worth passing: two dev servers on 127.0.0.1
// and 192.168.1.1 both come out as "1" from the host alone, where their names
// give a V and an R. Callers with nothing but a URL leave it out.
function applyLinkIcon(img, url, label) {
    // A link to the new tab is a link to this page, so it wears this project's
    // own mark rather than a stand-in for a site nobody can fetch.
    if (isNewTabUrl(url)) {
        img.src = 'assets/brand/icon.svg';
        return;
    }

    const product = findGoogleProduct(url);

    if (product) {
        applyGoogleIcon(img, product);
        return;
    }

    const host = hostOf(url);
    const placeholder = letterIcon(label || host);

    // Asked for and answered with a grey globe, rather than failing, so the
    // error handler below would never fire for these — see isUnreachableHost.
    if (isUnreachableHost(host)) {
        img.src = placeholder;
        return;
    }

    img.src = getFavicon(url);

    // Without this, a favicon the service cannot supply leaves a broken image
    // sitting in the row.
    img.addEventListener('error', () => {
        img.src = placeholder;
    }, { once: true });
}

function toDashCase(str) {
    // TODO: Implement the logic to convert a string to dash case
    return str.replace(/\s+/g, '-').toLowerCase();
}

function addHttpToUrl(url) {
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url;
    }
    return url;
}