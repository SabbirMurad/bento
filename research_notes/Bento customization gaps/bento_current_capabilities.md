# Bento - New Tab: current customization capabilities and hard limits (working tree, 2026-12-06)

Method: read from the code in `D:\bento` only (no web). Citations are `file:line` relative to `D:\bento`. "Not present" means I searched or read the relevant file and found no such control; where that rests on a grep rather than a full read it is listed under Inferences. Files read in full: `index.html`, `manifest.json`, `README.md`, `assets/js/{settings,arrange,background-video,background,fonts,clock,quote,todo,shortcuts,backup,setups,sync,google,utils}.js`, `assets/css/style.css`. Read in part or by grep: `console.js`, `bookmark.js`, `colorpicker.js`, the other stylesheets.

Positionable widgets (the complete set, 9): clock, shortcuts, search bar, quote, and five corner icons (terminal, settings, Google, todo, bookmark). Each is one `.item.position` panel in `index.html` (541-545, 749-754, 785-789, 917-921, 968-973, 989-994, 1010-1015, 1032-1037, 1053-1058).

---

## 1. Per widget: what can be changed and what is fixed

### Takeaway
Every widget has show/hide and position; beyond that, styling is thin and uneven. Only the clock (face, scale, colour), quote (text, colour, font, size, weight, spacing, width) and shortcuts (11 tile shapes, row/column, gap, mono) have real style controls. Search, Google, bookmarks, todo, console and the corner icons have at most one text colour and no size, font, radius, opacity, border or shadow control.

### Cited Findings

Clock
- 12 faces: Card, Analog, Glow, Stacked, Flip, Words, Rings, LCD, Reels, Day arc, Outline, Dot matrix (ids clock-v1..v11 and v14; v12/v13 do not exist) — `index.html:437-497`, `assets/js/clock.js:559-572`. Default is Stacked (`clock-v4`) — `assets/js/settings.js:620`.
- Controls: show/hide, one Scale slider 0.2-3 step 0.05, one Text Color, position — `index.html:503-545`; scale clamp `assets/js/settings.js:658-680`.
- Scale is a single uniform `zoom` applied to the face; no independent width/height — `assets/css/clock.css:40-42`, `assets/js/arrange.js:163-167`.
- One colour drives a face; secondary tones are derived by `color-mix` from it — `assets/css/clock.css:265-276`. The analog face also uses the global accent colour — `assets/css/clock.css:104,156`.
- No clock font control: the Glow face is hard-set to Orbitron — `assets/css/clock.css:236`; there is no font select in the Clock pane — `index.html:425-547`.
- Fixed per face: time format, whether seconds show, date format (see section 6).

Bookmarks
- Settings pane holds exactly one control: Text Color — `index.html:549-567`. Icon show/hide and position are on the Buttons tab — `index.html:1039-1058`.
- Presentation is a single full-screen grid with breadcrumbs, opened from one icon (Ctrl+B); the earlier bar and compact modes were removed — `assets/js/bookmark.js:1-14`, `index.html:1492-1500`.
- Drag to reorder (saved per folder in `chrome.storage.sync` under `bm_order_<id>`) and drag into folders (`chrome.bookmarks.move`) — `assets/js/bookmark.js:16-18,99-102,236`.
- Fixed: tile width 96px, icon 40px, label 12px, grid max-width `min(880px, 100vw - 80px)`, backdrop blur 18px — `assets/css/bookmark.css:102-103,125,200,221,237`.

Shortcuts
- Items: add by URL, remove, drag-reorder in settings — `index.html:583-596`, `assets/js/shortcuts.js:94-119,138-183`.
- A shortcut is only a URL string: no custom title, label or icon field — `assets/js/shortcuts.js:37-50,94-107`. Tiles show an icon only, no text label — `assets/js/shortcuts.js:44-49`.
- Icons come from Google's favicon service at `sz=64`, with a generated letter tile as fallback — `assets/js/utils.js:57-86,109-141`.
- 11 container styles: glass, rounded, circle, square, diamond, hexagon, leaf, blob, notch, outline, none — `assets/js/settings.js:936-940`, `index.html:605-703`.
- Other settings: show/hide, Vertical Layout toggle, Black & White Icons toggle, Spacing 0-60px, position — `index.html:713-755`.
- Fixed: tile icon size 40x40 — `assets/css/shortcuts.css:22-23`; horizontal layout wraps at max-width 696px — `assets/css/shortcuts.css:11-12`. No tile-size slider, no colour picker in the Shortcuts pane (`index.html:569-756`).
- No count limit in code — `assets/js/shortcuts.js:94-107`. Defaults: youtube, facebook, chatgpt — `assets/js/shortcuts.js:5-9`.
- The on-page "edit" tile is always appended to the shortcut row — `assets/js/shortcuts.js:25-32`.

