# User customization requests for new-tab extensions, and Chrome MV3 / Web Store limits (as of Dec 2026)

Method note for the report writer. Part A evidence comes mainly from the public GitHub issue trackers of five open-source new-tab extensions (Bonjourr, TablissNG, original Tabliss, nightTab, Mue), queried through the GitHub search API on 2026-12-06 and sorted by thumbs-up reactions. For those, I saw issue titles, dates, state, thumbs-up counts and comment counts, but NOT the issue bodies (the API rate limit cut me off). Issue URLs follow the pattern `https://github.com/<owner>/<repo>/issues/<n>`. Momentum review content comes from a search-engine summary of addons.mozilla.org review pages; the review pages themselves would not render for me, so no review is quoted verbatim. Part B is from developer.chrome.com pages fetched directly; quoted wording is from those pages as returned by the fetch tool.

---

## A1. Which customization requests appear most often in reviews, GitHub issues and feature boards?

### Takeaway
Across five open-source trackers the recurring customization asks are: free widget positioning/layout editing, custom search engines, more control over own-photo/video backgrounds (multiple uploads, order, per-theme backgrounds), bookmark/quick-link presentation (groups, custom icons, reorder), custom CSS/HTML blocks, font size, custom favicon/tab title, and backup/restore. Vote counts are small in absolute terms (single or low double digits), so the ranking is by recurrence across projects more than by any one issue's score.

### Cited Findings

