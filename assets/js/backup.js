// Export and import your setup as a file.
//
// State is spread across three stores: settings in localStorage, shortcuts and
// bookmark order in chrome.storage.sync, and the background image or video in
// IndexedDB. A backup reaches the first two, plus the part of the third that is
// cheap to carry: a video added by URL is just a link, so it travels with the
// rest. An uploaded video is the file itself — that would turn a small settings
// file into a large one, so those are left out on purpose.

const BACKUP_FORMAT = 'bento-backup';
const BACKUP_VERSION = 1;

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

async function buildBackup() {
    const settings = {};
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        // The sync stamp describes this machine's relationship to
        // chrome.storage.sync, which means nothing on the machine restoring it.
        // The pending-preset marker is this tab's own bookkeeping, not a setting.
        if (key !== SETTINGS_STAMP_KEY && key !== PENDING_PRESET_KEY) {
            settings[key] = localStorage.getItem(key);
        }
    }

    let synced = {};
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
        synced = await chrome.storage.sync.get(null);
        // Rebuilt from `settings` on import; keeping it would just be a stale copy.
        delete synced[SETTINGS_SYNC_KEY];
    }

    // Only videos added by URL — an upload is a file sitting in IndexedDB, not
    // something a JSON backup should be carrying around.
    const allVideos = await loadAllVideos();
    const videos = allVideos
        .filter(video => video.type === 'url')
        .map(({ id, type, name, videoSrc, createdAt }) => ({ id, type, name, videoSrc, createdAt }));

    // Recorded even when it points at a preset or an upload that will not come
    // along for the ride — restoreBackup only acts on it when it resolves to
    // something that exists after import, and otherwise startup falls back the
    // same way it does for any selection that no longer resolves.
    const selectedVideoId = await getSelectedVideoId();

    return {
        format: BACKUP_FORMAT,
        version: BACKUP_VERSION,
        exportedAt: new Date().toISOString(),
        settings,
        synced,
        videos,
        selectedVideoId,
    };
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

    localStorage.clear();
    Object.entries(backup.settings).forEach(([key, value]) => {
        // A file exported before a feature was removed still carries its
        // settings; importing one should not bring them back. See RETIRED_KEYS
        // in sync.js.
        if (key === SETTINGS_STAMP_KEY || RETIRED_KEYS.has(key)) return;
        localStorage.setItem(key, String(value));
    });

    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync && backup.synced) {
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

exportSettingsBtn.addEventListener('click', async () => {
    try {
        const backup = await buildBackup();
        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `bento-settings-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();

        URL.revokeObjectURL(url);
        showBackupStatus('Settings exported.');
    } catch (error) {
        showBackupStatus(`Could not export: ${error.message}`, true);
    }
});

importSettingsBtn.addEventListener('click', () => importSettingsFile.click());

importSettingsFile.addEventListener('change', async () => {
    const file = importSettingsFile.files[0];
    if (!file) return;

    try {
        const backup = JSON.parse(await file.text());
        await restoreBackup(backup);
        showBackupStatus('Settings restored. Reloading…');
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
// Both paths are spelled out rather than built from a folder name. The
// packager can only check a reference it sees as a complete literal, so a
// path assembled at runtime would ship unverified — and a preset that 404s
// only once installed is exactly what that check exists to catch.
const PRESETS = [
    { settings: 'assets/presets/preset_1/settings.json', thumbnail: 'assets/presets/preset_1/thumbnail.webp' },
    { settings: 'assets/presets/preset_2/settings.json', thumbnail: 'assets/presets/preset_2/thumbnail.webp' },
    { settings: 'assets/presets/preset_3/settings.json', thumbnail: 'assets/presets/preset_3/thumbnail.webp' },
    { settings: 'assets/presets/preset_4/settings.json', thumbnail: 'assets/presets/preset_4/thumbnail.webp' },
    { settings: 'assets/presets/preset_5/settings.json', thumbnail: 'assets/presets/preset_5/thumbnail.webp' },
    { settings: 'assets/presets/preset_6/settings.json', thumbnail: 'assets/presets/preset_6/thumbnail.webp' },
];

const presetGallery = document.querySelector('.preset-gallery');
const presetStatus = document.getElementById('preset-status');

let presetStatusTimer;

function showPresetStatus(message, isError = false) {
    presetStatus.textContent = message;
    presetStatus.classList.toggle('error', isError);

    clearTimeout(presetStatusTimer);
    presetStatusTimer = setTimeout(() => {
        presetStatus.textContent = '';
        presetStatus.classList.remove('error');
    }, 6000);
}

// Guards against a second one being started mid-apply — restoreBackup clears
// localStorage partway through, so overlapping runs would race each other
// there rather than simply queueing. Shared by both callers: a bundled preset
// and a setup saved from setups.js end up in the same function and collide
// just as badly.
let applyingPreset = false;

// Puts a whole backup on the page as something the next load offers to keep or
// undo. Both the bundled presets and your own saved setups come through here —
// the difference between them is upstream, in where the backup came from.
//
// Returns false without doing anything if an apply is already running. On
// success the caller is expected to reload: the marker written here is what the
// load after it reads.
async function startPreview(backup, name, { keepLabel } = {}) {
    if (applyingPreset) return false;
    applyingPreset = true;

    try {
        // What is here right now, so a preview that gets cancelled has
        // something to come back to. Read before restoreBackup touches
        // anything, written after — restoreBackup starts by clearing
        // localStorage and this needs to survive that.
        const revertTo = await buildBackup();
        closeSettings();
        await restoreBackup(backup);

        // The token pairs the marker with this tab; see checkPendingPreset.
        const token = crypto.randomUUID();
        localStorage.setItem(PENDING_PRESET_KEY, JSON.stringify({
            name, revertTo, token, keepLabel, at: Date.now(),
        }));
        sessionStorage.setItem(PREVIEW_TOKEN_KEY, token);

        return true;
    } catch (error) {
        applyingPreset = false;
        throw error;
    }
}

async function applyPreset(file, name) {
    showPresetStatus(`Applying ${name}…`);

    try {
        const response = await fetch(file);
        if (!response.ok) throw new Error(`${file} is missing from this build.`);

        if (!await startPreview(await response.json(), name)) {
            showPresetStatus('Something else is still being applied.', true);
            return;
        }

        showPresetStatus(`Previewing ${name}. Reloading…`);
        setTimeout(() => location.reload(), 400);
    } catch (error) {
        showPresetStatus(`Could not apply ${name}: ${error.message}`, true);
    }
}

function renderPresetGallery() {
    const fragment = document.createDocumentFragment();

    PRESETS.forEach((preset, index) => {
        const name = `Preset ${index + 1}`;

        const item = document.createElement('div');
        item.className = 'item';
        // Lazy because the Presets pane starts hidden and these are full-size
        // screenshots — nothing should be decoding five of them for a tab
        // nobody has opened.
        item.innerHTML = `
            <div class="bg-wrapper">
              <img class="thumbnail" alt="" loading="lazy" decoding="async">
            </div>
            <p></p>
        `;
        // Set rather than interpolated, same reasoning as the video gallery:
        // nothing belongs pasted into markup that does not have to be.
        item.querySelector('.thumbnail').src = preset.thumbnail;
        item.querySelector('p').textContent = name;
        item.onclick = () => applyPreset(preset.settings, name);

        fragment.appendChild(item);
    });

    // The tile after the last real one, rather than a sentence underneath the
    // gallery. In the grid it reads as the space the next preset will fill,
    // which is what the sentence was trying to say. Not an .item: that class
    // carries the hover and the pointer cursor, and there is nothing here to
    // click.
    const soon = document.createElement('div');
    soon.className = 'preset-soon';
    soon.innerHTML = `
        <div class="preset-soon-slot">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/>
            <path d="M18.4 15.4l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/>
          </svg>
        </div>
        <p>More coming soon</p>
    `;
    fragment.appendChild(soon);

    presetGallery.replaceChildren(fragment);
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
// applyPreset already commits the preset — settings, sync, IndexedDB — the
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

    // A bundled preset is kept by unlocking it, and the markup says so with a
    // padlock. A setup you saved yourself was never locked, so the same bar has
    // to say something else — set here rather than in the markup, because one bar
    // serves both. The padlock is a child of this button, so replacing the
    // children is what takes it away along with the old word.
    if (pending.keepLabel) presetConfirmKeep.replaceChildren(pending.keepLabel);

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