Search bar
- Controls: show/hide, Width 240-1200px (resting width only), position — `index.html:758-790`, `assets/js/settings.js:1244-1246`.
- Focused state is fixed: the bar always animates to screen centre at 684px with a blurred backdrop; not configurable or disable-able — `assets/js/settings.js:1239-1244,1327-1390`, `assets/css/search.css:27-43`.
- Fixed: height 40px, radius 12px, white text and placeholder, 14px, font hard-coded to Archivo (does not follow Page Font), placeholder "Search ..." — `assets/css/search.css:13-14,58,64-65,75-79,97`, `index.html:224`.
- Search engine: none selectable in the extension; queries go to Chrome's default provider via `chrome.search.query`, always in the current tab — `assets/js/settings.js:1070-1074`.
- Suggestions always come from Google's suggest endpoint regardless of engine; 5 suggestions + 5 history rows (10 history rows when the box is empty) — `assets/js/settings.js:1021-1033`.

Google apps
- Fixed catalogue of 50 Google services; user can switch each on/off and drag to reorder; cannot add a custom entry — `assets/js/google.js:7-58,76-103,220-263`, `index.html:801-804`.
- Default-on set of 8 — `assets/js/google.js:63`.
- Panel is a full-screen overlay (bare "G" key or icon); tile width 96px, icon 40px, max-width `min(820px, 100vw - 80px)`, blur 18px fixed — `assets/css/google.css:102-103,126,149,168`.
- No colour control: `--google-text-color` exists as a CSS variable but the Google pane has no swatch, so it only follows Palette Text — `assets/css/style.css:61`, `index.html:792-805`.

Quote
- Single free-text quote typed by the user (textarea); default text shipped; widget ships hidden — `index.html:807-827`, `assets/js/quote.js:30-35`.
- Controls: Text Color, Font Family (own picker), Font Size 10-64px, Font Weight 100-900 step 100, Letter Spacing -2 to 16px step 0.5, Max Width 240-1200px step 20, position — `index.html:828-921`, `assets/js/quote.js:92-94,102-104`.
- Fixed: centred text, line-height 1.45, two-layer text shadow, no card/background behind it, decorative quote marks drawn in the accent colour — `assets/css/quote.css:32-60`.
- No italic, alignment, text-shadow, background, or author/attribution field — `index.html:807-922`.

Todo
- Settings pane holds exactly one control: Text Color — `index.html:924-938`. Icon show/hide and position on Buttons tab — `index.html:1017-1037`.
- Features: add task with priority (high/medium/low), mark done, change priority, remove; pending sorted by priority then age; Done section; badge count capped at "9+" — `assets/js/todo.js:9-12,45-53,81-124,198`.
- "Clear completed" exists only as a console command (`todo clear`); the panel has no button for it — `assets/js/todo.js:118-124`, `assets/js/console.js:652-655`, `index.html:1512-1542`.
- Not present: due dates, reminders, subtasks, editing a task's text, manual ordering, multiple lists, notes — task shape is `{id,text,priority,done,createdAt}` — `assets/js/todo.js:86-92`.
- The panel is pinned top-left (24px, 24px), 380px wide; it is not a positionable widget — `assets/css/todo.css:52-61`, `assets/js/todo.js:247-249`. Only the icon moves.
- Stored in `chrome.storage.sync` under one key `todos` — `assets/js/todo.js:31-41`.

Console
- Opened by Ctrl+K or the terminal icon. Fixed command set: help, clear, localhost, gh, gmail, history, bookmarks, calc, now, show, hide, adjust, quote, todo, setup, clock, shortcut, bg, crypto, hello, author-type commands — `assets/js/console.js:382-885` (summaries at 384-860).
- Styling: accent colour drives prompt/links; background `rgba(0,0,0,0.72)` and a monospace stack are fixed — `assets/css/console.css:44,75,105,157`.
- Only settings for it: show/hide and position of its icon — `index.html:954-973`.

