# Competitor customization features: new-tab / start-page extensions (state as of Dec 2026)

Reading notes for the report writer:

- Research date: 2026-12-06. Versions and "last updated" dates are from the store listings or GitHub on that date.
- Evidence quality varies. Bonjourr (settings reference), Tabliss (changelog), Renewed Tab (site + store listing), Momentum (Plus page + store listing) and Mue (release notes) are from primary pages fetched directly. Claims marked **[snippet]** come from a search-result summary of the cited page, not from a direct read of it, and are less reliable. start.me's own pricing and help pages returned HTTP 403 to direct fetches, so all start.me detail is [snippet].
- "Not mentioned" means the source I read did not state it. It does not prove the feature is absent.
- Staleness flags: Tabliss's last changelog entry is 2.6.0 (2022-04-25), so everything about Tabliss is pre-2024 and possibly outdated. nightTab's Chrome listing was last updated 2024-06-17 (v7.5.0). Mue blur/brightness/custom CSS/JS detail comes from a 6.x-era changelog (pre-2024); the 7.x notes (2026) do not restate it.
- Not covered: "Tab Nine" (I ran no search that identified it), and iTab is ambiguous (several unrelated extensions share the name). See Gaps.

Product status snapshot:

| Extension | Version / last updated | Pricing model | Source |
|---|---|---|---|
| Momentum | 2.28.2, 2026-12-05 | Free tier + Plus at $39.95/yr | [CWS](https://chromewebstore.google.com/detail/momentum/laookkfknpbbblfpciffpaejjkokdgca), [Plus page](https://momentumdash.com/plus) |
| Tabliss | 2.6.0, 2022-04-25 (stale) | Free, open source, no ads | [Changelog](https://raw.githubusercontent.com/joelshepherd/tabliss/master/CHANGELOG.md), [tabliss.io](https://tabliss.io/) |
| Bonjourr | Settings reference documents v22.0.0 | Free, open source | [Settings reference](https://bonjourr.fr/docs/reference/settings-reference/) |
| nightTab | 7.5.0, 2024-06-17 | Free, open source | [CWS](https://chromewebstore.google.com/detail/nighttab/hdpcadigjkbcpnlcpbcohpafiaefanki) |
| Infinity New Tab | 11.0.43, 2026-08-26, 400,000 users | Free; a separate "Pro" listing exists | [CWS](https://chromewebstore.google.com/detail/infinity-new-tab/dbfmnekepjoapopniengjbcpnbljalfg) |
| WeTab | Not established | Listed as free; paid tier not established | [App Store](https://apps.apple.com/cn/app/id6444470807) [snippet] |
| start.me | Web service | Free (3 pages, ads) / PRO / Teams | [Pricing](https://about.start.me/pricing) [snippet] |
| Homey | 4.27.10, 2026-12-04, 90,000 users | Free with "Sponsored" ads; Premium removes ads | [CWS](https://chromewebstore.google.com/detail/homey-productivity-new-ta/lllnjdmfnfjifcfpppjmcnanpokikcpl) |
| Mue | 7.6.0, released 2026-01-27 (CWS updated 2026-01-30) | Free, open source | [Releases](https://github.com/mue/mue/releases), [CWS](https://chromewebstore.google.com/detail/mue/bngmbednanpcfochchhgbkookpiaiaid) |
| Renewed Tab | 1.27.0, 2026-12-06 | "Completely free", donations | [CWS](https://chromewebstore.google.com/detail/renewed-tab/laljofodhebajcajogbolahbjdcnfgkf), [site](https://renewedtab.com/) |

## Backgrounds: upload, galleries, video, colour, gradient, rotation, blur, brightness, time-of-day

### Takeaway
Bonjourr has the deepest documented background system (images, videos, local files, URL lists, solid colour, five rotation frequencies, blur, brightness, fade-in, texture overlay, and time-of-day "Daylight" collections). Most others offer a gallery plus own-image upload; video backgrounds are documented only for Bonjourr, nightTab, Homey ("live wallpapers") and WeTab, and gradients only for Tabliss.

### Cited Findings
**Bonjourr**
- Background `type` is one of images, videos, files, urls, color. `frequency` is one of tabs, hour, daylight, day, pause. Numeric `fadein`, `blur` and `bright` settings exist. A `texture` setting has type (grain), opacity (default 0.26) and size (default 200). Backgrounds can be locked via paused URL/image/video. — [Settings reference](https://bonjourr.fr/docs/reference/settings-reference/)
- Image sources: "Bonjourr Daylight" curated Unsplash collections for four periods (morning about 2 hours around sunrise, day, evening about 2 hours around sunset, night); any Unsplash collection by numeric ID (several, comma-separated); Unsplash keyword search; remote image URLs (which sync across browsers). — [Backgrounds docs](https://bonjourr.fr/docs/customisation/backgrounds/)
- Video sources: Bonjourr Daylight videos (change with time of day) and Pixabay keyword search. — [Backgrounds docs](https://bonjourr.fr/docs/customisation/backgrounds/)
- Local image and video files are supported with per-file position, size (zoom) and playback speed; "Local files are not synced between devices or included in the export file." — [Backgrounds docs](https://bonjourr.fr/docs/customisation/backgrounds/)
- Texture overlays sit on top of any background with adjustable colour, opacity and density; a fade-in duration slider controls the transition on new tab; right-click skips to the next background. — [Backgrounds docs](https://bonjourr.fr/docs/customisation/backgrounds/)

**Tabliss (pre-2024, possibly outdated)**
- Sources: Unsplash photos, GIPHY animated GIFs, solid colours, colour gradients, own pictures. — [tabliss.io](https://tabliss.io/)
- Multiple uploaded images that rotate (1.8.0); Unsplash custom collection (1.3.0) and topic (2.2.0) search; time-based rotation (1.6.0) and weekly rotation (2.5.0); darken and blur sliders (1.17.0); previous/next (2.4.0) and play/pause (2.6.0) buttons; GIPHY multi-tag search (2.0.0). — [Changelog](https://raw.githubusercontent.com/joelshepherd/tabliss/master/CHANGELOG.md)

**nightTab (listing last updated June 2024)**
- Background can be an image or a video; wiki pages cover "Setting a background video or image" and "Local background image". — [CWS](https://chromewebstore.google.com/detail/nighttab/hdpcadigjkbcpnlcpbcohpafiaefanki), [Wiki](https://github.com/zombieFox/nightTab/wiki)

**Mue**
- Hand-picked photo library, own images, and community background packs from the Marketplace. — [muetab.com](https://muetab.com/)
- 7.5.0/7.6.0 (Jan 2026): IndexedDB storage for larger custom backgrounds, background filters applied as overlays, background update-frequency setting, API photo packs with enable/disable toggles and per-pack settings. — [Releases](https://github.com/mue/mue/releases)
- Brightness setting, background blur and background filters were added in the 6.x series (pre-2024, possibly outdated). — [Softpedia changelog](https://www.softpedia.com/progChangelog/Mue-for-Firefox-Changelog-264699.html) [snippet]

**Renewed Tab**
- A curated random background that changes every 15 minutes, or a solid colour, an Unsplash collection, an RSS/Atom feed, or a custom image; images can be liked or skipped; hovering the credits hides widgets. — [renewedtab.com](https://renewedtab.com/)

**Momentum**
- Free: daily-refreshed background, mantra and quote. — [CWS](https://chromewebstore.google.com/detail/momentum/laookkfknpbbblfpciffpaejjkokdgca)
- Plus (paid): add your own photos, quotes and mantras, and skip or change the daily one. — [Plus page](https://momentumdash.com/plus)

**Infinity New Tab**
- 365 HD wallpapers selected from a pool of 35,000 with a new one each day, plus own pictures. — [CWS](https://chromewebstore.google.com/detail/infinity-new-tab/dbfmnekepjoapopniengjbcpnbljalfg)
- The Edge listing describes a wallpaper library including Bing and Unsplash, or local upload. — [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/infinity-new-tab/aadnmeanpbokjjahcnikajejglihibpd) [snippet]

**Homey**
- Live wallpapers in themes (Summer, Travel, Abstract, Animals, Space), a new thematic wallpaper each day, and seasonal/holiday collections. — [CWS](https://chromewebstore.google.com/detail/homey-productivity-new-ta/lllnjdmfnfjifcfpppjmcnanpokikcpl)

**WeTab**
- Wallpaper library by category (nature, ocean, architecture, animals). — [App Store](https://apps.apple.com/cn/app/id6444470807) [snippet]
- Users can upload a local image or video as a dynamic wallpaper and connect to Unsplash. — [smzdm article](https://post.smzdm.com/p/apwkpg22/) [snippet; third-party blog]

**start.me**
- Page settings "Background" tab: upload your own image, choose a solid colour, adjust widget transparency, or reset to default. — [Support article](https://support.start.me/en/articles/9182828-page-settings-background-columns-preferences) [snippet]

### Inferences
- Time-of-day background switching appears to be distinctive to Bonjourr among these products; no source showed weather-based background changes for any of them.
- A grain/texture overlay and a configurable fade-in are documented only for Bonjourr.
- Gradient backgrounds are documented only for Tabliss.

### Gaps
- No source confirmed gradients, blur or dim controls for nightTab, Infinity, Homey, WeTab or start.me.
- Whether Mue 7.x still has blur and brightness sliders is unconfirmed; only the 6.x changelog and a 7.5.0 note on "background filters" mention effects.
- Renewed Tab's background brightness/blur settings were not documented on the pages read (its help index only has a FAQ titled about enabling blur on Firefox).

## Layout: drag-and-drop, grids, resizing, pages/workspaces, folders/groups, alignment

### Takeaway
Renewed Tab is the only one with a documented add/move/resize widget grid; Tabliss 2.0 lets widgets be moved around the screen; Bonjourr uses a one/two/three-column grid with per-item alignment. start.me is column-based (1 to 7 resizable columns) with multiple pages; WeTab and Homey use iOS-style icon/folder/tab layouts.

### Cited Findings
- Renewed Tab: "Add, move, resize, and configure widgets on a grid", each widget configured independently. — [CWS](https://chromewebstore.google.com/detail/renewed-tab/laljofodhebajcajogbolahbjdcnfgkf)
- Renewed Tab's help index includes a FAQ on placing widgets outside the grid at the bottom of the screen. — [Help](https://renewedtab.com/help/)
- Bonjourr: page layout `selection` is single, double or triple column, each with its own grid; items have box alignment (baseline, center, end) and text alignment (left, center, right). Page gap is 0 to 8 and page width 600 to 2200 px. — [Settings reference](https://bonjourr.fr/docs/reference/settings-reference/)
- Bonjourr quick links: `linksrow` 1 to 16 links per row; link groups (with pinned and synced groups); each link has a parent that is a group or folder. — [Settings reference](https://bonjourr.fr/docs/reference/settings-reference/)
- Tabliss (pre-2024): reordering widgets with arrows (1.9.0), "moving widgets freely around the screen" (2.0.0), Quick Links columns (1.16.0). — [Changelog](https://raw.githubusercontent.com/joelshepherd/tabliss/master/CHANGELOG.md)
- nightTab: layout is customisable and any number of bookmark tiles can be organised into groups. — [CWS](https://chromewebstore.google.com/detail/nighttab/hdpcadigjkbcpnlcpbcohpafiaefanki)
- Mue: README describes a "Customisable Layout"; release notes mention drag-and-drop reordering of Quick Links (7.5.0) and a collapsible sidebar with search (7.6.0). — [GitHub](https://github.com/mue/mue), [Releases](https://github.com/mue/mue/releases)
- start.me: 1 to 7 columns per page, each column's width settable, and column borders draggable on the page. — [Support article](https://support.start.me/en/articles/9182828-page-settings-background-columns-preferences) [snippet]
- start.me: Free plan allows a maximum of 3 start pages; PRO allows unlimited pages. — [Pricing](https://about.start.me/pricing) [snippet]
- Homey: bookmarks organised into folders and tabs; a sidebar shows history and downloads. — [CWS](https://chromewebstore.google.com/detail/homey-productivity-new-ta/lllnjdmfnfjifcfpppjmcnanpokikcpl)
- WeTab: widgets and icons can be freely dragged and combined; show/hide settings for left and right sidebars and a bottom bar; iOS-style card layout. — [App Store](https://apps.apple.com/cn/app/id6444470807) [snippet]
- Infinity New Tab (Pro listing): wallpaper, layout and icon style are customisable. — [CWS Pro](https://chromewebstore.google.com/detail/infinity-new-tab-pro/nnnkddnnlpamobajfibfdgfnbcnkgngh) [snippet]
- Momentum (Plus): Tab Stash and Tab Groups; free tier offers show/hide toggles for features. — [Plus page](https://momentumdash.com/plus), [CWS](https://chromewebstore.google.com/detail/momentum/laookkfknpbbblfpciffpaejjkokdgca)

### Inferences
- True free-form placement with resizing is rare: only Renewed Tab documents resize, and it is grid-snapped. Momentum, Mue and Bonjourr are fixed-position or column layouts.
- Multiple pages/workspaces appear in start.me (pages) and Homey/WeTab (tabs/sidebar categories), not in the minimalist open-source group.

### Gaps
- No source described responsive/breakpoint behaviour for any product.
- Renewed Tab's grid column count and spacing settings were not documented on the pages read.
- nightTab's specific layout controls (alignment, size, padding, gutter) were not confirmed; the README and wiki index only say "customise the layout".

## Widgets available, and multiple instances

### Takeaway
Renewed Tab has the broadest documented widget set (25 widgets, including HTML and iframe embeds, feeds, currencies) and explicitly allows multiple instances; Tabliss also allows duplicates. Momentum gates most extra widgets (world clocks, countdowns, pomodoro, soundscapes, metrics) behind Plus.

### Cited Findings
- Renewed Tab: 25 widgets; the same widget type can be added multiple times with different settings. — [renewedtab.com](https://renewedtab.com/)
- Renewed Tab widget list: RSS/Atom feeds, Weather, To do, Quick Links (optional icons and subheadings), Top Sites, Daily Goals, Bookmarks, Greeting, Quotes (categories), Clock (12/24h), Notes, Age, Search, Currencies (forex and crypto), Web Comics, Year Progress, Upcoming Space Flights, plus buttons, images, HTML and IFrames; the site also lists a Pomodoro Timer and Web Page widget. — [CWS](https://chromewebstore.google.com/detail/renewed-tab/laljofodhebajcajogbolahbjdcnfgkf), [renewedtab.com](https://renewedtab.com/)
- Renewed Tab: users can build their own widget with HTML, CSS and JavaScript, run in an isolated sandbox; feeds accept RSS, Atom or JSON and OPML import. — [Help](https://renewedtab.com/help/)
- Tabliss (pre-2024): time (digital, analogue mode, timezone labels), Literature Clock, greeting, message, search box, weather, Quick Links, Todos, daily quotes (incl. Bible verses), Notes, NBA scores, IP Info, GitHub Calendar, work hours; "adding the same widget more than once" (2.0.0). — [Changelog](https://raw.githubusercontent.com/joelshepherd/tabliss/master/CHANGELOG.md), [tabliss.io](https://tabliss.io/)
- Bonjourr: clock (digital or analogue, seconds, AM/PM position, timezone auto or -12 to +12), date format (auto/us/eu/cn), greeting with name and custom text per morning/afternoon/evening/night, weather (metric/imperial, forecast auto/always/never, actual/feels-like/both), quick links, notes (markdown), search bar, quotes (classic, inspirobot, kaamelott, custom, URL), pomodoro (focus/break/long-break durations, sound, history). — [Settings reference](https://bonjourr.fr/docs/reference/settings-reference/), [Overview](https://bonjourr.fr/docs/overview/)
- Bonjourr analogue clock: face none/numbers/roman/marks (plus swiss and braun), hands modern/swiss/classic/braun/apple, shape round/square/rectangle, border and background as CSS colours. — [Settings reference](https://bonjourr.fr/docs/reference/settings-reference/)
- Bonjourr search: engines default, google, bing, ddg, yahoo, qwant, custom (URL with `%s`), custom placeholder, suggestions, opacity. — [Settings reference](https://bonjourr.fr/docs/reference/settings-reference/)
- Mue: widgets "such as weather, notes, bookmarks and more"; 7.6.0 added custom iframe widgets and custom quotes editing. — [GitHub](https://github.com/mue/mue), [Releases](https://github.com/mue/mue/releases)
- nightTab: header with time, date and a search bar, plus bookmark tiles. — [CWS](https://chromewebstore.google.com/detail/nighttab/hdpcadigjkbcpnlcpbcohpafiaefanki)
- Momentum free: Focus Mode, basic to-do lists, shortcuts, local weather, search (Google, Bing, others). — [CWS](https://chromewebstore.google.com/detail/momentum/laookkfknpbbblfpciffpaejjkokdgca)
- Momentum Plus: world clocks, countdowns, 5-day/detailed weather, pomodoro timer, soundscapes (incl. Spotify and YouTube focus sounds), metrics/habit tracking, Notes with AI, Ask AI, vision board, unlimited to-do lists with colour labels, integrations (Asana, Basecamp, Bitbucket, ClickUp, GitHub, Google Tasks, Microsoft To Do, Todoist, Trello, Google/Outlook calendar). — [Plus page](https://momentumdash.com/plus), [CWS](https://chromewebstore.google.com/detail/momentum/laookkfknpbbblfpciffpaejjkokdgca)
- Infinity New Tab: Gmail notifications, weather, to-do lists, history management, app/extension management, notepad; choose search engine and add custom ones. — [CWS](https://chromewebstore.google.com/detail/infinity-new-tab/dbfmnekepjoapopniengjbcpnbljalfg)
- Homey: weather, notes with reminders, daily quotes, search bar with switchable engines, ChatGPT shortcut, bookmark manager. — [CWS](https://chromewebstore.google.com/detail/homey-productivity-new-ta/lllnjdmfnfjifcfpppjmcnanpokikcpl)
- WeTab: built-in widgets include countdown, anniversaries, weather, trending searches, calculator, notes and to-do. — [App Store](https://apps.apple.com/cn/app/id6444470807) [snippet]
- iTab (one of several listings with that name): widgets for calendar, weather, breaking news, wallpapers. — [CWS](https://chrome.google.com/webstore/detail/itab/ngfiidncplpbdojdgdiblfnjgkjafnij) [snippet]
- start.me: Free plan has "basic widgets only"; PRO has "27 PRO features & widgets"; PRO widgets can show Google Calendar, Outlook or iCal events. — [Pricing](https://about.start.me/pricing), [PRO widgets](https://support.start.me/en/articles/9182833-overview-of-all-pro-widgets) [snippets]

### Inferences
- Arbitrary embeds (HTML/iframe/custom widget) are offered by Renewed Tab, Mue 7.6 (iframe) and Tabliss (custom JS widget), i.e. the open-source products; none of the commercial products' sources mention it.
- Crypto/forex appears only in Renewed Tab's list; no source showed a stocks widget.

### Gaps
- Complete widget lists for Mue, WeTab, Infinity and start.me were not obtained.
- Whether Bonjourr, Mue, nightTab, Momentum or WeTab allow multiple instances of one widget is not stated in any source read.
- No source mentioned image/sticker widgets except Renewed Tab's "images".

## Typography: fonts, Google Fonts, upload, size, weight, per-widget

### Takeaway
Font control is mostly a single global family plus size and weight. Bonjourr (Fontsource catalogue or system fonts), Mue 7.6 (Google Fonts) and Tabliss (font widget with weight) offer it free; Momentum charges for custom fonts.

### Cited Findings
- Bonjourr: font `family` from Fontsource, `size` in px, `system` device fonts, `weight` from an automatic weight list; text shadow 0 to 1; separate clock size and greeting size settings. — [Settings reference](https://bonjourr.fr/docs/reference/settings-reference/)
- Mue 7.6.0: Google Fonts selection in font options, Inter replaces Montserrat as default, bold weight option for greeting, quote and clock. — [Releases](https://github.com/mue/mue/releases)
- Tabliss (pre-2024): a Font widget (1.0.0) and a font weight selector (2.0.1). — [Changelog](https://raw.githubusercontent.com/joelshepherd/tabliss/master/CHANGELOG.md)
- nightTab: font is customisable. — [CWS](https://chromewebstore.google.com/detail/nighttab/hdpcadigjkbcpnlcpbcohpafiaefanki)
- nightTab: a reviewer reported the font colour cannot be changed independently of the theme. — [AMO review](https://addons.mozilla.org/ja/firefox/addon/nighttab/reviews/1793167) [snippet; user report]
- Momentum: custom fonts are a Plus (paid) feature. — [Plus page](https://momentumdash.com/plus)

### Inferences
- Per-widget typography is limited everywhere: Bonjourr and Mue expose a few per-element sizes/weights (clock, greeting, quote) rather than a per-widget font family.

### Gaps
- No source showed custom font file upload in any product.
- Font options for Renewed Tab, Infinity, Homey, WeTab and start.me were not documented on the pages read.

## Colour and theme: accent, light/dark, per-widget colour, opacity, blur, radius, shadows, presets

### Takeaway
nightTab is built around theming (accent colour with hex/RGB/HSL, a primary colour expanded into 14 shades, opacity and shadow controls). Bonjourr exposes dark mode with four states and a few per-widget opacity and radius values. Momentum's custom colours are paid.

### Cited Findings
- nightTab: "a neutral new tab page accented with a chosen colour"; theme, font and accent colour are customisable. — [GitHub](https://github.com/zombieFox/nightTab), [CWS](https://chromewebstore.google.com/detail/nighttab/hdpcadigjkbcpnlcpbcohpafiaefanki)
- nightTab: accent colour accepts hex, RGB and HSL; the developer states the primary colour is split into 14 shades. — [AMO review and developer reply](https://addons.mozilla.org/ja/firefox/addon/nighttab/reviews/1796555) [snippet]
- nightTab release notes list theme accent colour controls, bookmark opacity controls, bookmark letter/icon shadow controls, bookmark background image controls and a border radius control. — [Releases](https://www.github.com/zombieFox/nightTab/releases) [snippet]
- Bonjourr: `dark` is enabled, disabled, auto or system; notes and search bar each have an opacity (0 to 1); link icon radius in em; analogue clock border and background colours. — [Settings reference](https://bonjourr.fr/docs/reference/settings-reference/)
- Momentum Plus: custom colours and a "Photo Match theme" whose colour updates daily to match the photo. — [Plus page](https://momentumdash.com/plus)
- Mue 7.6.0: colour picker, modal theming support and a modal border variable. — [Releases](https://github.com/mue/mue/releases)
- Renewed Tab: global settings customise the theme, and each widget has settings for behaviour and theming. — [renewedtab.com](https://renewedtab.com/)
- start.me: widget transparency is adjustable per page. — [Support article](https://support.start.me/en/articles/9182828-page-settings-background-columns-preferences) [snippet]
- WeTab: light and dark modes. — [App Store](https://apps.apple.com/cn/app/id6444470807) [snippet]
- Homey: "customize the tab's background and widgets". — [CWS](https://chromewebstore.google.com/detail/homey-productivity-new-ta/lllnjdmfnfjifcfpppjmcnanpokikcpl)

### Inferences
- Structured per-widget styling (colour, opacity, radius, shadow, blur as separate controls on every widget) is not clearly documented for any competitor; the nearest are nightTab's per-bookmark controls and Renewed Tab's per-widget theming.

### Gaps
- nightTab theme presets and exact radius/shadow/style controls could not be read from a primary page (README raw file 404, ghacks review 403).
- Renewed Tab's specific theme fields (panel opacity, blur, colours) were not documented on the pages read.
- No source described glass/blur panel settings for Infinity, Homey or WeTab.

## Custom CSS / JavaScript, theme import/export, community galleries

### Takeaway
Custom CSS is an open-source differentiator: Bonjourr (CSS field plus published snippets and profiles), Tabliss (CSS and JS widgets) and Mue (custom CSS/JS, pre-2024 source). Mue is the only one with an in-app community Marketplace; nightTab shares example setups as restore files.

### Cited Findings
- Bonjourr: a `css` setting holds custom CSS; docs include "CSS snippets", "Profiles" and "Hidden features" pages; the README lists custom CSS styling and custom fonts. — [Settings reference](https://bonjourr.fr/docs/reference/settings-reference/), [Overview](https://bonjourr.fr/docs/overview/), [GitHub](https://github.com/victrme/Bonjourr)
- Tabliss (pre-2024): Custom CSS widget (1.12.0) and Custom JavaScript widget (1.16.0). — [Changelog](https://raw.githubusercontent.com/joelshepherd/tabliss/master/CHANGELOG.md)
- Mue: Custom JS and CSS options and a custom font option, with hot reload on custom CSS and font settings (6.x changelog, pre-2024, possibly outdated). — [Softpedia changelog](https://www.softpedia.com/progChangelog/Mue-for-Firefox-Changelog-264699.html) [snippet]
- Mue Marketplace: "user-curated content"; the Firefox listing describes free photo packs, quote packs, preset settings and curated collections; 7.5.0 added deep links to marketplace items and 7.6.0 added suggested packs. — [CWS](https://chromewebstore.google.com/detail/mue/bngmbednanpcfochchhgbkookpiaiaid), [AMO](https://addons.mozilla.org/en-CA/firefox/addon/mue/) [snippet], [Releases](https://github.com/mue/mue/releases)
- nightTab: the repository shows example setups that can be imported through the restore process. — [GitHub](https://github.com/zombieFox/nightTab)
- Renewed Tab: custom widgets can be written in HTML, CSS and JavaScript (sandboxed). — [Help](https://renewedtab.com/help/)

### Inferences
- No commercial product (Momentum, Infinity, Homey, WeTab) was shown to offer custom CSS or shareable themes; a share-by-code or theme-gallery feature would be differentiating against all but Mue.

### Gaps
- No source confirmed or denied custom CSS on start.me.
- No source confirmed global custom CSS in Renewed Tab or nightTab.
- No current (2024+) confirmation that Mue 7.x retains custom JS.

## Shortcut / link customization

### Takeaway
Bonjourr and nightTab give the most control over link appearance (five link styles, icon radius, custom icon by URL/data URI; per-bookmark opacity, shadow and background image). Infinity and WeTab compete on large built-in icon libraries with editable name, colour and image.

### Cited Findings
- Bonjourr: link style large, medium, small, inline or text; links per row 1 to 16; icon radius in em; per-link title (max 64), URL and optional icon as URL or data URI; groups and folders; open in new tab toggle. — [Settings reference](https://bonjourr.fr/docs/reference/settings-reference/)
- nightTab: any number of bookmark tiles in groups; a wiki page covers applying bookmark settings to all bookmarks; release notes list bookmark opacity, letter/icon shadow and background image controls. — [CWS](https://chromewebstore.google.com/detail/nighttab/hdpcadigjkbcpnlcpbcohpafiaefanki), [Wiki](https://github.com/zombieFox/nightTab/wiki), [Releases](https://www.github.com/zombieFox/nightTab/releases) [snippet]
- Tabliss (pre-2024): Quick Links with selectable icons (1.12.0), columns (1.16.0), website-icon option (2.6.0), reordering (1.11.0). — [Changelog](https://raw.githubusercontent.com/joelshepherd/tabliss/master/CHANGELOG.md)
- Mue: Quick Links card style with hover effects (7.6.0) and drag-and-drop reordering (7.5.0). — [Releases](https://github.com/mue/mue/releases)
- Renewed Tab: Quick Links with optional icons and subheadings; Top Sites; Bookmarks toolbar widget. — [CWS](https://chromewebstore.google.com/detail/renewed-tab/laljofodhebajcajogbolahbjdcnfgkf)
- Infinity New Tab: more than 200 flat-design site icons in the base listing; another listing says thousands of icons plus custom icons with adjustable size, colour and layout. — [CWS](https://chromewebstore.google.com/detail/infinity-new-tab/dbfmnekepjoapopniengjbcpnbljalfg), [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/infinity-new-tab/aadnmeanpbokjjahcnikajejglihibpd) [snippet]
- WeTab: icon name, colour and image can all be edited. — [bilibili article](https://www.bilibili.com/read/cv44856518) [snippet; third-party]
- Homey: folders, tabs and visually styled bookmark entries. — [CWS](https://chromewebstore.google.com/detail/homey-productivity-new-ta/lllnjdmfnfjifcfpppjmcnanpokikcpl)
- start.me: uploading documents and broken/duplicate link detection are PRO-only bookmark features. — [Support](https://support.start.me/articles/9182818) [snippet]

### Inferences
- Conflicting Infinity icon counts ("200+" vs "thousands") come from different listings/versions; treat the count as unsettled.

### Gaps
- No source mentioned selectable third-party icon packs in any product.
- Label show/hide and icon-size controls were confirmed only for Bonjourr (via link styles) and Infinity (size).

## Animations and transitions

### Takeaway
Animation settings are barely documented anywhere; the only explicit user control found is Bonjourr's background fade-in duration.

### Cited Findings
- Bonjourr: a fade-in slider sets how long the background takes to appear; the minimum disables the transition. — [Backgrounds docs](https://bonjourr.fr/docs/customisation/backgrounds/)
- Mue 7.6.0: Quick Links card style includes hover effects (no stated on/off setting). — [Releases](https://github.com/mue/mue/releases)

### Inferences
- User-configurable animation (speed, style, entrance effects) looks like an open area across the whole category, based on its absence from every source read.

### Gaps
- No source documented animation/transition toggles, speed settings or reduced-motion options for any other product.

## Sync and backup of a full look

### Takeaway
Open-source products rely on file export/import (Tabliss, nightTab, Renewed Tab, Bonjourr) and sometimes browser-account sync; account-based cloud sync is the commercial approach (Infinity, WeTab, Momentum). Local background files are a common exclusion from sync and export.

### Cited Findings
- Bonjourr: docs have "Import and export of settings" and "Syncing" pages; remote-URL backgrounds sync across browsers, but local files are neither synced nor included in the export file. — [Overview](https://bonjourr.fr/docs/overview/), [Backgrounds docs](https://bonjourr.fr/docs/customisation/backgrounds/)
- Tabliss (pre-2024): settings sync through Firefox or Chrome account sync (2.0.0); JSON export/import (2.1.0). — [Changelog](https://raw.githubusercontent.com/joelshepherd/tabliss/master/CHANGELOG.md)
- nightTab: backup of the setup to a local file, with restore. — [CWS](https://chromewebstore.google.com/detail/nighttab/hdpcadigjkbcpnlcpbcohpafiaefanki), [Wiki](https://github.com/zombieFox/nightTab/wiki)
- Renewed Tab: Settings > Import / Export saves the setup to a file for another browser; data is stored in the browser; the help index has a FAQ on why browser sync isn't supported. — [renewedtab.com](https://renewedtab.com/), [Help](https://renewedtab.com/help/)
- Infinity New Tab: real-time cloud backup with one-key recovery; the Pro listing describes sign-in via Google/Facebook/WeChat/Weibo/QQ. — [CWS](https://chromewebstore.google.com/detail/infinity-new-tab/dbfmnekepjoapopniengjbcpnbljalfg), [CWS Pro](https://chromewebstore.google.com/detail/infinity-new-tab-pro/nnnkddnnlpamobajfibfdgfnbcnkgngh) [snippet]
- WeTab: logging into a WeTab account backs up and syncs data across devices. — [App Store](https://apps.apple.com/cn/app/id6444470807) [snippet]
- Momentum: the FAQ says a Plus account can be logged into on multiple computers. — [Plus page](https://momentumdash.com/plus)
- Homey: sync is not mentioned on its listing. — [CWS](https://chromewebstore.google.com/detail/homey-productivity-new-ta/lllnjdmfnfjifcfpppjmcnanpokikcpl)

### Inferences
- A backup that carries the complete look, including uploaded images, is not documented for any competitor; Bonjourr explicitly excludes local files.

### Gaps
- Whether Momentum's free tier syncs settings across devices is not stated.
- Mue's import/export and sync were not mentioned in any source read.
- start.me is a hosted web service, so sync is presumably inherent, but no source read stated this.

## Free versus paid summary

### Takeaway
Tabliss, Bonjourr, nightTab, Mue and Renewed Tab are entirely free. Momentum puts nearly all personalisation (own photos, fonts, colours, extra widgets) behind Plus; start.me limits pages and widgets on Free; Homey's paid tier mainly removes ads.

### Cited Findings
- Momentum Plus costs $39.95 USD per year, billed annually, with a 30-day money-back guarantee. — [Plus page](https://momentumdash.com/plus)
- Momentum Plus-only personalisation: own photos/quotes/mantras, custom colours, Photo Match theme, custom fonts, world clocks, countdowns, pomodoro, soundscapes, metrics. — [Plus page](https://momentumdash.com/plus)
- start.me: Free has max 3 pages, basic widgets and ads; Pro is $25/year with unlimited pages, AI features, 27 PRO features and widgets, no ads; Teams is $30/month. — [Pricing](https://about.start.me/pricing) [snippet; single source, another pricing page showed no Pro price]
- Homey: free version shows "Sponsored" ads on the new tab; "Homey Premium removes ads"; in-app purchases offered. — [CWS](https://chromewebstore.google.com/detail/homey-productivity-new-ta/lllnjdmfnfjifcfpppjmcnanpokikcpl)
- Renewed Tab describes itself as "completely free" with a donate link. — [renewedtab.com](https://renewedtab.com/)
- Tabliss: free, no ads, subscriptions or data mining, open source. — [tabliss.io](https://tabliss.io/)

### Inferences
- The free open-source products already give away what Momentum charges for, so paid personalisation is hard to justify unless it adds something the free group lacks.

### Gaps
- WeTab's paid/membership tier and Infinity's Pro-versus-free feature split were not established.
- Homey Premium's price and any non-ad benefits were not found.

## Other extensions found, and products not covered

### Takeaway
Several smaller customisable new-tab extensions surfaced but were not investigated; "Tab Nine" was not identified and "iTab" is ambiguous.

### Cited Findings
- "custom newtab" (Chrome) describes itself as the most customizable new tab page, with a full editor, snapping, widget customisation and configuration export. — [CWS](https://chromewebstore.google.com/detail/custom-newtab/ilkkcjcblhihpnjnedjpaepabkimckae) [snippet; self-description]
- HiTab lets users customise, arrange and combine widgets and icons on the new tab. — [CWS](https://chromewebstore.google.com/detail/doeomodlafdbbnajjllemacdfphbbohl) [snippet]
- Home Sweet Home offers shortcut folders and adjustable background opacity for widgets. — [CWS](https://chromewebstore.google.com/detail/home-sweet-home/hliapbikacikepiaojmphlhndgjmlodh) [snippet]
- A 2026 WebCatalog roundup ranks its own Speed Dial best for organisation, Momentum for focus and Bonjourr for minimalism (vendor-authored, biased). — [WebCatalog](https://webcatalog.io/en/blog/best-chrome-new-tab-page-extensions-for-a-more-productive-browser-in-2026) [snippet]

### Inferences
- None.

### Gaps
- "Tab Nine": no search was run that identified this product; nothing is recorded about it.
- iTab: multiple unrelated extensions use the name; only a one-line widget description was found, with no wallpaper, icon or pricing detail.
- No independent, reputable 2025-2026 comparison article with feature-level detail was found; the roundups that surfaced were vendor-authored or thin.