Widget placement / layout
- Mue: "[Feature Request] Ablity to move widgets to different positions" (#892, opened 2024-10-12, open) — [mue/mue #892](https://github.com/mue/mue/issues/892)
- Tabliss: "[Feature Request] Custom positioning" (#307, 2020, open) and "move widgets around (feature request)" (#532, 2022, open) — [tabliss #307](https://github.com/joelshepherd/tabliss/issues/307); [tabliss #532](https://github.com/joelshepherd/tabliss/issues/532)
- TablissNG: "[FEATURE] Widget Placement Improvements" (#70, 2025-11-30, closed, 9 comments); "Settings icon middle position option" (#127, 2026) — [TablissNG #70](https://github.com/BookCatKid/TablissNG/issues/70); [TablissNG #127](https://github.com/BookCatKid/TablissNG/issues/127)
- Bonjourr: "Revamped layout editor" (#804, 2026-04-11, open); "Layout format and Duplicate widgets" (#527, 2025, open); "[Weather & Greetings] Would be amazing to have them separated." (#395, 3 thumbs-up, open) — [Bonjourr #804](https://github.com/victrme/Bonjourr/issues/804); [Bonjourr #527](https://github.com/victrme/Bonjourr/issues/527); [Bonjourr #395](https://github.com/victrme/Bonjourr/issues/395)
- nightTab: "Please add more hover options for bookmarks and expand customization for other elements such as layout and font size." (#458, 2024) — [nightTab #458](https://github.com/zombieFox/nightTab/issues/458)
- A title search for hide/position/layout/move across the five repos returned 48 issues — [GitHub search API query](https://api.github.com/search/issues?q=repo:victrme/Bonjourr+repo:BookCatKid/TablissNG+repo:joelshepherd/tabliss+repo:zombieFox/nightTab+repo:mue/mue+is:issue+hide+OR+position+OR+layout+OR+move+in:title)

Custom search engines
- A title search for "search engine" across the five repos returned 25 issues. Tabliss alone has at least five separate open requests: "[Request] Allow the search widget to use custom search engines (e.g. searx)" (#342, 5 thumbs-up), "[Feature request] Custom Search engines" (#548), "[Feature request] Custom Search Engines" (#197), "Idea: Let custom search engines be used" (#761, opened 2026-08-07), "RFE: add Perplexity.ai search engine" (#750, 2025-11-30) — [tabliss #342](https://github.com/joelshepherd/tabliss/issues/342); [tabliss #761](https://github.com/joelshepherd/tabliss/issues/761); [tabliss #750](https://github.com/joelshepherd/tabliss/issues/750)
- Quick switching of engine inside the search box was requested three times at Bonjourr (#406 2024, #732 2025-12, #799 2026-03) and at Tabliss (#150) — [Bonjourr #799](https://github.com/victrme/Bonjourr/issues/799); [Bonjourr #732](https://github.com/victrme/Bonjourr/issues/732); [tabliss #150](https://github.com/joelshepherd/tabliss/issues/150)
- nightTab: "I would Love to able to change my search engine" (#427, 2023) — [nightTab #427](https://github.com/zombieFox/nightTab/issues/427)
- Momentum reviewers on Firefox Add-ons complain that the search engine can't be changed and that most elements can't be moved or edited (search-summary of review pages; not read verbatim) — [Momentum reviews, AMO](https://addons.mozilla.org/en-US/firefox/addon/momentumdash/reviews/)

Backgrounds: own photos, video, ordering, per-theme
- A search for background issues mentioning upload/local/video/own returned 119 issues across the five repos — [GitHub search API query](https://api.github.com/search/issues?q=repo:victrme/Bonjourr+repo:BookCatKid/TablissNG+repo:joelshepherd/tabliss+repo:zombieFox/nightTab+repo:mue/mue+is:issue+background+in:title+upload+OR+local+OR+video+OR+own)
- Multiple uploads at once: Mue #170 (2021) and #761 (2024) — [mue #170](https://github.com/mue/mue/issues/170); [mue #761](https://github.com/mue/mue/issues/761)
- Order / shuffle of own wallpapers: TablissNG "Random order for custom wallpapers" (#130, 14 comments), #144, #138; Bonjourr "Background order feature" (#859, 2026) — [TablissNG #130](https://github.com/BookCatKid/TablissNG/issues/130); [Bonjourr #859](https://github.com/victrme/Bonjourr/issues/859)
- Different background for light and dark mode: Tabliss "Differentiate Backgrounds by Dark/Light Mode" (#509, 4 thumbs-up) and "Separate settings for dark and light mode" (#720, 2024); TablissNG "Change backdrop depending on theme" (#19); Bonjourr "change background frequency: on OS theme change" (#243) — [tabliss #509](https://github.com/joelshepherd/tabliss/issues/509); [tabliss #720](https://github.com/joelshepherd/tabliss/issues/720); [TablissNG #19](https://github.com/BookCatKid/TablissNG/issues/19); [Bonjourr #243](https://github.com/victrme/Bonjourr/issues/243)
- Mixing background types: Bonjourr "Background settings overhaul / mix multiple background types" (#841, 2026) — [Bonjourr #841](https://github.com/victrme/Bonjourr/issues/841)
- Video/GIF/website backgrounds: Tabliss "Load videos, gifs and entire websites as background" (#35) — [tabliss #35](https://github.com/joelshepherd/tabliss/issues/35)
- Keep/download a liked photo: Bonjourr "Save button for the unsplash wallpaper" (#317, 11 comments); Mue "Option to Download Images" (#142); Mue "Allow setting a specific Unsplash collection by its Id" (#543) — [Bonjourr #317](https://github.com/victrme/Bonjourr/issues/317); [mue #142](https://github.com/mue/mue/issues/142); [mue #543](https://github.com/mue/mue/issues/543)
- More image sources: Bonjourr "Add ability for NASA apod" (#912, 2026, 3 thumbs-up); TablissNG "Random picture from Commons" (#17) — [Bonjourr #912](https://github.com/victrme/Bonjourr/issues/912); [TablissNG #17](https://github.com/BookCatKid/TablissNG/issues/17)
- Accent colours from the wallpaper: nightTab #135 — [nightTab #135](https://github.com/zombieFox/nightTab/issues/135)

Bookmarks / quick links presentation
- Bonjourr's single most-upvoted issue is "groups for bookmarks" (#34, 8 thumbs-up) — [Bonjourr #34](https://github.com/victrme/Bonjourr/issues/34)
- Tabliss: "Widget that shows a bookmarks folder as quick links" (#389, 16 thumbs-up); "Show hidden bookmark bar on Chrome when opening new tab" (#171, 17); "Loading a logo for sites in 'Quick Links' widget" (#34, 12); "Quick Links Custom Images" (#650, 11); "Display quick links as an icon grid" (#31, 10) — [tabliss #389](https://github.com/joelshepherd/tabliss/issues/389); [tabliss #171](https://github.com/joelshepherd/tabliss/issues/171); [tabliss #650](https://github.com/joelshepherd/tabliss/issues/650)
- nightTab's top issue is "Display the saved bookmarks from Google Chrome" (#90, 5 thumbs-up); also "Tabbed Groups" (#172), "Category support" (#74), "Override accent for specific tiles" (#31) — [nightTab #90](https://github.com/zombieFox/nightTab/issues/90); [nightTab #172](https://github.com/zombieFox/nightTab/issues/172)
- Mue's top issue is "Allow ability to change the order of Quick Links" (#753, 3 thumbs-up) — [mue #753](https://github.com/mue/mue/issues/753)

Custom CSS / HTML / own widgets
- Bonjourr: "No/Missing 'Custom Style' Section" (#634, 3 thumbs-up, 14 comments, 2025); "Import custom CSS from a URL" (#773, 2026-01, open); "Custom HTML Blocks" (#780, 2026-02, open, 2 thumbs-up) — [Bonjourr #634](https://github.com/victrme/Bonjourr/issues/634); [Bonjourr #773](https://github.com/victrme/Bonjourr/issues/773); [Bonjourr #780](https://github.com/victrme/Bonjourr/issues/780)
- TablissNG: "the addition of many, many CSS IDs!" (#103, 2026, open); Tabliss: "Load Custom CSS sooner" (#468), "Do not disable the Custom CSS widget when hiding all widgets" (#242) — [TablissNG #103](https://github.com/BookCatKid/TablissNG/issues/103); [tabliss #468](https://github.com/joelshepherd/tabliss/issues/468)
- Mue: "Custom widgets (HTML/iframe)" (#656, 2024, closed) — [mue #656](https://github.com/mue/mue/issues/656)
- Bonjourr's store listing advertises "Custom fonts and CSS styling" (via search summary of the listing) — [Bonjourr on AMO](https://addons.mozilla.org/firefox/addon/bonjourr-startpage/)

More widgets
- Tabliss: "Integration with Google Calendar" (#9, 19 thumbs-up, open since 2017); "add new widgets" (#296, 11); "Custom quotes" (#309, 11); "Weather Forecast" (#110, 8); "Time/Day Countdown" (#183, 7); "Todo List & Notes" (#58, 6) — [tabliss #9](https://github.com/joelshepherd/tabliss/issues/9); [tabliss #309](https://github.com/joelshepherd/tabliss/issues/309)
- Bonjourr: "RSS Feed viewer" (#647, 5 thumbs-up, open); "Add calendar event widget" (#529); "Calendar / Reminders integration" (#416); "Percentage Clock" (#564). TablissNG: "RSS widget" (#193, 2026-10) — [Bonjourr #647](https://github.com/victrme/Bonjourr/issues/647); [TablissNG #193](https://github.com/BookCatKid/TablissNG/issues/193)

Favicon / tab title
- Tabliss: "Custom favicon" (#502, 7 thumbs-up); "Option to change favicon and hide the 'settings' icon." (#679, 5 thumbs-up) — [tabliss #502](https://github.com/joelshepherd/tabliss/issues/502); [tabliss #679](https://github.com/joelshepherd/tabliss/issues/679)
- nightTab: "Give the webpage a name" (#16); "Change tab name font size" (#386). Bonjourr: "Favicon not applied on Edge" (#700, 9 comments) — [nightTab #16](https://github.com/zombieFox/nightTab/issues/16); [Bonjourr #700](https://github.com/victrme/Bonjourr/issues/700)

Backup, sync and settings loss (the top complaint category)
- The most-commented issue in any of the five trackers is Tabliss "Tabliss resets to default settings on major browsers" (#268, 104 comments); also "Tabliss does not appear to be saving settings in Firefox" (#176) and "Enhancement Request: backup/restore" (#257, 11 thumbs-up) — [tabliss #268](https://github.com/joelshepherd/tabliss/issues/268); [tabliss #257](https://github.com/joelshepherd/tabliss/issues/257)
- nightTab: "Storing user data to chrome.storage" (#93, 22 comments); "Saving configuration outside the browser's local storage (or backing up)?" (#33); "Several additions to Data Export and Import" (#163) — [nightTab #93](https://github.com/zombieFox/nightTab/issues/93)
- Bonjourr: "The links disappeared after 20.1.1" (#458, 27 comments); "Ability to lock settings" (#903, 2026) — [Bonjourr #458](https://github.com/victrme/Bonjourr/issues/458); [Bonjourr #903](https://github.com/victrme/Bonjourr/issues/903)
- TablissNG: "[BUG] storage.sync QuotaExceededError when clicking links" (#149, 2026-05, 15 comments); "user icons assigned from local PC files for the speed dial widget are missing when importing settings from json" (#136) — [TablissNG #149](https://github.com/BookCatKid/TablissNG/issues/149); [TablissNG #136](https://github.com/BookCatKid/TablissNG/issues/136)

Load speed / flash and focus complaints
- nightTab: "Flash of white when opening a new tab" (#443, 4 thumbs-up, open); "a way how to make the page load instantly" (#230); "Switch focus to the nightTab Search box" (#468, 5 thumbs-up, open) — [nightTab #443](https://github.com/zombieFox/nightTab/issues/443); [nightTab #468](https://github.com/zombieFox/nightTab/issues/468)
- Tabliss: "New tab are slow to load" (#67); Bonjourr: "New Tab and black screen" (#444); "shortcut for search bar" (#262) — [tabliss #67](https://github.com/joelshepherd/tabliss/issues/67); [Bonjourr #262](https://github.com/victrme/Bonjourr/issues/262)
- Momentum Firefox reviewers report slow loads, blank white screens after restart, and the cursor no longer landing in the address bar (search-summary; not read verbatim) — [Momentum reviews, AMO](https://addons.mozilla.org/en-US/firefox/addon/momentumdash/reviews/)

Date/format and locale details
- "german / custom date format" (Bonjourr #299); "Clock - Date Format - Dash in stead of Slash" (nightTab #161, 4 thumbs-up); "Expand translation strings" (Tabliss #631, 7) — [Bonjourr #299](https://github.com/victrme/Bonjourr/issues/299); [nightTab #161](https://github.com/zombieFox/nightTab/issues/161)

### Inferences
- Layout freedom and custom search engines are the two requests that recur in every tracker, repeatedly and over many years, which suggests they are perennially under-served rather than niche.
- Once own-photo upload exists, the follow-up requests shift to managing a collection (bulk upload, order, shuffle, per light/dark theme). Upload alone is not the end state.
- Reliability of saved settings draws far more discussion than any single feature request (104-comment and 27-comment threads), so losing a customized setup is plausibly the most damaging customization failure.
- Theme/preset sharing did not appear as a top-voted request in any of the five trackers; it looks like a supplier-led feature (Mue has a marketplace) more than a loud user demand.

### Gaps
- No Chrome Web Store review text was retrieved (the store pages are not readable by my tools), and no Reddit threads surfaced in search. Part A therefore leans on GitHub trackers, whose users are more technical than "ordinary users".
- Infinity New Tab and Momentum have no public issue tracker I could query; nothing specific was found for Infinity.
- Issue bodies were not read, so the exact wording of what users want inside each issue is unverified; only titles and counts are.
- Thumbs-up counts are low (max 44, and that one is a bug report), so they are weak as a quantitative ranking.

---

## A2. Which customization features do users pay for, or cite as the reason to switch?

### Takeaway
Momentum puts own photos, custom colours and custom fonts behind its paid Plus tier at $39.95/year, and Firefox reviewers cite that price as a reason to move to free alternatives, most often Tabliss. I found no direct evidence of what share of users pay specifically for customization.

### Cited Findings
- Momentum Plus is "$39.95 USD, billed annually". Its "Customization" group lists: "Add your own photos, quotes & mantras", "Skip or change your photo, quote and mantra", "Photo Match theme", "Custom colors and fonts", "Custom to-do lists & color labels" — [momentumdash.com/plus](https://momentumdash.com/plus)
- Price conflict: an App Store listing shows Momentum Plus at $5.99 monthly and $46.99 yearly, versus $39.95/year on the vendor's site (search summary) — [App Store listing](https://apps.apple.com/us/app/momentum/id1564329434); [momentumdash.com/plus](https://momentumdash.com/plus)
- Firefox reviewers compare the roughly $40 annual price to a streaming subscription and recommend Tabliss as a free alternative with comparable or more features; the developer's reply says some features are kept for Plus to keep the free version sustainable (search summary of review pages; not read verbatim) — [Momentum reviews, AMO](https://addons.mozilla.org/en-US/firefox/addon/momentumdash/reviews/)
- Reviewers also object that Momentum bundles homepage and new tab together and that elements can't be moved or edited (search summary) — [Momentum reviews, AMO](https://addons.mozilla.org/en-US/firefox/addon/momentumdash/reviews/)
- The original Tabliss is described on store pages as no longer maintained, with TablissNG as the maintained fork; TablissNG's listing advertises "Custom Upload: Use your own images or videos" (search summary) — [TablissNG on AMO](https://addons.mozilla.org/addon/tablissng/)
- Bonjourr is described as having 4.9 stars over 24,000+ Chrome Web Store ratings in a third-party roundup (secondary source, unverified) — [webcatalog roundup](https://webcatalog.io/en/blog/best-chrome-new-tab-page-extensions-for-a-more-productive-browser-in-2026)

### Inferences
- The features Momentum charges for (own photos, fonts, colours) are exactly the ones free open-source competitors give away, so charging for basic appearance customization is a known switching trigger.
- Abandonment is a second switching trigger: Tabliss users moved to a fork because the original stopped being maintained.

### Gaps
- No verbatim review quotes; AMO review pages would not render. Treat the Momentum review claims as indicative only.
- No data on Infinity New Tab's paid tier or on conversion rates for any product.

---

## A3. What accessibility-related personalization do users ask for?

### Takeaway
The asks are modest in volume but consistent: text readability over photo backgrounds, font size control, and light/dark mode handling. I found no requests titled "reduced motion" or "accessibility" in the five trackers.

### Cited Findings
- A title search for contrast / accessibility / readability / "reduced motion" / "light mode" across the five repos returned only 5 issues — [GitHub search API query](https://api.github.com/search/issues?q=repo:victrme/Bonjourr+repo:BookCatKid/TablissNG+repo:joelshepherd/tabliss+repo:zombieFox/nightTab+repo:mue/mue+is:issue+contrast+OR+accessibility+OR+readability+OR+%22reduced+motion%22+OR+%22light+mode%22+in:title)
- Readability over backgrounds: Tabliss "Font readability on white background" (#121, 6 thumbs-up, open since 2019); Tabliss "Widgets-readability vs background -> add toggle for blur'ing background" (#424); Bonjourr "Widgets are hard to read on some backgrounds" (#953, opened 2026-10-28, open) — [tabliss #121](https://github.com/joelshepherd/tabliss/issues/121); [tabliss #424](https://github.com/joelshepherd/tabliss/issues/424); [Bonjourr #953](https://github.com/victrme/Bonjourr/issues/953)
- Font size: a title search for "font size" returned 5 issues, including TablissNG "font size slider?" (#107, 2026), Tabliss "Font Size in 2.0" (#226), nightTab "Font Selection + Letter/Icon/Image (Individual size settings)" (#196) — [TablissNG #107](https://github.com/BookCatKid/TablissNG/issues/107); [nightTab #196](https://github.com/zombieFox/nightTab/issues/196)
- Small default sizes: TablissNG "Default SVG icon size in Quick links too small" (#33) — [TablissNG #33](https://github.com/BookCatKid/TablissNG/issues/33)
- Light mode: nightTab "Light Mode" (#24, 2019, closed) — [nightTab #24](https://github.com/zombieFox/nightTab/issues/24)
- Keyboard navigation: TablissNG "Allow disabling Tab navigation for links inside .info-bar" (#162, 2026) — [TablissNG #162](https://github.com/BookCatKid/TablissNG/issues/162)
- White flash on dark setups: nightTab "Flash of white when opening a new tab" (#443, 4 thumbs-up) — [nightTab #443](https://github.com/zombieFox/nightTab/issues/443)

### Inferences
- Users frame accessibility needs as "I can't read the text on this photo" rather than in accessibility vocabulary; a text-legibility control (scrim, blur, shadow, automatic contrast) answers the most common complaint.
- Absence of reduced-motion requests is weak evidence; it may reflect that these extensions have little animation, not that users don't need it.

### Gaps
- No evidence found on screen-reader support, high-contrast mode, or reduced-motion requests for new-tab extensions.
- Sample is five GitHub trackers; store reviews could show different accessibility complaints.

---

## B1. Can an MV3 extension page let users write custom CSS? Custom JavaScript?

### Takeaway
User-written CSS is allowed: Chrome's own guidance says CSS and JSON are not "remotely hosted code". User-written JavaScript cannot run in the new-tab page itself, because the extension-page CSP cannot be loosened to allow eval or inline script; the only in-page route is a sandboxed page (no extension APIs, talks by postMessage), and the userScripts API is aimed at injecting into web pages and needs a per-extension user toggle.

### Cited Findings
- Default CSP for extension pages is `script-src 'self'; object-src 'self';`; the most permissive allowed value is `script-src 'self' 'wasm-unsafe-eval'; object-src 'self';`, and the policy "cannot be relaxed beyond this minimum value" — [Chrome: content_security_policy manifest key](https://developer.chrome.com/docs/extensions/reference/manifest/content-security-policy)
- Adding `'unsafe-eval'` fails at install time with: `Insecure CSP value "'unsafe-eval'" in directive 'script-src'` — [Chrome: content_security_policy manifest key](https://developer.chrome.com/docs/extensions/reference/manifest/content-security-policy)
- Under the default policy inline JavaScript does not run and strings cannot be evaluated as code — [Chrome: content_security_policy manifest key](https://developer.chrome.com/docs/extensions/reference/manifest/content-security-policy)
- Remotely hosted code "does not include data or things like JSON or CSS"; extensions must bundle "all code they are using inside the extension itself" — [Chrome: Deal with remote hosted code violations](https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code)
- Web Store policy: "the full functionality of an extension must be easily discernible from its submitted code"; external resources "must not contain any logic". Listed violations include "Including a <script> tag that points to a resource that is not within the extension's package", "Using JavaScript's eval() method or other mechanisms to execute a string fetched from a remote source", and "Building an interpreter to run complex commands fetched from a remote source, even if those commands are fetched as data" — [CWS: Additional Requirements for Manifest V3](https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements)
- Exceptions: "Execution of logic from a remote source is permissible only when accomplished through a documented API", naming the Debugger API and User Scripts API; "exemptions apply solely to the specific section of code covered by these APIs" — [CWS: Additional Requirements for Manifest V3](https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements)
- Sandboxed pages: default sandbox CSP is `sandbox allow-scripts allow-forms allow-popups allow-modals; script-src 'self' 'unsafe-inline' 'unsafe-eval'; child-src 'self';` — [Chrome: content_security_policy manifest key](https://developer.chrome.com/docs/extensions/reference/manifest/content-security-policy)
- "A sandboxed page won't have access to extension APIs"; "it may communicate with them using postMessage()"; "it can use inline script and eval()"; served "in a sandboxed unique origin"; a custom sandbox CSP "MUST include the "sandbox" directive and MUST NOT have the allow-same-origin token" — [Chrome: sandbox manifest key](https://developer.chrome.com/docs/extensions/reference/manifest/sandbox)
- Within a sandboxed iframe "the Content Security Policy that blocks the usage of eval can be lifted" — [Chrome: Deal with remote hosted code violations](https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code)
- userScripts API: Chrome 120+, MV3; described as "A user script is a snippet of code injected into a web page"; "required for extensions that run scripts provided by the user". Before Chrome 138 "Your users must also enable Developer mode"; from Chrome 138 "The Allow User Scripts toggle is on each extension's details page" — [Chrome: userScripts API](https://developer.chrome.com/docs/extensions/reference/api/userScripts)
- The review team may reject or remove an extension that uses the User Scripts API for something other than user-provided code; it "is not a substitute for" scripting.executeScript — [Chrome: Deal with remote hosted code violations](https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code)
- Existing practice: Bonjourr and Tabliss both ship user custom-CSS features on the stores (Bonjourr listing "Custom fonts and CSS styling"; Tabliss has a "Custom CSS widget") — [Bonjourr on AMO](https://addons.mozilla.org/firefox/addon/bonjourr-startpage/); [tabliss #242](https://github.com/joelshepherd/tabliss/issues/242)
- Code readability: "Developers must not obfuscate code or conceal functionality of their extension." Minification is allowed but "can also make reviewing extension code more difficult" — [CWS Program Policies](https://developer.chrome.com/docs/webstore/program-policies/policies); [CWS review process](https://developer.chrome.com/docs/webstore/review-process)

### Inferences
- A custom-CSS box that injects a `<style>` element is policy-safe and CSP-safe, since the extension CSP restricts only script and object sources by default. (Importing CSS from a URL, as requested in Bonjourr #773, is also "data" under Chrome's definition.)
- Custom HTML blocks are feasible only with scripts stripped, or rendered inside a sandboxed iframe; in the main page any `<script>` or inline handler a user pastes simply will not execute.
- The policy wording targets code "fetched from a remote source". Whether code typed by the user locally and evaluated in a sandbox counts is not spelled out in the pages I read; shared presets carrying script would clearly be remote logic and should be avoided.
- The userScripts API is a poor fit: it targets web pages, needs a user toggle, and using it for anything but a script manager invites rejection.

### Gaps
- The docs I read do not say whether userScripts can target `chrome-extension://` pages.
- No official statement found on user-typed (non-remote) JavaScript evaluated in a sandboxed page for a non-script-manager extension.
- MDN gives the MV3 default CSP as `script-src 'self'; upgrade-insecure-requests;` — this differs from Chrome's documented default and is likely the Firefox default; do not apply it to Chrome — [MDN: Content Security Policy for extensions](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/Content_Security_Policy)

---

## B2. Can extension pages load remote images, fonts, video, and embed third-party sites in iframes?

### Takeaway
Remote images, fonts, stylesheets and video are not blocked by the default extension-page CSP, which only names `script-src` and `object-src`, and they are "data" under the remote-code policy. Embedding arbitrary sites in iframes is limited by the sites' own framing headers, and getting round that requires host permissions, which lengthens review.

### Cited Findings
- Default extension-page CSP contains only `script-src 'self'; object-src 'self';` — no `img-src`, `style-src`, `font-src`, `media-src`, `frame-src` or `default-src` — [Chrome: content_security_policy manifest key](https://developer.chrome.com/docs/extensions/reference/manifest/content-security-policy)
- JSON and CSS are not remotely hosted code — [Chrome: Deal with remote hosted code violations](https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code)
- A developer in the Chromium Extensions group reported that loading Google Fonts through a link tag worked without manifest changes (anecdotal, via search summary) — [chromium-extensions: Google Web Font v3](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/p-9vjdmWXX8)
- For embedding third-party sites that forbid framing, one developer used a dynamic declarativeNetRequest rule to add the extension origin to the site's `frame-ancestors` (forum report via search summary) — [chromium-extensions: Offscreen doc in iFrame - CSP challenge](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/v0srmN-1hg0)
- Permissions policy: "Request access to the narrowest permissions necessary to implement your Product's features or services"; where several permissions could work, "you must request those with the least access to data or functionality" — [CWS Program Policies](https://developer.chrome.com/docs/webstore/program-policies/policies)
- "Reviews may take longer for extensions that request broad host permissions or sensitive execution permissions" — [CWS review process](https://developer.chrome.com/docs/webstore/review-process)
- Review time: "For most extensions, review is completed within a few days, but it can take up to a few weeks"; contact support if pending "more than three weeks". "The more code an extension contains, the more work it takes to verify that code is safe." — [CWS review process](https://developer.chrome.com/docs/webstore/review-process)
- An April 2026 post from a Chrome Web Store team member reported a submission surge causing longer waits and suggested activeTab or optional host permissions to speed review (via search summary) — [chromium-extensions: PSA: Increase in review times](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/VJ6DcpEn51Y)
- Data use: "Extensions may only collect, use, or transmit user data that is necessary for the extension's disclosed single purpose" — [CWS Program Policies](https://developer.chrome.com/docs/webstore/program-policies/policies)
- User demand exists for these: "Load videos, gifs and entire websites as background" (Tabliss #35); "Custom widgets (HTML/iframe)" (Mue #656) — [tabliss #35](https://github.com/joelshepherd/tabliss/issues/35); [mue #656](https://github.com/mue/mue/issues/656)

### Inferences
- Displaying a remote image, font or video by URL (`<img>`, `@font-face`, `<video>`) needs no CSP change and no host permission. Fetching the bytes with `fetch()` to store them locally is a cross-origin request and will need either CORS-enabled sources or host permissions; requesting them as `optional_host_permissions` at the moment the user adds a URL avoids a broad install-time grant.
- Loading Google Fonts from Google's servers sends each new tab's request to a third party; bundling fonts or letting users upload font files avoids both the privacy question and offline failure.
- An "embed any website" widget will fail for many major sites unless the extension rewrites response headers, which needs declarativeNetRequest plus host permissions — the costliest option in review terms and the weakest on least-privilege grounds.

### Gaps
- No Chrome doc was found stating explicitly that non-script directives are unrestricted in extension pages; this rests on the default policy text plus forum reports. Worth one direct test.
- Nothing found on X-Frame-Options handling specifically for extension pages.
- No official figure for how much longer broad-host-permission reviews take.

---

## B3. Storage limits relevant to user assets

### Takeaway
`chrome.storage.sync` is far too small for media (about 100 KB total, 8 KB per item) and fits only settings; `chrome.storage.local` is capped at 10 MB unless `unlimitedStorage` is requested. Images, video and fonts belong in local storage or IndexedDB, and will not sync between devices.

### Cited Findings
- `storage.sync`: `QUOTA_BYTES` 102,400 (about 100 KB total); `QUOTA_BYTES_PER_ITEM` 8,192; `MAX_ITEMS` 512; `MAX_WRITE_OPERATIONS_PER_MINUTE` 120; `MAX_WRITE_OPERATIONS_PER_HOUR` 1,800 — [Chrome: storage API](https://developer.chrome.com/docs/extensions/reference/api/storage)
- `storage.local`: `QUOTA_BYTES` 10,485,760 (10 MB; 5 MB in Chrome 113 and earlier). "This value will be ignored if the extension has the unlimitedStorage permission." — [Chrome: storage API](https://developer.chrome.com/docs/extensions/reference/api/storage)
- `storage.session`: 10 MB (1 MB in Chrome 111 and earlier), measured by estimated in-memory usage — [Chrome: storage API](https://developer.chrome.com/docs/extensions/reference/api/storage)
- Over-quota writes fail immediately, setting `runtime.lastError` or rejecting the promise — [Chrome: storage API](https://developer.chrome.com/docs/extensions/reference/api/storage)
- "We recommend using storage.local to store larger amounts of data." The page advises against `window.localStorage` in extensions (not reachable from service workers; cleared with browsing history) — [Chrome: storage API](https://developer.chrome.com/docs/extensions/reference/api/storage)
- Real-world failure: TablissNG "[BUG] storage.sync QuotaExceededError when clicking links" (#149, 2026-05, 15 comments) — [TablissNG #149](https://github.com/BookCatKid/TablissNG/issues/149)
- Real-world failure: locally chosen icon files go missing when settings are imported from JSON (TablissNG #136); Bonjourr "Clearing history deletes local backgrounds on Safari" (#548) and "Local background files don't load in Firefox private browsing" (#559) — [TablissNG #136](https://github.com/BookCatKid/TablissNG/issues/136); [Bonjourr #548](https://github.com/victrme/Bonjourr/issues/548)

### Inferences
- At 8 KB per item, even a long custom-CSS snippet or a large link collection can break a single sync item; settings must be split across keys and writes debounced to stay under 120 writes/minute (a colour-picker drag can exceed that).
- Because media cannot sync, export/backup must either embed assets or warn clearly that they are excluded — the TablissNG #136 complaint is exactly this gap.
- Storing images as base64 strings in `storage.local` inflates them by about a third against the 10 MB cap; IndexedDB Blobs avoid that.

### Gaps
- The storage API page gives no IndexedDB guidance or quota figures for extensions, and I did not verify the exact effect of `unlimitedStorage` on IndexedDB/Cache quotas or its install-time warning status.
- No source found for practical size ceilings on video backgrounds.

---

## B4. Limits of the new tab override

### Takeaway
Chrome gives keyboard focus to the address bar on a new tab and the docs tell developers not to rely on page focus; the page is expected to open instantly; overrides do not apply in incognito; and the override must use the official URL Overrides API. Users nonetheless ask for search-box focus, custom favicon and title.

### Cited Findings
- "Remember that new tabs give keyboard focus to the address bar first." — [Chrome: Override Chrome pages](https://developer.chrome.com/docs/extensions/develop/ui/override-chrome-pages)
- "Make your page quick and small." Users expect built-in pages to open "instantly"; avoid synchronous database access and slow tasks — [Chrome: Override Chrome pages](https://developer.chrome.com/docs/extensions/develop/ui/override-chrome-pages)
- "To avoid user confusion, give your page a title." Without one, the title defaults to the URL — [Chrome: Override Chrome pages](https://developer.chrome.com/docs/extensions/develop/ui/override-chrome-pages)
- "In incognito windows, extensions can't override New Tab pages." — [Chrome: Override Chrome pages](https://developer.chrome.com/docs/extensions/develop/ui/override-chrome-pages)
- "each extension can only override one page" — [Chrome: Override Chrome pages](https://developer.chrome.com/docs/extensions/develop/ui/override-chrome-pages)
- "Avoid creating a new tab page which users may confuse with Chrome's default new tab page." — [Chrome: Override Chrome pages](https://developer.chrome.com/docs/extensions/develop/ui/override-chrome-pages)
- Policy: "overriding the Chrome New Tab Page through any means other than the URL Overrides API is not permitted" — [CWS Program Policies](https://developer.chrome.com/docs/webstore/program-policies/policies)
- Policy lists as a quality violation: "New Tab Page extensions that alter the user's web search experience and don't respect the user's existing search settings." Also: "An extension must have a single purpose that is narrow and easy to understand." — [CWS Program Policies](https://developer.chrome.com/docs/webstore/program-policies/policies)
- Known workaround for focus (close the new tab and open another, or redirect) is described in community threads as jarring; I found no documented Chrome API that opens the override with focus in the page (search summary, mostly Firefox sources) — [Mozilla bug 1411465](https://bugzilla.mozilla.org/show_bug.cgi?id=1411465)
- User demand: nightTab "Switch focus to the nightTab Search box" (#468, 5 thumbs-up); Tabliss "Custom favicon" (#502, 7) and "Option to change favicon and hide the 'settings' icon" (#679, 5); nightTab "Flash of white when opening a new tab" (#443, 4) — [nightTab #468](https://github.com/zombieFox/nightTab/issues/468); [tabliss #502](https://github.com/joelshepherd/tabliss/issues/502); [nightTab #443](https://github.com/zombieFox/nightTab/issues/443)

### Inferences
- The search-engine policy line matters directly for the most-requested feature (custom search engines): a search box that sends queries to an engine the user picked inside the extension is in a grey zone against "respect the user's existing search settings". The `chrome.search` API, which queries the browser's default engine, is the safe default; user-added engines should be an explicit user choice, never a pre-set default. This is my reading, not stated in the pages.
- A tab-override workaround that closes and reopens tabs to steal focus conflicts with the "URL Overrides API only" spirit and the docs' focus advice; a keyboard shortcut to jump to the page's search box is the compliant alternative.
- White-flash complaints imply first paint must not wait on async storage reads; the theme/background colour needs to be available synchronously or inlined.

### Gaps
- The Chrome docs I read do not state whether the favicon and title of the override page can be changed at runtime; the Tabliss/Bonjourr issues suggest it works in some browsers and not others (Bonjourr #700: "Favicon not applied on Edge"). Needs a direct test in Chrome.
- I did not confirm the `chrome.search` API details in this session.

---

## B5. Policies on user-generated content sharing or marketplaces inside extensions

### Takeaway
I found no Chrome Web Store policy written specifically for in-extension UGC galleries or theme marketplaces. The general rules apply: the developer answers for the whole user experience, and anything shared must be data only, with no logic.

### Cited Findings
- "These policies apply to the entire user experience of your application/extension/theme" — [CWS Program Policies](https://developer.chrome.com/docs/webstore/program-policies/policies)
- External resources "must not contain any logic"; an interpreter running "complex commands fetched from a remote source, even if those commands are fetched as data" is a violation — [CWS: Additional Requirements for Manifest V3](https://developer.chrome.com/docs/webstore/program-policies/mv3-requirements)
- JSON and CSS are not remotely hosted code — [Chrome: Deal with remote hosted code violations](https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code)
- Mue ships an in-extension marketplace (evidenced by its issue "[Bug] No internet connection when loading marketplace", #104) — [mue #104](https://github.com/mue/mue/issues/104)
- Users ask to import styling from elsewhere: Bonjourr "Import custom CSS from a URL" (#773, 2026) — [Bonjourr #773](https://github.com/victrme/Bonjourr/issues/773)

### Inferences
- Sharing presets as JSON (settings) plus CSS is within policy; a preset format must never carry executable script, and custom HTML in shared presets should be sanitized or dropped.
- File-based sharing (export/import a preset file, or a share link the user pastes) carries the least policy exposure: no hosted gallery means no moderation duty for images, names or text that other users upload. A hosted public gallery brings the store's content rules (IP, mature content, hate) onto the developer, since the policies cover the whole experience.
- Shared CSS can still exfiltrate or deface (remote `url()` loads, hiding UI), so imported CSS deserves a warning and an easy reset even though it is policy-compliant.

### Gaps
- The dedicated CWS content-policy page I tried returned 404, so I could not quote the store's wording on IP, mature or hateful content, nor any UGC-moderation requirement. This should be checked before building a hosted gallery.
- No reported cases found of an extension being rejected or removed because of a theme marketplace.