Corner buttons (terminal, settings, Google, todo, bookmark)
- Each: show/hide + position only — `index.html:949-1059`. Keyboard shortcuts keep working when hidden — `index.html:940-948`.
- Fixed: icon glyphs, 18px icon, 8px padding, 8px radius — `assets/css/settings.css:269-289`. No size, icon or per-button colour choice.

### Inferences
- The README's table says Shortcuts and Google have a "colour" control (`README.md:30,32`); the settings markup has no swatch in either pane, so that claim is stale. Per-widget colour pickers exist only for clock, bookmark, quote and todo (`index.html:529-539,555-565,829-839,926-936`).
- No custom-command or alias facility for the console was seen; I read the command table's summaries and several command bodies, not every line of the 1,300-line file.
- Shortcut and todo counts are bounded in practice by `chrome.storage.sync` per-item quota (the code itself cites 8KB per item at `assets/js/sync.js:40`), since each is stored as one array under one key; the code does not handle that overflow for shortcuts/todos.

### Gaps
- Did not read `bookmark.js` lines 135-527 line by line; whether bookmarks can be created/renamed/deleted from the grid was checked only by grep (only `getTree` and `move` calls appear).

---

## 2. Background

### Takeaway
The background is video only: 18 remote presets, uploaded MP4 files, or an https link to a video file. There is no static image, solid colour, gradient, slideshow, shuffle or time-of-day option. Effects are three global controls: blur, black dim ("Shadow") and blend mode.

### Cited Findings
- The page background is a single `<video id="bg-video" autoplay loop muted>` — `index.html:36`; body fallback colour is a fixed `#111` — `assets/css/style.css:71`.
- Three sources, each its own sub-tab: Presets, Uploaded videos, Added links — `index.html:318-376`.
- Presets: 18 named videos, all hot-linked 1920x1080 MP4s on motionbgs.com (not shipped in the package); default "Tokyo Midnight Rain"; presets cannot be deleted by the user — `assets/js/background-video.js:5-33,274-276,454`.
- Upload: file input accepts `.mp4` only — `index.html:348`. No size or count limit and no type validation in code; the file is stored whole in IndexedDB — `assets/js/background-video.js:148-167,569-578`.
- URL: must be `https:`; probed for playable video metadata with a 15 s timeout; YouTube/Vimeo pages do not work — `assets/js/background-video.js:173-220,238-245`, `index.html:367-370`.
- Effects ("Other settings"): Blur 0-50px (backdrop-filter on an overlay), Shadow 0-100 (black overlay alpha), Blend Mode with 16 CSS modes — `index.html:378-422`, `assets/js/background.js:7-23`.
- Fixed: `object-fit: cover`, full viewport — `assets/css/style.css:79-87`; always muted and looping — `index.html:36`. Playback pauses when the tab is hidden — `assets/js/background-video.js:627-660`.
- Not present in the Background pane: image upload, image URL, colour/gradient picker, slideshow/rotation interval, random pick, schedule, video fit/position, playback speed, sound — `index.html:313-423`.
- Console equivalents: `bg list | set <name or id> | upload` — `assets/js/console.js:769-804`.

### Inferences
- `README.md:28` and `README.md:49` describe "Image or video" backgrounds; no image path exists in `background.js` (47 lines, effects only) or `background-video.js`. The README is out of date on this.
- Blend mode is applied to the video against the fixed `#111` body, so most modes can only darken/tint relative to near-black; there is no user-chosen colour underneath to blend with.
- A link-added video is limited to whatever Chrome can decode, not to MP4, since the URL path checks only protocol and playability.

### Gaps
- None for this question.

---

## 3. Layout and "Arrange on page"

### Takeaway
Arrange mode is free drag-and-drop with snapping to the page centre lines and to other widgets' edges/centres, plus marquee multi-select. There is no grid, no rotation, no z-order control, no duplication, no persistent grouping, and only three widgets can be resized (clock scale, search width, quote width). Layout does not adapt to screen size beyond percentage offsets.

