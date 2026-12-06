# Bento arranges freely but styles narrowly

Bento already has what users of new-tab extensions request most and competitors rarely ship, free drag-and-drop placement of every widget, but it falls short of "fully customizable" on almost every other axis. The background is video only, the widget set is closed at nine, most widgets have a single colour control or none, the clock is locked to 12-hour English, shortcuts are bare URLs, and there is no custom CSS. A shared preset also overwrites the recipient's shortcuts and todos and drops uploaded fonts and videos. Nearly all of these gaps can be closed without a new permission, because Chrome treats CSS, JSON, images, fonts and video as data, not code. The real platform limits are narrow: no user JavaScript in the page itself, no reliable embedding of arbitrary sites, a 100 KB sync quota, and a policy grey zone around in-extension search engine pickers. The highest-value work, in order, is image, colour and gradient backgrounds, a custom CSS box backed by documented variables, uniform per-widget style controls, and a preset format that separates look from content and carries its assets. The evidence on user demand is skewed towards technical users: Reddit and Chrome Web Store reviews could not be read, so it rests on five open-source issue trackers, product documentation and curated directories.

## Enthusiasts expect a look they can own, export and share

Three audiences set the bar, and they agree more than they differ. Enthusiast start-page builders work with a short list of ingredients: a named palette, a font, a background, a minimal layout and one signature element. The curated awesome-startpage list is full of pages whose whole pitch is a palette, such as Catppuccin, Gruvbox, Nord, Tokyo Night and OneDark, alongside terminal look-alikes, pixel art and video backgrounds ([awesome-startpage](https://github.com/jnmcfly/awesome-startpage)). The Startpage Gallery directory, which lists 62 start pages, tags them by **Custom CSS, Custom Font, Custom Colors, Themes, Video Wallpaper and Dark Mode**, which shows the dimensions people shop on ([Startpage Gallery](https://startpage.gallery/)).

Self-hosted dashboards add a common contract: a few theme tokens in settings, a hook on every element, and a raw CSS escape hatch.

- **Homepage** loads a `custom.css` and lets any item carry a custom id ([Homepage](https://gethomepage.dev/configs/custom-css-js/)).
- **Glance** gives every widget a `css-class` and an automatic type class ([Glance](https://github.com/glanceapp/glance/blob/main/docs/configuration.md)).
- **Dashy** ships 40+ themes, dozens of CSS variables and a colour editor that exports to config ([Dashy](https://dashy.to/docs/theming/)).
- **Homarr** adds exact-coordinate move and resize, keyboard nudging and separate layouts per breakpoint ([Homarr](https://homarr.dev/docs/management/boards)).

A product without per-element hooks and a CSS field reads as "not fully customizable" to this audience, however many toggles it has.

Ordinary users of new-tab extensions ask for more modest things, but persistently. Across the Bonjourr, Tabliss, TablissNG, nightTab and Mue trackers, the recurring requests are:

- **Free widget positioning.** A title search for hide, position, layout or move returned 48 issues ([GitHub search](https://api.github.com/search/issues?q=repo:victrme/Bonjourr+repo:BookCatKid/TablissNG+repo:joelshepherd/tabliss+repo:zombieFox/nightTab+repo:mue/mue+is:issue+hide+OR+position+OR+layout+OR+move+in:title)).
- **Custom search engines.** Tabliss alone has at least five separate open requests ([tabliss #342](https://github.com/joelshepherd/tabliss/issues/342), [tabliss #761](https://github.com/joelshepherd/tabliss/issues/761)).
- **Managing a background collection.** Once upload exists, requests move to bulk upload, ordering, shuffle and separate light and dark backgrounds ([TablissNG #130](https://github.com/BookCatKid/TablissNG/issues/130), [tabliss #509](https://github.com/joelshepherd/tabliss/issues/509)).
- **Link presentation.** Groups, custom icons and bookmark folders shown as links lead the vote counts ([Bonjourr #34](https://github.com/victrme/Bonjourr/issues/34), [tabliss #650](https://github.com/joelshepherd/tabliss/issues/650)).
- **Custom CSS and more CSS ids** ([TablissNG #103](https://github.com/BookCatKid/TablissNG/issues/103), [Bonjourr #773](https://github.com/victrme/Bonjourr/issues/773)).
- **Text legibility over photos** ([Bonjourr #953](https://github.com/victrme/Bonjourr/issues/953)).

Vote counts are in single or low double digits, so this ranking reflects recurrence across projects, not any one issue's score.

Settings loss draws more discussion than any feature request. The most-commented issue across the five trackers is **"Tabliss resets to default settings on major browsers", with 104 comments** ([tabliss #268](https://github.com/joelshepherd/tabliss/issues/268)). A customization product is judged first on whether the customization survives.

Pricing sets one more expectation: basic styling is free. Momentum puts own photos, custom colours and custom fonts behind Plus at **$39.95 a year** ([Momentum Plus](https://momentumdash.com/plus)). Bonjourr, Tabliss, Mue, nightTab and Renewed Tab give the same things away. Firefox reviewers reportedly cite that price as a reason to switch, though the review pages could not be read verbatim.

## Bento leads on placement and trails on background, widgets and styling

Bento's arrange mode is its strongest asset. Every one of the nine widgets can be dragged anywhere, with snapping to centre lines and to other widgets' edges, plus marquee multi-select (`assets/js/arrange.js:84-105, 383-427`). Among the competitors surveyed, only Renewed Tab documents move and resize, and it is grid-bound ([Renewed Tab](https://chromewebstore.google.com/detail/renewed-tab/laljofodhebajcajogbolahbjdcnfgkf)). Bonjourr still has an open "Revamped layout editor" request ([Bonjourr #804](https://github.com/victrme/Bonjourr/issues/804)). Bento also matches or beats the field elsewhere:

- **Font upload.** Up to 8 files of 5 MB each (`assets/js/fonts.js:24-34`); no competitor source showed font file upload at all.
- **Clock faces.** Twelve faces and 11 shortcut tile shapes.
- **Presets.** A preview-then-confirm flow and an existing share-by-code Market (`assets/js/backup.js:219-343`).

The gaps start with the background. Bento's is a single looping `<video>` fed by 18 hot-linked presets, MP4 upload or an https video link (`index.html:36`, `assets/js/background-video.js:5-33`). There is **no static image, solid colour, gradient, slideshow, shuffle or time-of-day option**, and the README's "Image or video" claim is out of date. Bonjourr, by contrast, offers images, videos, local files, URL lists and solid colour, five rotation frequencies, blur, brightness, fade-in, a grain overlay and time-of-day collections ([Bonjourr settings](https://bonjourr.fr/docs/reference/settings-reference/)). Tabliss adds gradients and GIFs ([Tabliss](https://tabliss.io/)). The 18 presets also depend on a third-party host staying up, since none ship in the package.

Styling depth is thin and uneven. Only the clock, quote and shortcuts have real style controls, and the rest are mostly fixed:

- **Search bar:** fixed at 40px high with 12px radius and white text, and hard-coded to Archivo, so it ignores Page Font (`assets/css/search.css:13-14, 58, 64`).
- **Glass cards:** blur, border, radius and shadow are fixed, and only the tint is adjustable (`assets/css/style.css:105-117`).
- **Corner icons:** show, hide and position only.
- **Todo panel:** pinned top-left at 380px wide (`assets/css/todo.css:52-61`).
- **Theme:** three palette colours, with no light mode and no named presets.

There are no CSS variables documented for users and no custom CSS field, although the page's own CSP already allows inline styles (`index.html:29-32`).

Content is locked in ways competitors solved long ago:

- **Clock.** Every face renders 12-hour time with fixed English date strings and no time zone; a 24-hour value is computed and never used (`assets/js/clock.js:38-49`). Bonjourr offers seconds, time zone, date format and analogue face, hand and shape choices ([Bonjourr settings](https://bonjourr.fr/docs/reference/settings-reference/)).
- **Shortcuts.** A shortcut is only a URL, with no title, label, custom icon or group, and tiles are fixed at 40px (`assets/js/shortcuts.js:37-50`, `assets/css/shortcuts.css:22-23`). Bonjourr links have a title, an icon by URL or data URI, five styles, and groups and folders.
- **Widget set.** It is closed, with no weather, notes, countdown, feed, image or free text label, and only one instance of each widget. Renewed Tab ships 25 widgets and allows several of the same type ([Renewed Tab](https://renewedtab.com/)).
- **Search suggestions.** They always come from Google, even when Chrome's default engine is something else (`assets/js/settings.js:1021-1033`).

The preset system undermines sharing, which is the point of having one:

- **A preset mixes look with personal content.** It is a snapshot of all settings plus all synced content, and restore runs `localStorage.clear()` and replaces the recipient's shortcuts, todos and bookmark order (`assets/js/backup.js:46-122`).
- **Uploaded assets are left out.** Uploaded videos and fonts are excluded, so a look built on them falls back to defaults on another machine.
- **Layouts do not travel well.** Positions are stored as percentages but widget sizes are fixed pixels, so a layout "still only fits the screen it was arranged on" (`assets/js/settings.js:314-330`).

Bonjourr's profiles show the target: one importable file bundling settings, custom CSS, font and background, published with downloadable examples ([Bonjourr profiles](https://bonjourr.fr/docs/customisation/profiles/)).

## Chrome permits styles and media, and forbids user scripts in the page

The platform is more permissive than Bento's removed YouTube player suggests. Chrome's guidance states that remotely hosted code "does not include data or things like JSON or CSS" ([Chrome: remote hosted code](https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code)). The default extension-page CSP restricts only `script-src` and `object-src` ([Chrome: CSP](https://developer.chrome.com/docs/extensions/reference/manifest/content-security-policy)). A custom CSS box, CSS-carrying presets, and remote images, fonts and video are therefore all within policy. Bonjourr and Tabliss already ship custom CSS on the stores.

Bento's tighter limits are self-imposed, in the `<meta>` CSP in `index.html`, and can be relaxed for data directives:

- **Uploaded images.** `img-src` needs `blob:` before an uploaded image can display.
- **Data APIs.** `connect-src` needs each API host before a weather or feed widget can fetch.
- **Embeds.** `frame-src` falls back to `'self'`, which blocks them.

These consequences are read from the policy text and were not tested at runtime.

JavaScript is the hard line. The extension-page policy "cannot be relaxed" to allow eval or inline script, and Web Store policy bans executing fetched strings or "building an interpreter to run complex commands fetched from a remote source" ([CWS MV3 requirements](https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements)). Two routes remain, and both have limits:

- **A sandboxed page.** Listed under the manifest `sandbox` key, it can run inline script and eval but has no extension APIs and talks only by `postMessage` ([Chrome: sandbox](https://developer.chrome.com/docs/extensions/reference/manifest/sandbox)). Renewed Tab's custom HTML/CSS/JS widget runs this way ([Renewed Tab help](https://renewedtab.com/help/)). Chrome's pages do not say whether user-typed script in a sandbox is acceptable for a non-script-manager extension, so this carries review risk.
- **The userScripts API.** It targets web pages and needs a per-extension user toggle ([Chrome: userScripts](https://developer.chrome.com/docs/extensions/reference/api/userScripts)), so it is the wrong tool.

Presets that travel through Bento's Market must stay data only: JSON plus CSS, never script.

Four further constraints shape the design:

- **Storage.** `chrome.storage.sync` holds about 100 KB in total and 8,192 bytes per item, with 120 writes a minute ([Chrome: storage](https://developer.chrome.com/docs/extensions/reference/api/storage)). Bento stores all shortcuts and all todos as single items and does not handle overflow; TablissNG hit exactly this as a `QuotaExceededError` ([TablissNG #149](https://github.com/BookCatKid/TablissNG/issues/149)). The same page advises against `window.localStorage` in extensions because it is cleared with browsing history, and that is where every Bento appearance setting lives.
- **Search.** Policy lists as a violation "New Tab Page extensions that alter the user's web search experience and don't respect the user's existing search settings" ([CWS policies](https://developer.chrome.com/docs/webstore/program-policies/policies)). Bento's `chrome.search.query` is the compliant default. Engines the user adds would be an explicit opt-in, which reads as defensible, but the policy pages do not settle it.
- **Embeds.** Many sites forbid framing. Working around that needs header rewriting and host permissions, and "reviews may take longer for extensions that request broad host permissions" ([CWS review process](https://developer.chrome.com/docs/webstore/review-process)).
- **Focus.** New tabs give keyboard focus to the address bar, and Chrome's guidance tells developers to accept that ([Chrome: override pages](https://developer.chrome.com/docs/extensions/develop/ui/override-chrome-pages)). Bento's Ctrl+/ shortcut is the right answer to that request.

## The prioritized gap list: backgrounds, CSS and portable presets first

The ranking weighs four things: how often the ability is requested, how far Bento sits behind free competitors, how much other work it unlocks, and platform cost. Priority 1 items need no new permission and close the most visible gaps. Priority 2 items are expected but larger or dependent on Priority 1. Priority 3 items carry review risk or weaker demand.

| # | Gap to close | Why it ranks here | Platform and policy cost |
|---|---|---|---|
| **Priority 1** | | | |
| 1 | **Image, solid colour and gradient backgrounds**, with multi-upload, a collection, shuffle and rotation interval, and fit/position | Most-requested family (119 background issues across five trackers); every competitor has images; Bento is video-only | None for https image URLs; add `blob:` to `img-src` for uploads; consider `unlimitedStorage` |
| 2 | **Custom CSS box plus documented CSS variables and stable ids/classes** on every widget | The enthusiast definition of "fully customizable"; one feature removes the ceiling on every other gap | None: CSS is data and `style-src 'unsafe-inline'` is already set; store in local storage, not sync |
| 3 | **Uniform per-widget style controls**: size, font, colour, opacity, radius, border, shadow and background for all nine widgets, plus glass blur/border/radius sliders | Today only three widgets have real controls; search bar and icons are hard-coded | None |
| 4 | **Look-only presets that carry their assets**: separate appearance from shortcuts/todos, apply without wiping content, embed uploaded fonts and images, partial import | Current restore destroys the recipient's content; settings loss is the top complaint category in the field | None; presets stay JSON plus CSS |
| 5 | **Clock options**: 24-hour, seconds on/off, date format and locale, time zone, clock font | Baseline everywhere else; affects every non-US, non-English user | None |
| 6 | **Richer shortcuts**: title, custom icon (upload or URL), labels, tile size, groups/folders | Top-voted link requests in Bonjourr and Tabliss | None; split storage across sync keys to respect 8 KB per item |
| **Priority 2** | | | |
| 7 | **Named palette presets and a light mode**: Catppuccin, Gruvbox, Nord, Tokyo Night; optional day/night switch; a legibility scrim or text shadow | Palettes are the community's unit of identity; readability over photos is the main accessibility ask | None |
| 8 | **Arrange mode depth**: resize every widget, arrow-key nudge, optional grid, z-order, undo, reset layout, layouts that scale across screen sizes | Extends Bento's lead; shared layouts currently break on other screens | None |
| 9 | **More widgets and multiple instances**: notes, countdown, free text label, image/sticker, second clock; then weather and feeds | Recurring requests; decorative primitives are missing from every start page surveyed, so they would differentiate | Local widgets: none. Weather/feeds: `connect-src` entries and optional host permissions requested at the point of use |
| 10 | **Search bar control**: follow Page Font and palette, optional focus animation, suggestions that match the engine, user-added engines as opt-in | Custom engines recur in every tracker | Styling: none. Engine picker: policy grey zone; keep Chrome's default as the default |
| 11 | **Durable settings storage**: move appearance out of `localStorage`, with a synchronous cache for first paint | Chrome advises against `localStorage`; a lost setup is the worst customization failure | None |
| **Priority 3** | | | |
| 12 | **Custom HTML/JS widget in a sandboxed iframe** | The power-user escape hatch beyond CSS | Review risk; never include script in shared presets |
| 13 | **Embed-a-site widget** | Requested, but fails on many sites | Needs `frame-src` and likely host permissions; weakest on least privilege |
| 14 | **Public preset gallery** | Rare in the category (one of 62 in Startpage Gallery) and not a top user request | Hosting user content brings store content rules onto the developer; the dedicated policy page could not be read and should be checked first |
| 15 | **Motion settings, rebindable keys, custom tab title and favicon** | Low request volume; favicon behaviour in Chrome is untested | None known |

Items 2 and 3 are best built together. If every new slider in item 3 writes a named CSS variable, the same variables become the documented surface that custom CSS and shared presets depend on. Homepage and Firefox's own user stylesheets both warn that undocumented selectors break on update ([Homepage](https://gethomepage.dev/configs/custom-css-js/), [Mozilla support](https://support.mozilla.org/en-US/questions/1249738)).

Item 4 should precede any Market growth, because each shared preset today spreads the sharer's shortcuts and overwrites the recipient's. The bundled `preset_1/settings.json` already contains personal keys such as `shortcuts` and `console-github-user`.

Three things should stay off the list: running user JavaScript in the new-tab page itself, the userScripts API, and any focus-stealing or header-rewriting workaround.

## Conclusion

Bento's position is the reverse of its competitors'. They have rich content and styling inside rigid layouts; Bento has free layout around thin content and styling. Closing the gap is mostly additive, and the platform is not the obstacle. Twelve of the fifteen items need no new permission, and the three that do can ask at the moment the user opts in.

The strategic choice is what a preset is. If a Bento preset becomes a look-only, asset-carrying bundle of tokens, CSS, fonts, background and layout, then the Market Bento already runs becomes the start-page equivalent of a Rainmeter skin. That is the one ecosystem feature only Mue approaches. Three unknowns deserve a direct test before committing:

- whether Chrome honours a runtime favicon change on the override page;
- whether Web Store review accepts user-typed script in a sandboxed widget;
- what the store's content policy demands of a hosted gallery.

The demand evidence should also be re-checked against Chrome Web Store reviews and r/startpages, which this research could not read.
