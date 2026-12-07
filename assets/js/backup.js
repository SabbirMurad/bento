// Presets and backups: the page written out as one object, and put back.
//
// There are two kinds, and the difference is the whole point of this file.
//
//   A preset ("look") is how the page looks and nothing else: colours, fonts,
//   positions, the clock face, which widgets are on, the background. It is
//   what My Presets keeps, what the market hands out and what Export writes.
//   Applying one changes the look and leaves everything a person has put in
//   the page alone: shortcuts, todos, bookmark order, Google picks.
//
//   A full backup is a preset plus that content. It exists for moving to
//   another computer, is only ever made by the Full backup button, and is the
//   only thing that restores content.
//
// A file says which it is in `kind`. Anything without kind: 'full' is treated
// as a preset, whatever else it carries. That includes files and saved presets
// made before the split, which do carry their maker's shortcuts: those are
// ignored on the way in rather than applied.
//
// Where things live: settings in localStorage, content in chrome.storage.sync,
// the background in IndexedDB. A video added by URL is just a link, so it
// travels; an uploaded video or font is the file itself and is left out.

const BACKUP_FORMAT = 'bento-backup';
const BACKUP_VERSION = 1;

// Settings that are content, not look, even though they sit in localStorage
// beside the look: which Google services were picked, and whose GitHub the
// console reads. A preset neither carries these nor touches them.
const CONTENT_SETTING_KEYS = new Set([
    'google-items',
    'console-github-user',
    // Search keywords are a person's own list of sites, like shortcuts. Who
    // they ask for suggestions is theirs too: a preset should not quietly
    // start sending someone's typing to a different company.
    'search-keywords',
    // Keyboard shortcuts are habit, not look.
    'key-bindings',
    // When the background last rotated: bookkeeping, not look.
    'bg-rotated-at',
    // Which of several quotes has the turn, and since when: the same.
    'quote-current',
    'quote-changed-at',
    'search-suggest-provider',
]);

// Marks a preset that has been applied but not yet confirmed — see the
// "Preset preview" section near the bottom of this file.
const PENDING_PRESET_KEY = 'bento-pending-preset';

// Which tab that marker belongs to. sessionStorage survives that tab's own
// reload — which is the whole mechanism the preview runs on — and is invisible
// to every other tab, which is exactly the distinction the marker needs and
// localStorage cannot make.
const PREVIEW_TOKEN_KEY = 'bento-preview-token';

// How long a marker whose tab is gone is kept before another tab sweeps it.
// Generous on purpose: the sweep runs in tabs that do not own the preview, and
// the one thing it must never do is clear one the owning tab is still showing.
const PREVIEW_STALE_MS = 30 * 60 * 1000;

const exportSettingsBtn = document.getElementById('export-settings');
const importSettingsBtn = document.getElementById('import-settings');
const importSettingsFile = document.getElementById('import-settings-file');
const backupStatus = document.getElementById('backup-status');

let backupStatusTimer;

function showBackupStatus(message, isError = false) {
    backupStatus.textContent = message;
    backupStatus.classList.toggle('error', isError);

    clearTimeout(backupStatusTimer);
    backupStatusTimer = setTimeout(() => {
        backupStatus.textContent = '';
        backupStatus.classList.remove('error');
    }, 6000);
}