### Cited Findings
- Entry points: General > "Arrange on page" button, or console `adjust`; exit with Done or Escape — `index.html:1165-1170`, `assets/js/arrange.js:323-336`, `assets/js/console.js:542-554`.
- Free positioning clamped to the window; snaps to centre lines within 14px and to other widgets' left/centre/right and top/centre/bottom within 8px, with guide lines — `assets/js/arrange.js:9,16,84-105,513-541`.
- Multi-select: drag a box over empty space (touching counts), Shift adds, Shift+click toggles one; selection moves together; selection is transient and cleared on exit — `assets/js/arrange.js:41-49,359-368,383-427,452-460`.
- On drop each widget is anchored to its nearest edge or to centre, and stored through the same position control as the settings panel — `assets/js/arrange.js:567-595`, `assets/js/settings.js:606-613`.
- Settings-panel positioning: per axis three align buttons (start / centre / end) plus a pixel offset input from one edge — `assets/js/settings.js:279-312`.
- Positions are stored as percentages of the viewport; widgets themselves are fixed size, so "a layout still only fits the screen it was arranged on" — `assets/js/settings.js:314-330`, `README.md:76-80`.
- Resize in arrange mode: clock (four grips, all drive the one uniform scale), search bar (one grip, width), quote (two side grips, max width). "neither is something every widget has" — `assets/js/arrange.js:154-173,227-267,269-321`.
- Shipped default positions are fixed pixel offsets (e.g. clock `bottom: 213px`, quote `top: 369px`); the stylesheet notes a shorter window makes widgets overlap — `assets/css/clock.css:1-12`, `assets/css/quote.css:5-8`.
- The page never scrolls: `html, body { overflow: hidden }`, everything in one 100vh box — `assets/css/style.css:30-41`.
- No responsive breakpoints: the only `@media` rules in `assets/css` are `prefers-reduced-motion` (grep over all stylesheets).
- Stacking order is hard-coded in CSS (`z-index` values per stylesheet, e.g. search 950, overlays 500, arrange bar 1000) — `assets/css/search.css:23`, `assets/css/arrange.css:8`, `assets/css/todo.css:56`.

### Inferences
- Not present in `arrange.js` (read in full): rotation, z-order/bring-to-front, duplicate, lock, persistent groups, a snap grid, equal-spacing/distribute, keyboard arrow nudging, undo/redo, or a "reset layout" action.
- Only one instance of each widget can exist: widgets are static elements in `index.html` addressed by id.
- The todo panel, Google overlay, bookmark overlay, settings sidebar and console are not arrange targets, so their placement and size are fixed.

### Gaps
- None.

---

## 4. Typography

### Takeaway
There are two font pickers only: a page-wide font and a quote font. Each offers 22 built-in choices (4 bundled, 18 OS fonts that are Windows-centric) plus up to 8 user-uploaded font files. Weight, size and letter-spacing controls exist for the quote alone.

### Cited Findings
- Built-in list: Bundled (Archivo, Orbitron, Blood Victim Zombie, Monster Chiller); Sans (Arial, Segoe UI, Calibri, Verdana, Tahoma, Trebuchet MS, System UI); Serif (Georgia, Times New Roman, Cambria, Constantia, Palatino); Mono (Courier New, Consolas); Display (Impact, Gabriola, Segoe Script, Comic Sans MS) — `assets/js/fonts.js:39-87`.
- Archivo and Orbitron load from Google Fonts via a fixed `<link>`; the two novelty fonts are bundled TTFs — `index.html:23-28`, `assets/css/font.css:1-13`.
- Upload: `.ttf, .otf, .woff, .woff2`; max 5 MB per file; max 8 fonts; stored in IndexedDB and registered via `FontFace` from bytes — `assets/js/fonts.js:24-34,155-160,311-348`, `index.html:1144-1148`.
- Uploaded fonts appear in both pickers under "Yours" — `assets/js/fonts.js:183-190`.
- Page Font is the only page-wide typography control (no page font size/weight) — `index.html:1133-1164`.
- Quote: family, size 10-64, weight 100-900, letter spacing -2..16 — `index.html:850-901`.
- Elements that ignore Page Font: search input/ghost/placeholder (Archivo hard-coded), Glow clock (Orbitron), console (monospace stack) — `assets/css/search.css:64,79,97`, `assets/css/clock.css:236`, `assets/css/console.css:75`.

