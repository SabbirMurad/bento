// Mirrors the settings that are content into chrome.storage.sync, so signing
// into Chrome on another machine brings them with it. Which Google services
// you picked is the only one that needs this: shortcuts, todos and bookmark
// order are written to chrome.storage.sync by their own files.
//
// Everything else — positions, sizes, colours, the clock face, fonts, which
// widgets are on — is how the page looks, and stays on the machine it was set
// on. It used to sync as well, and that could not work: a layout is arranged
// for the window in front of you, and two machines with different windows
// (a 1080p laptop at 125% scaling is 1536 wide, the same panel at 100% is
// 1920) each kept overwriting the other with an arrangement that only fitted
// the screen it was made on.
//
// Settings stay in localStorage as the working copy. Everything downstream
// reads them synchronously while it starts, and chrome.storage.sync is async,
// so making it the primary store would mean restructuring every read site.

// The settings that follow you between machines. A setting has to be listed
// here to sync; one that is not is per-machine.
const SYNCED_KEYS = new Set([
    'google-items',
]);

// Settings belonging to features that have since been taken out. Deleting one
// locally is not enough on its own: the snapshot on another machine still
// carries it, and the pull below writes back every key it is given — so a
// removed setting would reappear on the next load, and go on being exported
// and synced forever. Listed here so all three paths can agree on it.
const RETIRED_KEYS = new Set([
    // The music player, removed in 127e813.
    'musicPlayerData',
    // Compact View, removed with the bookmark bar itself — there is one
    // presentation now, so there is nothing for this to have chosen between.
    'bookmark-compact',
]);

const SETTINGS_SYNC_KEY = 'bento-settings';
const SETTINGS_STAMP_KEY = 'settings-synced-at';
const SETTINGS_PUSH_DELAY = 1500;
// chrome.storage.sync rejects any single item over 8KB.
const SETTINGS_MAX_BYTES = 7500;

const syncStore = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync;

// Patched below, so the originals are kept to write without re-triggering a push.
const nativeSetItem = localStorage.setItem.bind(localStorage);
const nativeRemoveItem = localStorage.removeItem.bind(localStorage);

function settingsSnapshot() {
    const values = {};
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (SYNCED_KEYS.has(key)) values[key] = localStorage.getItem(key);
    }
    return values;
}

// Nothing may be pushed until the pull has been given its chance, or a write
// during startup would stamp local as the newest and bury a newer snapshot
// from another machine before it was ever read.
let resolvePull;
const pullSettled = new Promise(resolve => { resolvePull = resolve; });

let pushTimer;

async function pushSettings() {
    await pullSettled;
    if (!syncStore) return;

    const payload = { at: Date.now(), values: settingsSnapshot() };
    const size = JSON.stringify(payload).length;

    if (size > SETTINGS_MAX_BYTES) {
        console.warn(`[bento] settings are ${size} bytes, over the ${SETTINGS_MAX_BYTES} chrome.storage.sync allows for one item — not syncing`);
        return;
    }

    try {
        await chrome.storage.sync.set({ [SETTINGS_SYNC_KEY]: payload });
        nativeSetItem(SETTINGS_STAMP_KEY, String(payload.at));
    } catch (error) {
        console.warn('[bento] could not sync settings:', error.message);
    }
}

function schedulePush() {
    clearTimeout(pushTimer);
    pushTimer = setTimeout(pushSettings, SETTINGS_PUSH_DELAY);
}

// Every setting in the project is written through localStorage, so patching
// the two writers here catches a synced one wherever it is saved from. Only a
// synced key schedules a push: a colour changed on this machine is no reason
// to stamp this machine's copy of the content as the newest.
localStorage.setItem = (key, value) => {
    nativeSetItem(key, value);
    if (SYNCED_KEYS.has(key)) schedulePush();
};

localStorage.removeItem = key => {
    nativeRemoveItem(key);
    if (SYNCED_KEYS.has(key)) schedulePush();
};

// A retired key only needs taking out of this machine's localStorage. The
// snapshot is built from SYNCED_KEYS, so it cannot carry one out again, and
// the pull below ignores one that an older snapshot still holds.
RETIRED_KEYS.forEach(key => nativeRemoveItem(key));

(async () => {
    if (!syncStore) {
        resolvePull();
        return;
    }

    try {
        const stored = (await chrome.storage.sync.get(SETTINGS_SYNC_KEY))[SETTINGS_SYNC_KEY];
        const localStamp = Number(localStorage.getItem(SETTINGS_STAMP_KEY) || 0);

        if (stored && stored.values && stored.at > localStamp) {
            // Only the synced keys are taken. A snapshot written by a version
            // that still synced everything carries that machine's positions
            // and colours too, and those are exactly what must not land here.
            let changed = false;
            Object.entries(stored.values).forEach(([key, value]) => {
                if (!SYNCED_KEYS.has(key) || localStorage.getItem(key) === value) return;
                nativeSetItem(key, value);
                changed = true;
            });
            nativeSetItem(SETTINGS_STAMP_KEY, String(stored.at));

            // The page has already read localStorage and drawn itself by now,
            // and there is no way to hand it a new set of values afterwards.
            // Reloading is the honest option; it only happens when another
            // machine actually saved something different, and the stamp
            // written above stops it happening twice.
            if (changed) {
                resolvePull();
                location.reload();
                return;
            }
        }
    } catch (error) {
        console.warn('[bento] could not read synced settings:', error.message);
    }

    resolvePull();
})();
