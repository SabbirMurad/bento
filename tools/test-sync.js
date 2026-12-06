// Exercises assets/js/sync.js against stubbed chrome.storage + localStorage.
// The browser cannot test this: chrome.storage is undefined over localhost.
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const SRC = fs.readFileSync(path.resolve(__dirname, '../assets/js/sync.js'), 'utf8');

function makeLocalStorage(initial = {}) {
    const map = new Map(Object.entries(initial));
    return {
        get length() { return map.size; },
        key: i => [...map.keys()][i],
        getItem: k => (map.has(k) ? map.get(k) : null),
        setItem: (k, v) => map.set(k, String(v)),
        removeItem: k => map.delete(k),
        _dump: () => Object.fromEntries(map),
    };
}

function run({ local = {}, synced = undefined, noChrome = false }) {
    const localStorage = makeLocalStorage(local);
    const written = [];
    let reloaded = false;
    const warnings = [];

    const chrome = noChrome ? undefined : {
        storage: {
            sync: {
                get: async () => (synced === undefined ? {} : { 'bento-settings': synced }),
                set: async obj => { written.push(obj['bento-settings']); },
            },
        },
    };

    const ctx = {
        localStorage,
        chrome,
        console: { warn: (...a) => warnings.push(a.join(' ')) },
        location: { reload: () => { reloaded = true; } },
        setTimeout, clearTimeout, Promise, JSON, Date, Number, Object, String,
    };
    vm.createContext(ctx);
    vm.runInContext(SRC, ctx);

    return { ctx, localStorage, written, warnings, reloaded: () => reloaded };
}

const settle = () => new Promise(r => setTimeout(r, 60));
let failures = 0;
function check(name, cond, extra = '') {
    console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  <- ' + extra}`);
    if (!cond) failures++;
}

(async () => {
    // 1. No chrome.storage (localhost): must not crash, page still writes locally.
    {
        const t = run({ noChrome: true, local: { 'clock-style': 'clock-v4' } });
        t.localStorage.setItem('glass-color', '#123456');
        await settle();
        check('no chrome.storage: writes still land locally',
            t.localStorage.getItem('glass-color') === '#123456');
        check('no chrome.storage: nothing pushed', t.written.length === 0);
    }

    // 2. Sync holds a newer snapshot: the synced key is taken, and a look
    //    another machine saved is not.
    {
        const t = run({
            local: {
                'google-items': '[]', 'clock-style': 'clock-v1',
                'clock-position-wrapper-position': '{"left":"10%"}', 'settings-synced-at': '1000',
            },
            synced: { at: 5000, values: {
                'google-items': '[{"id":"gmail","on":true}]', 'clock-style': 'clock-v6',
                'clock-position-wrapper-position': '{"left":"40%"}', 'glass-color': '#abcdef',
                'musicPlayerData': '{}',
            } },
        });
        await settle();
        check('newer remote: synced key seeded from sync',
            t.localStorage.getItem('google-items') === '[{"id":"gmail","on":true}]', t.localStorage.getItem('google-items'));
        check('newer remote: style is left as this machine had it',
            t.localStorage.getItem('clock-style') === 'clock-v1', t.localStorage.getItem('clock-style'));
        check('newer remote: position is left as this machine had it',
            t.localStorage.getItem('clock-position-wrapper-position') === '{"left":"10%"}');
        check('newer remote: an unsynced key does not arrive',
            t.localStorage.getItem('glass-color') === null);
        check('newer remote: a retired key does not arrive',
            t.localStorage.getItem('musicPlayerData') === null);
        check('newer remote: stamp advanced',
            t.localStorage.getItem('settings-synced-at') === '5000');
        check('newer remote: reloaded once', t.reloaded());
    }

    // 2b. A newer snapshot whose synced keys match what is here already: there
    //     is nothing to redraw, so no reload.
    {
        const t = run({
            local: { 'google-items': '[]', 'clock-style': 'clock-v1', 'settings-synced-at': '1000' },
            synced: { at: 5000, values: { 'google-items': '[]', 'clock-style': 'clock-v6' } },
        });
        await settle();
        check('newer remote, same content: no reload', !t.reloaded());
        check('newer remote, same content: stamp still advanced',
            t.localStorage.getItem('settings-synced-at') === '5000');
    }

    // 3. Sync holds an older snapshot: local wins, no reload.
    {
        const t = run({
            local: { 'google-items': '[1]', 'settings-synced-at': '9000' },
            synced: { at: 4000, values: { 'google-items': '[2]' } },
        });
        await settle();
        check('older remote: local kept',
            t.localStorage.getItem('google-items') === '[1]');
        check('older remote: no reload', !t.reloaded());
    }

    // 4. A write to a synced key pushes a snapshot, debounced, and the
    //    snapshot carries the synced keys only.
    {
        const t = run({ local: { 'clock-style': 'clock-v5', 'musicPlayerData': '{}' }, synced: undefined });
        check('retired key removed locally', t.localStorage.getItem('musicPlayerData') === null);
        t.localStorage.setItem('google-items', '[1]');
        t.localStorage.setItem('google-items', '[1,2]');
        await settle();
        check('write: nothing pushed before the debounce', t.written.length === 0);
        await new Promise(r => setTimeout(r, 1700));
        check('write: exactly one push for two rapid writes', t.written.length === 1, `got ${t.written.length}`);
        check('write: push carries the synced value',
            t.written[0] && t.written[0].values['google-items'] === '[1,2]');
        check('write: push carries nothing else',
            t.written[0] && Object.keys(t.written[0].values).join() === 'google-items',
            t.written[0] && Object.keys(t.written[0].values).join());
    }

    // 4b. A style write stays on this machine: no push at all.
    {
        const t = run({ local: { 'google-items': '[1]' }, synced: undefined });
        t.localStorage.setItem('clock-style', 'clock-v5');
        t.localStorage.setItem('clock-position-wrapper-position', '{"left":"40%"}');
        t.localStorage.removeItem('glass-color');
        await new Promise(r => setTimeout(r, 1700));
        check('style write: lands locally', t.localStorage.getItem('clock-style') === 'clock-v5');
        check('style write: nothing pushed', t.written.length === 0, `got ${t.written.length}`);
    }

    // 5. Oversized settings: warn, do not push.
    {
        const t = run({ local: {} });
        t.localStorage.setItem('google-items', 'x'.repeat(9000));
        await new Promise(r => setTimeout(r, 1700));
        check('oversized: refused rather than thrown', t.written.length === 0);
        check('oversized: warned', t.warnings.some(w => w.includes('not syncing')), t.warnings.join('|'));
    }

    console.log(failures ? `\n${failures} FAILED` : '\nall passed');
    process.exit(failures ? 1 : 0);
})();