### Inferences
- An uploaded file is registered as a single face with no weight/style descriptors (`new FontFace(font.family, bytes)` at `fonts.js:156`), so a multi-file family (regular + bold as separate files) becomes separate picker entries rather than one family with weights.
- No UI exists to add a Google Font by name; the CSP would permit Google Fonts CSS and files (section 11) but the link tag is fixed.
- No per-widget font for clock, shortcuts, bookmarks, Google, todo.

### Gaps
- None.

---

## 5. Colour and theme

### Takeaway
Theme is a three-value palette (Palette Text, Accent, Glass tint with alpha) plus optional per-widget text colours for clock, bookmarks, quote and todo. There is no light/dark mode, and glass blur, borders, corner radius and shadows are fixed CSS values.

### Cited Findings
- Palette: Palette Text (default `#ffffff`), Accent (`#1abc9c`), Glass Color (`#99988b2e`, 8-digit hex so alpha is user-set) — `index.html:1066-1132`, `assets/js/settings.js:214-232,775-845`.
- Per-widget override swatches with a "Use palette" reset button — `assets/js/settings.js:101-193`; present in Clock, Bookmark, Quote, Todo panes only.
- Custom colour picker popover with an alpha channel; hex inputs accept 3/6/8 digits — `assets/js/colorpicker.js:1-11,138-163`, `assets/js/settings.js:86-93`.
- Glass card is fixed apart from its tint: `backdrop-filter: blur(6px)`, `border: 1px solid rgba(255,255,255,0.15)`, `border-radius: 20px`, fixed box-shadow, `color: white` — `assets/css/style.css:105-117`.
- One glass tint applies to every glass surface; no per-widget glass/background colour — `assets/js/settings.js:792-794`.
- No `prefers-color-scheme` rule anywhere in `assets/css` (grep); icons are fixed white SVGs.
- Todo priority colours and the todo badge red (`#fd4b4b`) are fixed — `assets/css/todo.css:25`.

### Inferences
- Not present: sliders for glass blur strength, border width/colour, corner radius, shadow; gradient colours; saved swatches or an eyedropper (grep of `colorpicker.js` for swatch/eyedropper/recent found nothing); auto-colour from the wallpaper.
- Search bar text, placeholder and dropdown colours are hard-coded white/rgba and do not follow Palette Text (`assets/css/search.css:58,76,168`).

### Gaps
- None.

---

## 6. Clock detail

### Takeaway
Twelve faces, but nothing about time itself is configurable: every face is hard-wired to 12-hour time, a fixed date format, English names, local time, and a single clock.

### Cited Findings
- All faces render `parts.hour12` with AM/PM; `hours24` is computed but never used by any face — `assets/js/clock.js:38-49,61-63,82-85,90-93,178-185,308,371-379,421-427,441,482-485,545`.
- Seconds are fixed per face (shown on Glow, Flip, LCD, Reels, Outline, analog hand, Rings arc, Stacked progress bar; absent on Card, Words, Day arc, Dot matrix) — same lines as above.
- Date formats are fixed strings per face using hard-coded English day/month arrays — `assets/js/clock.js:1-6,51-53,63,83,485`.
- Word clock is an English letter grid, 5-minute resolution — `assets/js/clock.js:190-253`.
- Day arc uses fixed sunrise 06:00 / sunset 18:00, not location-based — `assets/js/clock.js:432-433`.
- Time source is `new Date()` local time; no time zone parameter — `assets/js/clock.js:584-590`.
- One clock wrapper; only the selected face is displayed — `assets/js/settings.js:626-641`.

### Inferences
- Not present: 24-hour toggle, show/hide seconds, show/hide date, date format choice, locale, time zone, second/world clock, per-face options (e.g. analog numerals, hand colours), separate colours for time vs date.
- `README.md:27,46` says "Eleven faces"; the markup and `CLOCK_FACES` have twelve.

### Gaps
- None.

---

## 7. Content limits

### Takeaway
Content is constrained to what ships: URL-only shortcuts with service-supplied favicons, a fixed 50-entry Google list, Chrome's default search engine, one self-typed quote, and a basic three-priority todo list.

