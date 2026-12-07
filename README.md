# Bento

A Chrome new tab page you arrange yourself. The clock, bookmarks, shortcuts,
search bar and Google links are pieces you move, restyle, reorder or switch
off — none of it is fixed in place.

Chrome extension, Manifest V3, no build step, no dependencies.

## Running it locally

```
chrome://extensions  →  Developer mode  →  Load unpacked  →  pick this folder
```

Open a new tab. Changes to the source show up on reload; changes to
`manifest.json` need the extension reloaded from `chrome://extensions`.

Serving the folder over `http://localhost` also works for quick CSS and layout
work, but `chrome.bookmarks`, `chrome.history` and `chrome.storage` are
undefined there, so bookmarks and shortcuts throw on load and stay empty.
Anything touching those has to be checked in the real extension.

## What can be customised

| Area | Controls |
| --- | --- |
| Clock | Eleven faces, text colour, position |
| Background | Image or video, blur, shadow, blend mode |
| Bookmarks | Show/hide, text colour, position, full-screen grid, drag to reorder or refile |
| Shortcuts | Add/remove, drag to reorder, row or column, spacing, colour, position |
| Search | Show/hide, position, history suggestions |
| Google | Fifty services to pick from, drag to reorder, colour, position |
| Palette | One text colour, accent and glass tint every widget falls back to |
| Fonts | A page-wide typeface, or one you add from a file |
| General | Arrange widgets on the page |
| Setups | Save the whole page under a name, switch between them, rename, delete |

## Layout

```
manifest.json          MV3 manifest. Only override is chrome_url_overrides.newtab
index.html             The whole page, plus the settings sidebar markup
assets/js/
  utils.js             Favicon URLs, url helpers. Loads first
  settings.js          Settings sidebar: tabs, colours, positions, widget visibility
  clock.js             All eleven clock faces and the tick
  bookmark.js          Bookmarks bar, reordering
  shortcuts.js         Shortcut tiles and the add/reorder sidebar
  background.js        Background image, blur, shadow, blend
  background-video.js  Background video, stored in IndexedDB
  google.js            The fifty-service catalogue, picker and panel
  arrange.js           Drag widgets on the page. Loads after settings.js
assets/css/            One stylesheet per area, same names
assets/brand/          Logo, and the theme-aware SVG favicon
tools/                 Generators, see below
```

### Two things worth knowing before editing

**Widget positions have one owner.** `settings.js` registers each positionable
widget in `widgetPositionControls`, keyed by the element id in the panel's
`content-id`. Dragging a widget calls `place()` on that entry, so the align
buttons, the number inputs and `localStorage` never disagree about where
something is. Add a widget by adding one line of markup:

```html
<div class="item position" content-id="my-widget" default-vertical="top"></div>
```

The six buttons and four inputs inside it are generated. `default-horizontal`
and `default-vertical` say which edge the widget's own CSS anchors it to —
they cannot be read off the element, because an absolutely positioned box
resolves `left` and `top` to pixels even when the stylesheet only set `right`
and `bottom`.

**Positions are stored as percentages.** The number boxes and the drag both
work in pixels, but `setAxis` converts on the way into the inline style and
`localStorage`, so a widget keeps its place as the window is resized. Widgets
are a fixed size, though, so a layout still only fits the screen it was arranged
on — which is why positions do not sync (see Permissions and storage below).
A position saved by an older version is in pixels; `loadPosition`
converts it against the current window the first time it reads it and writes
the result back.

**Widget visibility is declarative too.** Put
`data-widget-toggle="<element id>"` on a checkbox and it gets a working
show/hide, stored under `widget-visible:<id>`.

## Generators

Output is committed, so none of this runs at install time. Node only, no
dependencies.

```
node tools/make-clock-thumbs.js    # assets/image/clock_option/*.svg
node tools/make-brand-assets.js    # assets/brand/*.svg, assets/favicon/icon*.png
node tools/make-package.js         # dist/<name>-<version>.zip
```

The thumbnails and icons are generated rather than drawn because they are not
meant to be hand-edited — the word clock preview alone is 110 SVG elements,
and the PNG icons are rasterised in Node so there is no dependency to install.

## Tests

Two things the browser is a poor place to check, so they run in Node instead.
Both print `all passed` and exit non-zero on a failure.

```
node tools/test-sync.js            # sync.js against a stubbed chrome.storage
node tools/test-positions.js       # the pixels-to-percentage position conversion
node tools/test-bookmarks.js       # the bookmark tree after a reorder or a move
```

## Building for the Chrome Web Store

1. Bump `"version"` in `manifest.json`. The store rejects a version it has
   already accepted.
2. `node tools/make-package.js`
3. Upload `dist/bento - new tab-<version>.zip` at the
   [Developer Dashboard](https://chrome.google.com/webstore/devconsole) under
   Package → Upload new package.

The script ships only what the extension loads, and refuses to build if a
shipped file points at an asset that would not be in the zip — that class of
bug otherwise only appears once installed from the store.

## Permissions

Four, each for one visible thing:

- `bookmarks` — the bookmarks bar
- `history` — suggestions in the search bar
- `storage` — shortcuts and bookmark order
- `search` — sending a search to the browser's default search engine

Search suggestions come from Google by default. Picking DuckDuckGo, Bing or
Brave instead asks for access to that one site at that moment; nothing is
requested until then.

Settings live in `localStorage`. Only content follows you between machines:
shortcuts, todos and bookmark order live in `chrome.storage.sync` directly, and
`sync.js` mirrors the Google services you picked into it (the keys in
`SYNCED_KEYS`). Everything about how the page looks — positions, sizes,
colours, the clock face, fonts, which widgets are on, the background — stays on
the machine it was set on, because a layout arranged for one window does not
fit another. Export and import, or a saved setup, is how to carry a look across
deliberately.

Site icons come from Google's public favicon service and the page fonts from
Google Fonts. There is no account and no analytics. The only request to bentonewtab.com is
loading a preset from the market, which sends the preset code you pasted and
nothing else.

## The music player, removed

There used to be a dormant music / YouTube player here — `music-player.js`,
`youtube_player.js`, `service-worker.js`, `content-script.js` and
`player-sandbox.*`. It is gone, not merely switched off.

It could not have come back as written. It loaded `youtube.com/iframe_api`,
which is remote code and not allowed under MV3, and the permissions it
needed — host access to every site plus `declarativeNetRequest` — are what
made a new tab extension look like it modified browsing. Keeping the files
around only meant shipping code a reviewer would ask about.

The history is in git if any of it is ever wanted again.