// A preset by default. { content: true } makes the full backup instead.
async function buildBackup({ content = false } = {}) {
    const settings = {};
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        // The sync stamp describes this machine's relationship to
        // chrome.storage.sync, which means nothing on the machine restoring it.
        // The pending-preset marker is this tab's own bookkeeping, not a setting.
        if (key === SETTINGS_STAMP_KEY || key === PENDING_PRESET_KEY) continue;
        if (!content && CONTENT_SETTING_KEYS.has(key)) continue;
        settings[key] = localStorage.getItem(key);
    }

    let synced;
    if (content && typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
        synced = await chrome.storage.sync.get(null);
        // Rebuilt from `settings` on import; keeping it would just be a stale copy.
        delete synced[SETTINGS_SYNC_KEY];
    }

    // Only videos added by URL — an upload is a file sitting in IndexedDB, not
    // something a JSON backup should be carrying around.
    const allVideos = await loadAllVideos();
    const videos = allVideos
        .filter(video => video.type === 'url')
        .map(({ id, type, kind, name, videoSrc, createdAt }) => ({ id, type, kind, name, videoSrc, createdAt }));

    // Recorded even when it points at a preset or an upload that will not come
    // along for the ride — restoreBackup only acts on it when it resolves to
    // something that exists after import, and otherwise startup falls back the
    // same way it does for any selection that no longer resolves.
    const selectedVideoId = await getSelectedVideoId();

    const backup = {
        format: BACKUP_FORMAT,
        version: BACKUP_VERSION,
        kind: content ? 'full' : 'look',
        exportedAt: new Date().toISOString(),
        settings,
        videos,
        selectedVideoId,
    };
    // Present only in a full backup: a preset has no content to carry.
    if (content) backup.synced = synced || {};
    return backup;
}

function isFullBackup(backup) {
    return Boolean(backup) && backup.kind === 'full';
}

async function restoreBackup(backup) {
    if (!backup || backup.format !== BACKUP_FORMAT) {
        throw new Error('That is not a Bento backup file.');
    }
    if (typeof backup.settings !== 'object' || backup.settings === null) {
        throw new Error('That backup file is missing its settings.');
    }
    if (backup.version > BACKUP_VERSION) {
        throw new Error('That backup was made by a newer version of Bento.');
    }

    const full = isFullBackup(backup);

    if (full) {
        localStorage.clear();
    } else {
        // A preset replaces the look and only the look. Every setting that is
        // not content goes, so what is left afterwards is this preset and not
        // a blend of it with whatever was here; the content settings stay
        // exactly as they are. The keys are collected first because removing
        // while walking localStorage by index skips entries.
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
        keys
            .filter(key => key !== SETTINGS_STAMP_KEY && !CONTENT_SETTING_KEYS.has(key))
            .forEach(key => localStorage.removeItem(key));
    }

    Object.entries(backup.settings).forEach(([key, value]) => {
        // A file exported before a feature was removed still carries its
        // settings; importing one should not bring them back. See RETIRED_KEYS
        // in sync.js.
        if (key === SETTINGS_STAMP_KEY || RETIRED_KEYS.has(key)) return;
        // Somebody else's content settings, in a preset made before presets
        // stopped carrying them.
        if (!full && CONTENT_SETTING_KEYS.has(key)) return;
        localStorage.setItem(key, String(value));
    });

    // Shortcuts, todos and bookmark order: only a full backup puts these back.
    // A preset never reaches chrome.storage.sync at all, even an old one that
    // still has its maker's shortcuts inside it.
    if (full && typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync && backup.synced) {
        // Removed first, not just written over: set() merges, so a key the
        // backup does not carry would survive and leave the result a blend of
        // two setups rather than the one being restored. It shows up most when
        // reverting a preset preview — a sync key the preset introduced that
        // the snapshot behind it never had would otherwise outlive the revert.
        // The sync stamp is left alone; pushSettings() rewrites it below.
        const existing = await chrome.storage.sync.get(null);
        const stale = Object.keys(existing)
            .filter(key => key !== SETTINGS_SYNC_KEY && !(key in backup.synced));
        if (stale.length) await chrome.storage.sync.remove(stale);

        await chrome.storage.sync.set(backup.synced);
    }

    if (Array.isArray(backup.videos) && backup.videos.length) {
        const db = await openDB();
        const tx = db.transaction('videos', 'readwrite');
        const store = tx.objectStore('videos');

        backup.videos.forEach(video => {
            // Only ever put back what we could have put in: a URL video,
            // shaped the way saveUrlVideo shapes one. Anything else in this
            // list did not come from us.
            if (!video || video.type !== 'url') return;
            if (typeof video.id !== 'string' || typeof video.videoSrc !== 'string') return;

            store.put({
                id: video.id,
                type: 'url',
                // A picture or a video. Anything else, or nothing, is a video,
                // which is what every link was before pictures existed.
                kind: video.kind === 'image' ? 'image' : 'video',
                name: video.name || video.videoSrc,
                videoSrc: video.videoSrc,
                thumbnail: null,
                createdAt: video.createdAt,
            });
        });

        await idbDone(tx);
    }

    if (backup.selectedVideoId) {
        await setSelectedVideo(backup.selectedVideoId);
    }

    // Publish before reloading. Otherwise the next load pulls whatever is in
    // chrome.storage.sync, finds it newer than a freshly cleared local stamp,
    // and overwrites everything that was just imported.
    await pushSettings();
}