### Cited Findings
- Shortcuts: no numeric cap; URL only; favicon from `https://www.google.com/s2/favicons?...&sz=64` or a generated letter icon; no user-supplied icon or name — `assets/js/shortcuts.js:94-107`, `assets/js/utils.js:75-86`.
- Search engines: not selectable or definable inside the extension — `assets/js/settings.js:1070-1074`.
- Google: 50 fixed entries, no custom entries — `assets/js/google.js:7-58`.
- Quote: one user-written string; no quote feed, rotation, categories or author field — `assets/js/quote.js:1-65`.
- Todo: see section 1.
- Saved presets ("setups"): max 24, names max 40 chars — `assets/js/setups.js:21,26`.
- Uploaded fonts: max 8, 5 MB each — `assets/js/fonts.js:26,30`.

### Inferences
- A user who wants a non-Google link in the Google panel, or a labelled shortcut, has no route today.

### Gaps
- None.

---

## 8. New widget types and theming by code

### Takeaway
The widget set is closed. Users cannot add weather, notes, calendar, embeds, RSS, countdowns, images, stickers or text labels, and there is no custom CSS/JS or theme-file facility.

### Cited Findings
- The only widgets on the page are the static elements in `index.html`: clock, shortcuts, search, quote, bookmark icon, Google icon, todo icon, console icon, settings icon — `index.html:38-287,1424-1476`.
- Settings tabs are a fixed list of 12 — `index.html:295-308`.
- The only live external data anywhere is a crypto price lookup inside the console (CoinGecko) — `assets/js/console.js:142,806-810`; it is a typed command, not a widget.
- The quote widget is the nearest thing to a free text label, and there is exactly one — `index.html:236-242`.
- Adding a positionable widget is a developer task (one line of markup) — `README.md:60-74`.

### Inferences
- No "add widget" UI, widget gallery, custom HTML/iframe widget, image/sticker widget, or custom CSS textarea exists in `index.html`'s settings markup (read in full).
- No weather, calendar, notes, RSS, countdown, pomodoro, or stock code exists in `assets/js` (file list: arrange, background-video, background, backup, bookmark, clock, colorpicker, console, fonts, google, quote, settings, setups, shortcuts, sync, todo, utils).

### Gaps
- None.

---

## 9. Presets, backup and sharing a look

### Takeaway
An export/preset is a JSON snapshot of all localStorage settings, all `chrome.storage.sync` content and any link-added videos. It omits uploaded videos, uploaded fonts and the saved-presets list, and it cannot separate "look" from personal content (shortcuts, todos, bookmark order).

### Cited Findings
- Backup contents: `{format, version, exportedAt, settings (all localStorage keys except the sync stamp and pending-preset marker), synced (everything in chrome.storage.sync), videos (type "url" only), selectedVideoId}` — `assets/js/backup.js:46-87`.
- Excluded: uploaded videos (file in IndexedDB), uploaded fonts (only the chosen family name travels), and saved setups — `assets/js/backup.js:5-8,65-70`, `index.html:1152-1158,1258-1263,1293-1298`.
- Restore is destructive and total: `localStorage.clear()`, then stale sync keys are removed and the backup's sync data written — so applying someone's preset replaces the user's shortcuts, todos and bookmark ordering with the preset's — `assets/js/backup.js:100-122`.
- Saved presets ("My Presets") live in IndexedDB on the machine: save, use, update, rename, delete; limit 24 — `assets/js/setups.js:1-26,119-202`.
- Market: paste a preset code, fetched by POST from `https://bentonewtab.com/api/v1/market/load` (local dev server when unpacked); loaded presets are stored in My Presets — `assets/js/backup.js:246-343`, `assets/js/setups.js:143-177`.
- Applying any preset/setup goes through a one-load preview with Confirm/Revert — `assets/js/backup.js:219-244,385-445`.
- Cross-device sync covers content only (Google picks, shortcuts, todos, bookmark order); all appearance settings are per-machine — `assets/js/sync.js:1-22`, `README.md:136-143`.
- Positions carry as percentages but widget sizes are fixed pixels, so a shared layout "will want a nudge" on another screen — `assets/js/settings.js:319-322`.

