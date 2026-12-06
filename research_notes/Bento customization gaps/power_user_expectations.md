# Power-user and "ricing" community expectations for start page customization (as of Dec 2026)

Research date: 2026-12-06. Scope: appearance, layout, personalization only.

Access caveat that applies throughout: Reddit could not be read directly in this session (old.reddit.com is blocked for the fetch tool, a Reddit mirror returned 404, and the Pholder r/startpages archive returned 403). Evidence on r/startpages and r/unixporn is therefore indirect: the curated awesome-startpage list, the Startpage Gallery directory, project READMEs, and a search-result summary of the Pholder archive. No vote counts or post dates from Reddit were obtained.

## 1. What do r/startpages, r/unixporn and similar communities build and show off? Which capabilities recur?

### Takeaway
The community output clusters around a small set of recurring aesthetics: named colour schemes (Catppuccin, Gruvbox, Nord, Tokyo Night, OneDark), terminal/TUI look-alikes, minimal and monospaced layouts, pixel art, video or dynamic backgrounds, and keyboard-first navigation. The directory that catalogues start pages treats "Custom CSS", "Custom Font", "Custom Colors", "Video Wallpaper" and "Themes" as first-class filter tags, which shows these are the dimensions enthusiasts shop on.

### Cited Findings

Named colour schemes as the identity of a page
- awesome-startpage (jnmcfly, 141 commits, about 1.3k stars and 68 resources per a third-party index; no last-updated date shown on the repo page) lists pages whose whole pitch is a palette: "Catppuccin Startpage: Aesthetic and clean startpage in Catppuccin style", "Tartarus: Aesthetic and clean startpage with material gruvbox style", "Dawn: Clean Nord-themed startpage with hotkey support, dynamic configuration", "Tokyonight-Startpage: A Hackable start-page in Tokyonight Color Scheme", "startpage-onedark: A minimal customizable startpage with the OneDark color palette", "min-nord-firefox: A minimalist startpage for Firefox with the Nord color pallette", "Nordic Goose ... nord colors and a dancing goose". — [awesome-startpage](https://github.com/jnmcfly/awesome-startpage); star/resource count from [context-awesome](https://www.context-awesome.com/list/jnmcfly/awesome-startpage)
- A Catppuccin start page repo offers all four flavors (Latte, Frappé, Macchiato, Mocha) and describes itself as "minimalistic and customizable startpage featuring the Catppuccin palettes", hosted on GitHub Pages; its README says it is based on the Dawn and Tartarus start pages (i.e. palettes get re-skinned onto existing layouts). — [pivoshenko/catppuccin-startpage](https://github.com/pivoshenko/catppuccin-startpage), [tired-runner/catppuccin-startpage](https://github.com/tired-runner/catppuccin-startpage)
- A search-result summary of the Pholder r/startpages image archive ("386 best r/startpages images") reports post titles including a Catppuccin Mocha start page, a "Minimal & Gruvboxy" one, nord themes, and a terminal-style start page "that works like an actual terminal". Dates and scores were not available. — [Pholder r/startpages](https://pholder.com/r/startpages/) (page itself returned 403; this is from the search engine's summary, treat as weak evidence)
- Multi-palette switching is a selling point: "aesthetic-startpage: Aesthetic-minimal startpage with pixel art, available in 4 color themes"; "Dash-Startpage: A minimal, monospaced browser startpage" with many preset colour schemes. — [awesome-startpage](https://github.com/jnmcfly/awesome-startpage)

Terminal / TUI / ASCII styles
- Listed entries: "Excalith Start Page: A Terminal-inspired, clean, feature-rich and customizable start page for geeks", "HomeTerm: A homepage disguised as a toy terminal", "re-start: A TUI-like startpage with weather, Todoist integration", "StartTree: A terminal-style home page replicating the tree command". — [awesome-startpage](https://github.com/jnmcfly/awesome-startpage)
- Excalith Start Page (747 stars) concretely offers: config in a JSON file (`data/settings.json`) plus a built-in JSON editor (`config edit`); multiple themes in `data/themes` switched with `config theme <name>`; wallpaper from URL with blur and fade; terminal window opacity/translucency; a customizable "fetch" panel (neofetch-style) with custom images; `config import <url>` to pull a remote config; community configs shared in a Showcase discussion board. — [excalith-start-page](https://github.com/excalith/excalith-start-page)

Keyboard-driven navigation
- Excalith: filter links as you type, zsh/fish-like autosuggest, Right Arrow autocompletes, Tab/Shift+Tab cycle links, Ctrl+Enter searches, Ctrl+C clears, custom search prefixes (e.g. `s` for StackOverflow). — [excalith-start-page](https://github.com/excalith/excalith-start-page)
- "KeyJump: Keyboard-first new tab: press one key to open a site, folder or search"; Dawn advertises "hotkey support". — [awesome-startpage](https://github.com/jnmcfly/awesome-startpage)

Minimal layouts
- "Minimal", "minimalist", or "clean" appears in a large share of the list's descriptions (e.g. Minime "Minimalistic homepage with tabular bookmarks", Tilde Enhanced "A minimal startpage", _traichu "simple, semantic start page built with HTML, CSS, and a mouse-sized bit of JavaScript", root "aimed to simplicity and elegance"). — [awesome-startpage](https://github.com/jnmcfly/awesome-startpage)
- A 32-Bit Cafe (indie web) thread from 13–14 Oct 2025: the original poster wants a low-fidelity, text-based layout with a few icons, weather, and RSS headlines, mainly to kill "the news feed in my new tab window". — [32bit.cafe thread](https://discourse.32bit.cafe/t/how-does-one-make-a-custom-startpage/3773)

Animated / video / dynamic backgrounds, pixel art, novelty skins
- "Chicago Startpage: Clean startpage with moody video backgrounds"; "the-glorious-startpage ... Dynamic Background"; nazhome "dynamic backgrounds"; "Chevron is an animated, minimalistic and highly customisable startpage"; "startpage-zwei ... with Motion Animations"; "aesthetic-startpage ... with pixel art". — [awesome-startpage](https://github.com/jnmcfly/awesome-startpage)
- Full "skin" concepts are celebrated: "GTA-SA Menu Startpage: Start page that looks like the iconic GTA San Andreas menu", "StartOS ... will bring you back the 90s", a working Rolex GMT-Master II replica, hexagonal-tile grids (Hexstart, hexagonTab), a node-graph bookmark page ("search"). — [awesome-startpage](https://github.com/jnmcfly/awesome-startpage)

How enthusiasts categorise start pages
- Startpage Gallery lists 62 start pages (39 open source, 23 proprietary) with update dates up to 5 Dec 2026, sortable by recently added/updated, stars, alphabetical. Its appearance tags include: Themes, Wallpaper, Random Wallpaper, Video Wallpaper, Liquid Glass, Dark Mode, Glassmorphism, Custom CSS, Custom Font, Custom Colors; style tags: Minimalist, Modern, Clean, Retro, Lightweight; layout tags: Grid, Layouts, Dock, Cards, Folders, Workspaces; also Custom HTML, three.js, 3D, Catppuccin, Material You. Only one entry (Mue) is tagged "Community Marketplace". — [Startpage Gallery](https://startpage.gallery/)

Hosting/hackability norms
- Many entries are distributed as forkable static pages on GitHub Pages / Cloudflare Pages, i.e. the source code is the settings UI. Excalith explicitly says to edit `data/settings.json` in a fork. — [awesome-startpage](https://github.com/jnmcfly/awesome-startpage), [excalith-start-page](https://github.com/excalith/excalith-start-page)
- Indie-web users host on Neocities/Codeberg or keep a local HTML file; advice is "learn HTML and CSS". One user recommends a new-tab add-on (Perfect Home) specifically because it has a box for custom CSS. — [32bit.cafe thread, Oct 2025](https://discourse.32bit.cafe/t/how-does-one-make-a-custom-startpage/3773)

### Inferences
- For this audience a "theme" is primarily a named community palette (Catppuccin and its four flavors, Gruvbox, Nord, Tokyo Night, OneDark) applied to everything, not a pick-one accent colour. One-click presets for these palettes, or palette import, would be read as table stakes.
- The recurring ingredient list for "making it mine" is: palette, font (usually monospace), background (image, video or animated), layout density (minimal), and a signature element (ASCII/fetch panel, pixel art, GIF, novelty skin).
- Keyboard-first operation is an identity marker of the terminal sub-genre rather than a universal requirement, but it recurs often enough to be expected by the r/unixporn-adjacent crowd.
- Because so many community pages are forks of other pages with a different palette, shareable/importable configs are the natural unit of exchange.

### Gaps
- No direct reading of r/startpages or r/unixporn posts, wikis, sidebar rules, vote counts or dates; frequency claims ("most common palette") could not be quantified.
- GIF/anime-image backgrounds are widely associated with r/startpages, but I found no source in this session that documents it explicitly; only video/dynamic backgrounds and pixel art are sourced.
- No r/unixporn-specific start page evidence was retrieved.

## 2. What do self-hosted dashboards (Homepage, Glance, Homarr, Dashy, Heimdall, Flame) allow?

### Takeaway
All the leading self-hosted dashboards treat config-as-code plus an escape hatch (custom CSS, often custom JS/HTML) as standard, and expose stable hooks (ids, classes, CSS variables) so users can style individual elements. Homarr adds a design-tool-style drag/resize grid with per-breakpoint layouts; Dashy has the deepest theming (40+ themes, a large CSS-variable set, a UI colour editor with export).

### Cited Findings

Homepage (gethomepage.dev) — YAML config
- Theme and palette: `theme: dark|light`; `color` with 22 named palettes (slate, gray, zinc, neutral, stone, amber, yellow, lime, green, emerald, teal, cyan, sky, blue, indigo, violet, purple, fuchsia, pink, rose, red, white). — [Homepage settings](https://gethomepage.dev/configs/settings/)
- Background: `background` image by URL or local path, with `blur`, `saturate`, `brightness`, `opacity` (0–100); `cardBlur` for frosted cards. — [Homepage settings](https://gethomepage.dev/configs/settings/)
- Layout per group: `style: row` or columns, `columns`, `tab` (named tabs = multiple pages), `iconsOnly`, `header: false`, group `icon`, `initiallyCollapsed`, `useEqualHeights`, nested groups, explicit ordering. Global: `fullWidth`, `maxGroupColumns` (default 4, max 8), `maxBookmarkGroupColumns` (default 6, max 8), `bookmarksStyle: icons`, `disableCollapse`. — [Homepage settings](https://gethomepage.dev/configs/settings/)
- Style variants: `headerStyle` (`underlined`, `boxed`, `clean`, `boxedWidgets`), `cardStyle` (`hairline`), `blockStyle` (`refined`), `iconStyle` (`theme` flat or `gradient`), `font` (`plex` / `plexData`, default Manrope), `statusStyle` (`dot`/`basic`), custom `favicon`, PWA icons and shortcuts. — [Homepage settings](https://gethomepage.dev/configs/settings/)
- Custom CSS and JS: `custom.css` and `custom.js` in the config directory (since v0.6.30, "at your own risk"); "You can then target elements in homepage with various classes / ids"; a service or bookmark can be given a custom `id` for targeting. — [Homepage custom CSS & JS](https://gethomepage.dev/configs/custom-css-js/)

Glance — YAML config
- Theme tokens: `background-color`, `primary-color`, `positive-color`, `negative-color`, `contrast-multiplier`, `text-saturation-multiplier`, `light`; user-defined `presets` selectable from a theme picker (with `default-dark`/`default-light` overrides, `disable-picker`); `custom-css-file`. — [Glance configuration](https://github.com/glanceapp/glance/blob/main/docs/configuration.md)
- Branding: `logo-text`, `logo-url`, `favicon-url`, `app-name`, `app-icon-url`, `app-background-color`, `hide-footer`, `custom-footer`; `document.head` injects arbitrary HTML into every page's head. — [Glance configuration](https://github.com/glanceapp/glance/blob/main/docs/configuration.md)
- Pages and layout: multiple `pages` each with `slug`, `width` (`default`/`slim`/`wide`), `center-vertically`, `hide-desktop-navigation`, `head-widgets` (full-width above columns); up to 3 columns per page with `size` (`small`/`full`). — [Glance configuration](https://github.com/glanceapp/glance/blob/main/docs/configuration.md)
- Widgets: about 27 types listed, including escape hatches `html`, `iframe`, `custom-api`, `extension`; layout widgets `group` and `split-column`. Every widget accepts `css-class` and automatically gets a `widget-type-{name}` class. Icons accept URL or prefixed names (`si:`, `sh:`, `di:`, `mdi:`) with `auto-invert`. — [Glance configuration](https://github.com/glanceapp/glance/blob/main/docs/configuration.md)

Homarr (1.x; 1.0 was a full rewrite announced 23 Sep 2024) — GUI-first
- Board settings: General (page title, browser title, logo, favicon); Layout (responsive layouts, breakpoints, column count, rails); Background (image, attachment, size, repeat); Appearance (colors, opacity, icon color, item radius); Custom CSS scoped to the board. — [Homarr boards docs](https://homarr.dev/docs/management/boards)
- Layouts: separate Mobile (from 0px), Base (from 768px) and Custom-breakpoint layouts, each with its own item positions; logical grid of 200x200 cells with 12px gap; "rails" add 1–3 side columns; "Reset from Base" regenerates a layout. — [Homarr boards docs](https://homarr.dev/docs/management/boards)
- Edit mode: drag items, multi-select with Ctrl/Cmd, "Move / resize item" for exact coordinates, keyboard move (arrows) and resize (Shift+arrows), Escape to cancel. Containers have label, collapse, border colour, CSS classes, shrink-to-fit. — [Homarr boards docs](https://homarr.dev/docs/management/boards)
- Custom CSS at two scopes (global under instance branding; per board, which loads after and can override), plus a custom class per item under Advanced options; docs warn custom CSS can break after updates. — per search summary of [Homarr styling docs](https://homarr.dev/docs/advanced/styling/) (not fetched directly)
- 1.0 rewrite context. — [Homarr 1.0 blog](https://homarr.dev/blog/2024/09/23/version-1.0/)

Dashy — YAML config plus UI editors
- "40+ built-in themes" from a dropdown; `appConfig.theme`, separate `dayTheme`/`nightTheme` following OS preference; custom themes registered via `cssThemes`. — [Dashy theming](https://dashy.to/docs/theming/)
- Custom CSS in three ways: colour-only themes in `appConfig.customColors`; CSS files targeting `html[data-theme='name']`; `externalStyleSheet` (local or remote, one or many); and an in-UI "Custom Styles" tab stored as `appConfig.customCss`. Page-specific styling via body page class. — [Dashy theming](https://dashy.to/docs/theming/)
- CSS variables: top-level `--primary`, `--background`, `--background-darker`, `--curve-factor`, `--dimming-factor`; targeted variables for nav, search, items, groups, scrollbars, toasts, sidebar etc. (`--item-text-color`, `--item-shadow`, `--item-icon-transform`, `--scroll-bar-width`, `--side-bar-width`). — [Dashy theming](https://dashy.to/docs/theming/)
- Per-element colours in config: `section.color`, `item.color`, `item.iconColor`, `item.backgroundColor`. — [Dashy theming](https://dashy.to/docs/theming/)
- UI colour picker next to the theme dropdown, with an "Export" button that outputs variable names and colour codes for saving into config. Custom fonts via `./public/fonts/`. — [Dashy theming](https://dashy.to/docs/theming/)

Heimdall / Flame
- Described in awesome-startpage as "Server-service based application orientated dashboard" (Heimdall) and "design is inspired (heavily) by SUI ... very easy to setup and use" (Flame). — [awesome-startpage](https://github.com/jnmcfly/awesome-startpage)

### Inferences
- The common contract across Homepage, Glance, Dashy and Homarr is: (1) a small set of themed tokens exposed in settings, (2) per-element hooks (custom id/class per item or widget), (3) a raw CSS field or file, and (4) often raw JS/HTML injection. A product lacking (2) and (3) will be seen as "not fully customizable" by this audience regardless of how many toggles it has.
- Config-as-code (a single YAML/JSON that fully reproduces the page) is valued because it is diffable, shareable and versionable; Dashy's "export colours to config" and Excalith's `config import <url>` show the bridge between GUI tweaking and text config.
- Multiple pages/tabs/boards with independent layouts and (in Homarr) independent backgrounds and CSS are standard.
- Background image filters (blur, brightness, saturation, opacity) and card blur are standard knobs, not exotic ones.

### Gaps
- Heimdall and Flame customization options (themes, custom CSS, backgrounds) were not verified from their own docs.
- Homepage and Dashy icon-pack sources (Dashboard Icons, Simple Icons, MDI, emoji, favicon) were not fetched from primary docs; only Glance's icon prefixes are sourced.
- Homarr's theme-variables page and global CSS details come from a search summary, not a direct read; one docs URL returned 404.
- Dashy layout options (grid/horizontal/vertical, item sizes) and background-image support are documented on other pages not read.

## 3. What do theming ecosystems do that could apply here?

### Takeaway
Mature theming ecosystems share four mechanisms: a small palette with named variants ported everywhere, variables/tokens defined once and referenced everywhere, importable theme/profile files that bundle settings with CSS, fonts and backgrounds, and a gallery where they are exchanged. Marketplaces inside start pages are still rare (one of 62 in the Startpage Gallery).

### Cited Findings
- Catppuccin is four pastel palettes ("flavors": Latte light; Frappé, Macchiato, Mocha dark) with hundreds of ports. — [Raycast Catppuccin listing](https://raycast.com/dvhsh/catppuccin), [catppuccin/userstyles](https://userstyles.catppuccin.com/getting-started/introduction/)
- Catppuccin userstyles are "A curated collection of soothing pastel themes for your favorite websites and web applications", installed through the Stylus extension as `catppuccin.user.css` files; the category lists hold roughly 200 entries (with duplicates across categories). There is an official Startpage (search engine) userstyle. — [Catppuccin userstyles intro](https://userstyles.catppuccin.com/getting-started/introduction/), [catppuccin/userstyles repo](https://github.com/catppuccin/userstyles)
- Bonjourr (the most-starred entry in Startpage Gallery, about 2.2k) ships "profiles": pre-made theme files "you can import directly into your settings", each bundling settings JSON, custom CSS, font and background collection. Examples: Cyberpunk 2077 (Orbitron font, CSS text effects, themed Unsplash collection, 71% background brightness), The Space Enthusiast (Space Mono, 1600px page width), Floral (DM Serif Display, green text), "Not Momentum" (mimics a competitor, hides widgets, system font). Community contribution: a Matrix theme as CSS snippets. Each has "Download import file" and "View raw settings". Page last updated 23 Nov 2026. — [Bonjourr profiles](https://bonjourr.fr/docs/customisation/profiles/); stars from [Startpage Gallery](https://startpage.gallery/)
- Bonjourr custom CSS: a "Custom Style" field; docs say you can load fonts with `@import` or `@font-face`, or use a locally installed font, targeting `#interface`; built-in fonts from Fontsource; settings export/import as a file. — [Bonjourr layout and fonts](https://bonjourr.fr/docs/customisation/layout-and-fonts/), [Bonjourr import/export](https://bonjourr.fr/docs/settings-management/import-and-export/)
- Glance lets users define named theme `presets` in config that appear in a picker; Dashy registers custom themes via `cssThemes` and exposes dozens of CSS variables; both are the token-based model. — [Glance configuration](https://github.com/glanceapp/glance/blob/main/docs/configuration.md), [Dashy theming](https://dashy.to/docs/theming/)
- Kustom (KWGT): "You have global variables, so you can set a color once and then use it whenever you like"; colours can be extracted from images/cover art. — [Kustom comparison page](https://docs.kustom.rocks/docs/more/compare_with_zooper/)
- Rainmeter: skins centralise options in a `[Variables]` section, commonly in a shared include (`@include=#@#Variables.inc`) under `@Resources`; `MeterStyle` lets a meter inherit options from named style sections (stylesheet-like); the Enigma suite is known for stylesheets that let users change fonts and colours without editing skin code; skins are distributed as `.rmskin` packages. — [Rainmeter general meter options](https://docs.rainmeter.net/manual/meters/general-options/), [Enigma](https://github.com/kaelri/enigma), [Rainmeter forum](https://forum.rainmeter.net/viewtopic.php?p=183468)
- Firefox user stylesheets: the built-in new tab page is restyled through `userContent.css` (not `userChrome.css`), enabled via `toolkit.legacyUserProfileCustomizations.stylesheets`, targeting both `about:home` and `about:newtab`; a reply warns the page "changes frequently, so your rules might need an update". — [Mozilla support thread](https://support.mozilla.org/en-US/questions/1249738), [Mozilla support thread](https://support.mozilla.org/en-US/questions/1271227)
- Homarr and Homepage similarly warn that custom CSS may break after updates / is "at your own risk". — [Homepage custom CSS & JS](https://gethomepage.dev/configs/custom-css-js/)
- Startpage Gallery: only Mue carries a "Community Marketplace" tag among 62 entries; "Themes", "Custom CSS", "Custom Font", "Custom Colors" are common tags. — [Startpage Gallery](https://startpage.gallery/)
- nightTab (2.1k stars) supports backup/restore of settings and bookmarks and importing example setups. — [nightTab](https://github.com/zombieFox/nightTab)

### Inferences
- The strongest pattern to copy is Bonjourr's profile: a single importable file that carries layout settings, CSS, font and background together, with a public page of examples. That is the start page equivalent of a `.rmskin` or a Kustom preset.
- A stable, documented set of CSS variables and element ids/classes matters as much as the CSS box itself, because every ecosystem warns that undocumented selectors break on update. Stable hooks are what make shared themes durable.
- Palette-as-tokens (set a colour once, reference it everywhere; optionally derive from the wallpaper) is the shared design across Kustom globals, Rainmeter variables, Glance theme keys and Dashy variables.
- Shipping Catppuccin/Gruvbox/Nord/Tokyo Night presets, or accepting a palette import, lets users match the page to the rest of their riced desktop, which is the point of those palettes having hundreds of ports.

### Gaps
- r/FirefoxCSS culture and its start page crossovers were not read directly; only Mozilla support threads were found.
- Catppuccin userstyle per-style options (accent colour choice, separate light/dark flavor) were not confirmed from the Usage page.
- No evidence gathered on colour-scheme import formats (base16, pywal, Material You JSON) being supported by start pages, although "Material You" is a Startpage Gallery tag.
- Mue's marketplace contents and mechanics were not examined.

## 4. What design-tool-like abilities do people ask for in customizable pages or widget apps?

### Takeaway
Rainmeter and Kustom (KWGT/KLWP) define the ceiling: every object has position, size, rotation/transform, opacity and layer order; any property can be driven by a formula or variable; objects can be grouped into reusable components; and finished designs are packaged and shared as skins. Consumer widget apps (Widgetsmith, Indify, WidgetBox) offer a much thinner slice: fonts, colours, borders, backgrounds, size variants, light/dark variants, and time-based switching.

### Cited Findings

Kustom KWGT / KLWP (Android)
- "You can use formulas on any property you like". — [Kustom comparison page](https://docs.kustom.rocks/docs/more/compare_with_zooper/)
- "Komponents which are like widgets inside widgets or reusable items inside the editor"; "containers, so you can group items inside an object" with shared movement, effects and rotation. — [Kustom comparison page](https://docs.kustom.rocks/docs/more/compare_with_zooper/)
- "touch actions that will hide / show elements based on touch"; effects "like long shadows, morphable text, blur images"; SVG support; HTTP content download; functions for RSS/XML/JSON parsing, regex, date math, timers; colour extraction from images; APK skin packs made "without ANY development knowledge". — [Kustom comparison page](https://docs.kustom.rocks/docs/more/compare_with_zooper/)
- The docs site navigation also covers Animations, Masks, Shaders, Dynamic colors, Flows, Global Variables, SVG paths in Shapes, font icons and SVG icon packs, and Overlap/Stack/Komponent groups. Shaders are GPU-powered effects applied to layers. — [Kustom comparison page](https://docs.kustom.rocks/docs/more/compare_with_zooper/), [Kustom shaders](https://docs.kustom.rocks/docs/reference/shaders/)
- A KLWP creator's post describes image layers with position, zoom, rotation, opacity and z-order, plus formula-driven text layers, stacked between a background video and overlays. — [Patreon post](https://www.patreon.com/posts/170408458) (third-party, weak source)

Rainmeter (Windows)
- Every meter has `X`/`Y` (absolute or relative to the previous meter with `r`/`R`), `W`/`H`, `Hidden`, `SolidColor` + `SolidColor2` with `GradientAngle` (gradient fill), `BevelType`, `AntiAlias`, `Padding`, `TransformationMatrix` (six values to scale, skew, move), `Container` (clip/mask by another meter), `MeterStyle` (inherit from named styles), `DynamicVariables`; plus mouse actions and tooltips. — [Rainmeter general meter options](https://docs.rainmeter.net/manual/meters/general-options/)
- Variables in shared include files under `@Resources`; packaged as `.rmskin`. — [Rainmeter forum](https://forum.rainmeter.net/viewtopic.php?p=183468)

Widgetsmith (iOS)
- Per the App Store listing: each widget adjustable "using various colors, fonts, borders, and themes"; photo widgets with filters and borders; artist wallpaper packs used to build matching widget themes; timed widgets (e.g. weather in the morning, calendar during the work day, activity rings later); clock widgets with ticking second hand; accent colours. Some data widgets are behind a Premium subscription; a user complaint is the inability to rename the "Widgetsmith" label. — [Widgetsmith App Store](https://apps.apple.com/app/widgetsmith/id1523682319)

Indify / WidgetBox (Notion widget embedders)
- Indify: adjust layout, size, typography, colours and backgrounds with live preview; fonts and text shadows; text/background colours with opacity and transparent options; per-widget dark mode (system, light, dark, or none) with separate light and dark colour sets; preset palettes; opacity slider restricted to a paid plan. — [Indify: customizing your widget](https://helpcenter.indify.co/customizing-your-widget), [Indify colour settings](https://helpcenter.indify.co/learn-more-about-indifys-features/color-settings), [Indify light and dark mode](https://helpcenter.indify.co/light-and-dark-mode)
- WidgetBox: custom colours, size variants, per-widget options, background colour, text, borders, even widget diameter; saved widgets in "My Widgets". — [ilovefreesoftware review](https://ilovefreesoftware.com/21/webware/create-customizable-widgets-for-notion-pages-free-widgetbox.html) (third-party)

Start page / dashboard equivalents
- Homarr offers the closest thing to design-tool editing in a dashboard: drag, multi-select, exact-coordinate move/resize, keyboard move and resize, per-breakpoint layouts, per-board opacity and item radius. — [Homarr boards docs](https://homarr.dev/docs/management/boards)
- Glance and Homepage expose arbitrary HTML/iframe/custom-API widgets and JS injection as the "build your own widget" path instead of visual tools. — [Glance configuration](https://github.com/glanceapp/glance/blob/main/docs/configuration.md), [Homepage custom CSS & JS](https://gethomepage.dev/configs/custom-css-js/)
- New-tab extensions advertise widget counts and drag placement: "New Tab Widgets ... over 40 powerful, interactive widgets"; a 2026-listed Chromium extension describes "draggable widgets, editable link lists". — [awesome-startpage](https://github.com/jnmcfly/awesome-startpage), [Custom-New-Tab](https://github.com/matteogiaquinto/Custom-New-Tab)

### Inferences
- A capability ladder emerges: (a) pick fonts/colours/borders/backgrounds per widget (Widgetsmith, Indify); (b) drag/resize on a grid with per-breakpoint layouts (Homarr); (c) free placement with layers, rotation, opacity, shapes, masks and groups (Rainmeter, Kustom); (d) any property bound to data or formulas, reusable components, packaged skins (Kustom, Rainmeter). Web start pages mostly stop at (a)–(b) and hand (c)–(d) to raw CSS/JS.
- Decorative primitives that carry no function (free text labels, shapes, images/stickers, GIFs) are core to (c); no mainstream start page surveyed exposes them through a GUI, which is a visible gap between start pages and desktop/phone ricing tools.
- Time- or state-conditional appearance (Widgetsmith timed widgets, Dashy day/night themes, Kustom touch show/hide) recurs across tiers and is cheap relative to its perceived value.
- Paywalling basic styling (Indify's opacity slider, Widgetsmith data) is a noted friction point.

### Gaps
- Kustom primitives (shape types, per-layer rotation/opacity/z-order, animation triggers) were not verified from the official reference pages; the direct claims come from a comparison page and one third-party post.
- Rainmeter Shape meter, rotation specifics, skin "layouts" and DeviantArt distribution were not read from primary pages.
- No direct user requests (forum/feature-request threads) asking start pages for free placement, layers or stickers were found; the "people ask for" framing is inferred from what adjacent tools offer.
- WidgetBox font and dark-mode options not confirmed.

## 5. Which abilities are most often cited as the reason people abandon ready-made new-tab extensions and write their own?

### Takeaway
The stated reasons found are about control and fit rather than one missing feature: default pages are annoying or feed-laden, ready-made options feel generic, visually noisy, tied to external services, or not flexible enough, and a self-written page gives "complete control over what you see and how it looks". Evidence is thin and anecdotal; no survey or large Reddit thread was obtained.

### Cited Findings
- Author of a 2026-listed Chromium extension (Custom New Tab) on why they built it: most alternatives felt "too generic, too dependent on external services, too visually noisy, not flexible enough to separate work, university, and leisure". — [matteogiaquinto/Custom-New-Tab](https://github.com/matteogiaquinto/Custom-New-Tab) (quote via search summary)
- MakeUseOf (about late 2025): "Creating your own homepage gives you complete control over what you see and how it looks", while still naming Momentum as a favourite ready-made option. — [MakeUseOf](https://www.makeuseof.com/custom-homepage-for-chrome-shows-weather-rss-tasks/)
- Manjaro forum, 6 Apr 2021: "was a little annoyed by the default Start and New Tab pages of my browsers, so I ended up making my own customizable one"; the same author says they might use Tabliss "if I ever need anything with more functionality" (i.e. they chose less, not more). — [Manjaro forum](https://forum.manjaro.org/t/made-a-custom-browser-start-new-tab-page/61135)
- 32-Bit Cafe, Oct 2025: motivation is removing the new-tab news feed and getting a text-first page; others want "a live site I can pull up wherever with all my main links"; the one extension praised is praised for its custom CSS box. — [32bit.cafe thread](https://discourse.32bit.cafe/t/how-does-one-make-a-custom-startpage/3773)
- xero/startpage: wants to "rely less on browser based bookmarks and create my own method to quickly access my most commonly viewed linx". — [xero/startpage](https://github.com/xero/startpage)
- Hacker News "Ask HN: How do you build your personal start page?" (about 2021): reasons include load speed and reproducing the setup on a new machine; advice is to take a sample new-tab extension, "strip it back to being basically blank then add whatever you want". — [Hacker News](https://news.ycombinator.com/item?id=29414763)
- A personal blog frames Momentum/Tabliss as "the next level up" from the default page and building your own as the level after that, done "mainly for fun". — [phelena.neocities.org](https://phelena.neocities.org/articles/whatsInAStartPage)
- Bonjourr's own docs position custom CSS as the answer for users who outgrow the settings ("You can customise and do anything when you add your own CSS") and ship a "Not Momentum" profile. — [Bonjourr add-on page](https://addons.mozilla.org/addon/bonjourr-startpage/), [Bonjourr profiles](https://bonjourr.fr/docs/customisation/profiles/)
- DEV posts credit r/startpages itself as the inspiration to build and share one's own page; another author built one because Brave's start page lacked a to-do list, quick links and calendar events. — [DEV: Personal startpages](https://dev.to/sroehrl/personal-startpages-ne6), [DEV: grtcdr startpages](https://dev.to/grtcdr/startpages-35oj) (second URL returned 404 on fetch; cited from search summary)

### Inferences
- The recurring drivers, in rough order of how often they appeared in the sources found: (1) total control over look, with no ceiling imposed by a settings panel; (2) removal of noise (feeds, promos, widgets the user did not ask for); (3) independence from external services, accounts and paywalls; (4) portability and ownership (a file or repo you can host, sync, version and restore on a new machine); (5) speed; (6) the hobby itself, with showing the result off being part of the reward.
- An extension retains these users when it offers an uncapped escape hatch (custom CSS/HTML), lets everything unwanted be hidden, works offline with no account, and exports the whole setup as one portable file. The 32-Bit Cafe example (extension chosen for its CSS box) and Bonjourr's positioning support this.
- Since building is partly recreational, a product that makes the result shareable (theme file, gallery, screenshot-ready) captures the same motivation instead of competing with it.

### Gaps
- No Reddit threads were readable, so the claim "most often cited" cannot be backed by counts; the list above is drawn from roughly eight individual statements between 2021 and 2026.
- No source found that specifically names paywalls (e.g. Momentum Plus) as the trigger for leaving, although paywalled styling appears as friction in adjacent widget apps (Indify, Widgetsmith).
- No data on how many users of custom-CSS fields actually use them versus presets.