function downloadBackup(backup, name) {
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `${name}-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();

    URL.revokeObjectURL(url);
}

exportSettingsBtn.addEventListener('click', async () => {
    try {
        downloadBackup(await buildBackup(), 'bento-preset');
        showBackupStatus('Preset exported. It holds the look only.');
    } catch (error) {
        showBackupStatus(`Could not export: ${error.message}`, true);
    }
});

const exportFullBtn = document.getElementById('export-backup');

if (exportFullBtn) {
    exportFullBtn.addEventListener('click', async () => {
        try {
            downloadBackup(await buildBackup({ content: true }), 'bento-backup');
            showBackupStatus('Full backup exported, shortcuts and todos included.');
        } catch (error) {
            showBackupStatus(`Could not export: ${error.message}`, true);
        }
    });
}

importSettingsBtn.addEventListener('click', () => importSettingsFile.click());

importSettingsFile.addEventListener('change', async () => {
    const file = importSettingsFile.files[0];
    if (!file) return;

    try {
        const backup = JSON.parse(await file.text());

        if (isFullBackup(backup)) {
            // Replaces content as well, so it is not something to preview and
            // revert: it is the deliberate "make this computer like that one".
            await restoreBackup(backup);
            showBackupStatus('Backup restored. Reloading…');
        } else {
            // A preset file gets the same keep-or-revert preview as a preset
            // from anywhere else.
            const name = file.name.replace(/\.json$/i, '') || 'Imported preset';
            if (!await startPreview(backup, name)) {
                showBackupStatus('Something else is still being applied.', true);
                return;
            }
            showBackupStatus('Previewing the preset. Reloading…');
        }
        setTimeout(() => location.reload(), 400);
    } catch (error) {
        const message = error instanceof SyntaxError ? 'That file is not valid JSON.' : error.message;
        showBackupStatus(`Could not import: ${message}`, true);
    } finally {
        // So picking the same file twice still fires a change event.
        importSettingsFile.value = '';
    }
});

// ---------------------------
// Built-in presets
// ---------------------------
// Each one is a folder shipped with the extension rather than typed in: a
// backup file in the same format restoreBackup already knows how to read, so
// applying one is that function pointed at a bundled file instead of a picked
// one, plus a screenshot of the setup it produces.
//
// Guards against a second one being started mid-apply — restoreBackup clears
// localStorage partway through, so overlapping runs would race each other
// there rather than simply queueing. Shared by every caller: a preset from the
// market and one saved from setups.js end up in the same function and collide
// just as badly.
let applyingPreset = false;

// Puts a whole backup on the page as something the next load offers to keep or
// undo. Presets from the market and your own saved ones both come through
// here — the difference between them is upstream, in where the backup came from.
//
// Returns false without doing anything if an apply is already running. On
// success the caller is expected to reload: the marker written here is what the
// load after it reads.
async function startPreview(backup, name) {
    if (applyingPreset) return false;
    applyingPreset = true;

    try {
        // What is here right now, so a preview that gets cancelled has
        // something to come back to. Read before restoreBackup touches
        // anything, written after — restoreBackup starts by clearing
        // localStorage and this needs to survive that.
        const revertTo = await buildBackup();
        closeSettings();
        // Applied as a preset whatever it is: a full backup that reaches here
        // (a saved preset from before the split, or one handed out by the
        // market) must not bring its content along.
        await restoreBackup({ ...backup, kind: 'look' });

        // The token pairs the marker with this tab; see checkPendingPreset.
        const token = crypto.randomUUID();
        localStorage.setItem(PENDING_PRESET_KEY, JSON.stringify({
            name, revertTo, token, at: Date.now(),
        }));
        sessionStorage.setItem(PREVIEW_TOKEN_KEY, token);

        return true;
    } catch (error) {
        applyingPreset = false;
        throw error;
    }
}

// ── Presets from the market ──
//
// A preset on the market is the same backup file an export writes; it just
// arrives over the network instead of from a file. What is pasted is
// either a preset's own code (BP…, enough for a free one) or that with the
// buyer's profile code in front (BU…-BP…), which is how the server knows a
// paid one is theirs. Nothing is signed in here: the code is sent, the preset
// comes back, and setups.js keeps it in My Presets.
//
const MARKET_SITE = 'https://bentonewtab.com';

const marketForm = document.getElementById('market-form');
const marketInput = document.getElementById('market-code-input');
const marketButton = document.getElementById('market-load');
const marketStatus = document.getElementById('market-status');

let marketStatusTimer;

function showMarketStatus(message, isError = false) {
    marketStatus.textContent = message;
    marketStatus.classList.toggle('error', isError);

    clearTimeout(marketStatusTimer);
    marketStatusTimer = setTimeout(() => {
        marketStatus.textContent = '';
        marketStatus.classList.remove('error');
    }, 9000);
}

async function loadFromMarket(code) {
    let response;
    try {
        // Sent as plain text: the server picks the codes out of whatever was
        // pasted, and a plain-text POST needs no preflight.
        response = await fetch(`${MARKET_SITE}/api/v1/market/load`, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain' },
            body: code,
        });
    } catch {
        throw new Error('Could not reach the market. Check your connection.');
    }

    let data = null;
    try { data = await response.json(); } catch { /* not JSON */ }

    if (!response.ok) {
        throw new Error((data && data.message) || 'The market could not load that preset.');
    }
    if (!data || !data.preset || data.preset.format !== 'bento-backup') {
        throw new Error('The market returned something that is not a preset.');
    }
    return data;
}

if (marketForm) {
    document.querySelectorAll('[data-market-link]').forEach(link => {
        link.href = `${MARKET_SITE}/market`;
    });

    marketForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const code = marketInput.value.trim();
        if (!code) {
            showMarketStatus('Paste the code from the preset\'s page first.', true);
            marketInput.focus();
            return;
        }

        marketButton.disabled = true;
        showMarketStatus('Loading…');

        try {
            // The preset's own code is what tells a second load of the same
            // one from a different preset.
            const itemCode = (code.toUpperCase().match(/BP[A-Z0-9]{10}/) || [null])[0];

            // A preset loaded before is already here, picture and all, so the
            // market is not asked for it twice. Deleting it from My Presets is
            // what makes the next load fetch the seller's latest.
            const kept = await findMarketPreset(itemCode);
            if (kept) {
                if (!await startPreview(kept.backup, kept.name)) {
                    showMarketStatus('Something else is still being applied.', true);
                    return;
                }
                showMarketStatus(`Previewing ${kept.name} from My Presets. Reloading…`);
                setTimeout(() => location.reload(), 400);
                return;
            }

            const { preset, title, thumbnail } = await loadFromMarket(code);
            // Kept before it is previewed, so it is in My Presets whether the
            // preview is kept or reverted.
            // The seller's own screenshot is what My Presets shows for it. Only
            // a path on the market's own media route is taken: the address is
            // built here, never used as the server sent it.
            const image = typeof thumbnail === 'string' && /^\/market\/media\/[\w-]+\.png$/.test(thumbnail)
                ? MARKET_SITE + thumbnail
                : null;
            const name = await keepMarketPreset(preset, title, itemCode, image);

            if (!await startPreview(preset, name)) {
                showMarketStatus('Something else is still being applied.', true);
                return;
            }

            showMarketStatus(`Previewing ${name}. Reloading…`);
            setTimeout(() => location.reload(), 400);
        } catch (error) {
            showMarketStatus(error.message, true);
        } finally {
            marketButton.disabled = false;
        }
    });
}

// ---------------------------
// Support the developer
// ---------------------------
// Where the button at the bottom of the Author tab goes. If this is ever
// emptied, the button says so rather than opening nothing.
const DONATE_URL = 'https://www.patreon.com/c/Sabbir2705';

const presetSupportBtn = document.getElementById('preset-support-btn');

if (presetSupportBtn) {
    presetSupportBtn.addEventListener('click', () => {
        if (!DONATE_URL) {
            // Its own line under the button: the preset status sits in
            // another tab now, where nobody would see it.
            const note = document.getElementById('author-status');
            if (note) {
                note.textContent = 'No donation page has been set up yet.';
                note.classList.add('error');
            }
            return;
        }
        // noopener: the page being opened has no business holding a handle on
        // this one.
        window.open(DONATE_URL, '_blank', 'noopener');
    });
}

// ---------------------------
// Preset preview confirmation
// ---------------------------
// startPreview already commits the preset — settings, sync, IndexedDB — the
// moment it runs, same as import. What is missing without this section is a
// way back out: the marker it leaves behind is what turns that commit into
// something a person gets to approve or undo on the very next load, while the
// snapshot taken before still exists to return to.
const presetConfirmBar = document.getElementById('preset-confirm-bar');
const presetConfirmName = document.getElementById('preset-confirm-name');
const presetConfirmKeep = document.getElementById('preset-confirm-keep');
const presetConfirmCancel = document.getElementById('preset-confirm-cancel');

function checkPendingPreset() {
    const raw = localStorage.getItem(PENDING_PRESET_KEY);
    if (!raw) return;

    let pending;
    try {
        pending = JSON.parse(raw);
    } catch {
        localStorage.removeItem(PENDING_PRESET_KEY);
        return;
    }

    // Only the tab that applied the preset gets to decide it. This is a new
    // tab page, so a second one is a Ctrl+T away: without this check that tab
    // would fall into the "already shown" branch below and revert a preview
    // the first tab is still sitting in front of, leaving its confirm bar
    // wired to a marker that no longer exists.
    if (sessionStorage.getItem(PREVIEW_TOKEN_KEY) !== pending.token) {
        // A marker nobody owns any more: the tab that made it was closed
        // mid-preview, so there is no one left to ask and the preset stays.
        // Dropping the marker only stops the snapshot behind it sitting in
        // localStorage for good. A marker with no timestamp predates this
        // scheme and has no owner that could ever match, so it goes now.
        if (!pending.at || Date.now() - pending.at > PREVIEW_STALE_MS) {
            localStorage.removeItem(PENDING_PRESET_KEY);
        }
        return;
    }

    // A preview gets exactly the one load it was reloaded for to be kept or
    // reverted. Finding the marker still here on a later load of the same tab
    // — a plain refresh — means that load came and went with neither, so it is
    // treated the same as clicking Revert rather than left to linger.
    if (pending.shown) {
        localStorage.removeItem(PENDING_PRESET_KEY);
        sessionStorage.removeItem(PREVIEW_TOKEN_KEY);
        restoreBackup(pending.revertTo).then(() => location.reload());
        return;
    }
    pending.shown = true;
    localStorage.setItem(PENDING_PRESET_KEY, JSON.stringify(pending));

    presetConfirmName.textContent = pending.name;

    document.body.classList.add('previewing-preset');

    presetConfirmKeep.onclick = () => {
        localStorage.removeItem(PENDING_PRESET_KEY);
        sessionStorage.removeItem(PREVIEW_TOKEN_KEY);
        document.body.classList.remove('previewing-preset');
    };

    // restoreBackup clears localStorage, which takes the marker with it; the
    // token is this tab's own and has to be dropped by hand.
    presetConfirmCancel.onclick = async () => {
        document.body.classList.remove('previewing-preset');
        sessionStorage.removeItem(PREVIEW_TOKEN_KEY);
        await restoreBackup(pending.revertTo);
        location.reload();
    };
}

if (presetConfirmBar) checkPendingPreset();