### Inferences
- A shared preset that uses an uploaded video or custom font will fall back on the recipient's machine (default preset video, fallback font). A full look can only be shared intact if the background is a preset or https link and fonts are built-in.
- Bundled preset folders exist at `assets/presets/preset_1..6` (each `settings.json` + `thumbnail.webp`), but a grep of `assets/js`, `index.html` and `tools/*.js` found no code that references them; the Preset tab has no built-in gallery (`index.html:1173-1306`). The bundled `preset_1/settings.json` includes personal-content keys (`shortcuts`, `bm_order_*`, `console-github-user`), illustrating the look/content mix.
- No per-section import (e.g. "import colours only") and no partial export.

### Gaps
- The market server's behaviour (what presets exist, pricing) is outside the extension code.

---

## 10. Animation and motion

### Takeaway
There is no user-facing motion setting. Animations are fixed in CSS/JS; the OS-level `prefers-reduced-motion` preference is honoured in most stylesheets.

### Cited Findings
- `@media (prefers-reduced-motion: reduce)` blocks exist in arrange, bookmark, clock, colorpicker, console, google, settings, shortcuts and todo stylesheets — e.g. `assets/css/clock.css:949-962`, `assets/css/arrange.css:312-319`, `assets/css/todo.css:356`.
- Search focus animation is fixed at 350ms — `assets/js/settings.js:1295`, `assets/css/search.css:19`.
- Console output typing effect is fixed (12ms tick, 700ms budget) — `assets/js/console.js:932-933`.
- Background video pauses automatically on hidden tabs; no user pause control — `assets/js/background-video.js:634-660`.

### Inferences
- Not present: animation on/off toggle, speed, entrance animations, hover-effect choices, parallax. `search.css` and `quote.css` have no reduced-motion block (grep), so the search focus slide is not reduced.

### Gaps
- None.

---

## 11. Hard technical restrictions (CSP, permissions)

### Takeaway
The page CSP and manifest permit remote https images and https video, but block remote scripts, iframes/embeds, and fetches to any API except four allow-listed hosts. These would have to change before weather, feeds, embeds or photo APIs could work.

### Cited Findings
- Page CSP (`index.html:29-32`): `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; media-src 'self' blob: https:; connect-src 'self' https://api.coingecko.com https://suggestqueries.google.com https://bentonewtab.com http://127.0.0.1:8080`.
- Manifest CSP: `script-src 'self'; object-src 'self'` — `manifest.json:18-20`.
- Permissions: `bookmarks`, `storage`, `history`, `search`; host permission only `https://suggestqueries.google.com/*` — `manifest.json:6-14`.
- Manifest version field in the working tree is 1.3.0 — `manifest.json:4`.
- A previous YouTube/music player was removed because remote code (`youtube.com/iframe_api`) is not allowed under MV3 and it needed broad host permissions — `README.md:148-160`.
- Fixed keyboard shortcuts: Ctrl+S settings, Ctrl+K console, Ctrl+B bookmarks, Ctrl+/ search focus, G Google, T todo — `assets/js/settings.js:46-58,904-912`, `index.html:275,284,1432,1448,1472`.

### Inferences
- Remote images over https are already allowed (`img-src https:`), so an image-URL background or image widget needs no CSP change; `blob:` is not in `img-src`, so an uploaded image shown through a blob URL in an `<img>` would be blocked as written (uploaded-video thumbnails already use that pattern at `background-video.js:476-478`; I did not test at runtime whether they render).
- No `frame-src`, so it falls back to `default-src 'self'`: remote iframes/embeds are blocked.
- `connect-src` blocks fetches to weather, quote, RSS, unsplash or any other API host until added.
- Remote fonts are limited to fonts.gstatic.com; arbitrary font URLs are blocked, which is why uploads are passed as bytes (`assets/js/fonts.js:9-14`).
- `script-src 'self'` rules out user scripts. `style-src 'unsafe-inline'` means a user-CSS feature would not be blocked by CSP, but none exists.
- Missing permissions that typical competitor features need: `topSites`, `geolocation`, `tabs`/`sessions`, `unlimitedStorage` (large uploaded videos count against default IndexedDB quota), and host permissions for any data API.
- Keyboard shortcuts are not rebindable (no control in settings markup).

### Gaps
- Runtime behaviour was not tested; all CSP consequences are read from the policy text.
