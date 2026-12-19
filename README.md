# Music Universe

Music Universe is a free web app (PWA) for listening to music, building playlists and sharing songs with friends. Playback uses YouTube's embedded IFrame player. The app is written in vanilla JavaScript, runs on Vercel and uses Firebase for accounts and social features.

Live: <https://cahsmusic.vercel.app>

> The legal pages (`/terms`, `/privacy`, `/copyright`) are generated from the code and the Firebase rules. They are **not legal advice** and should be reviewed by a lawyer before you rely on them (see [Legal pages](#legal-pages)).

## Contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Architecture and file map](#architecture-and-file-map)
4. [Run locally](#run-locally)
5. [Deploy to Vercel](#deploy-to-vercel)
6. [Firebase setup](#firebase-setup)
7. [API endpoints](#api-endpoints)
8. [PWA and offline behaviour](#pwa-and-offline-behaviour)
9. [Shortcuts](#shortcuts)
10. [Internationalisation (i18n)](#internationalisation-i18n)
11. [Legal pages](#legal-pages)
12. [Tests and checks](#tests-and-checks)
13. [Security and privacy notes](#security-and-privacy-notes)
14. [Contributing](#contributing)
15. [License](#license)

## Features

| Area | What it does |
| --- | --- |
| Playback | YouTube IFrame player, search (`/api/search`), related songs, queue, shuffle, repeat, playback speed, equalizer, crossfade, sleep timer, radio mode (continues with related songs; if none are found it picks from your listening history, then likes and the built-in catalog). |
| Library | Playlists, liked songs, listening history (last 50 songs), saved songs. Stored on the device in IndexedDB. |
| Offline | "Download" stores an audio copy in the browser (IndexedDB). Free accounts: up to 20 offline songs and 3 playlists; VIP: unlimited. |
| Backup | Export and import playlists, likes and settings as a JSON file. |
| Lyrics | Lyrics from LRCLIB (`/api/lyrics`). **Full-screen lyrics** (`Z`): when LRCLIB has a timed version the current line is highlighted and centred, tapping a line seeks to it; otherwise the plain text is shown. Adjustable font size, blurred cover background, screen stays awake (Wake Lock) where supported. |
| Accounts | Google sign-in through Firebase Authentication. Not required for basic playback. |
| Social | Friends and requests, notifications, direct messages (reply to a message, delete your own messages, "typing…" and "seen" status that you can switch off), profiles with statistics and badges, weekly leaderboard, personal weekly report. The friends list shows every friend (online first, then A–Z, with a search box for long lists); the leaderboard and the "send song" picker include all of them. |
| Sharing | Send a song to a friend in chat, share a "moment" (song + second), share links, share card, PWA share target (a link shared from YouTube opens in the app). |
| Blend | Builds a joint playlist from your listening statistics and a friend's (not available if the friend hides statistics). |
| YouTube import | Imports a public YouTube playlist (`/api/yt-playlist`, up to 200 songs) as a local playlist. |
| Rooms | Listen together: synced playback state in Firebase Realtime Database, invite code and link `/room/{id}`, floating reactions that **every room member** can send. |
| Shared playlists | Collaborative playlists stored in Firebase, link `/collab/{id}`. |
| Wrapped | Yearly recap built in the browser from local listening records: image slides and a generated video (the melody is synthesised with Web Audio). |
| Holiday experience | Seasonal home section and optional snow theme. |
| Push notifications | Optional Web Push (VAPID) for new messages (with a **Reply** button inside the notification), friend requests, chess invitations / your turn / result and — only if you switch it on separately — when a friend starts listening. Works even when the app is closed. Turn it on in Settings; needs the server keys below. |
| Chess | **Games → Chess** (`chess.js`, `chess-engine.js`): play the computer (4 levels, undo, hint) or a friend. Friend games are correspondence style: every move is written to `chess/{id}` and the opponent gets a push notification. Full rules (castling, en passant, promotion, check / mate / stalemate, 50-move and threefold repetition, insufficient material), move list with ◀ ▶ review, resign, draw offers, PGN copy. |
| Song quiz | **Games → Quiz** (`quiz.js`): 10 questions built from your own library (history, likes, playlists, listening log); the faster you answer the more points. The best score of the week is shared with friends through `stats/{uid}/quiz` (only if "Statistics" is visible in Privacy). |
| Smart playlists | Under *My playlists* (`smart-playlists.js`): top 50, discovered in the last 30 days, not played this week, this week's top. Computed on the device from the listening log; play them or save them as normal playlists. |
| Recap card | Settings → *Weekly / monthly recap card* (`mini-wrapped.js`): minutes, plays, top artist and top 5 for the last 7 or 30 days as a shareable image; a gentle one-time reminder when a new week / month has started. |
| Privacy controls | "My Data" centre: choose what is visible to others (now playing, profile statistics, online status, chat activity), export data as JSON, delete the account and data. |
| System integration | Media Session (lock screen / notification controls), background playback modes, keyboard shortcuts, installable PWA, home-screen shortcuts. |
| Languages | Azerbaijani, English, Russian; switching is instant (no reload). |
| VIP | Granted manually by the administrator (`/api/admin-vip`); the app has no payment flow. Time-limited gift VIP via a link `/?gift=CODE` (`/api/claim-vip`, see below). |

## Tech stack

| Layer | Technology |
| --- | --- |
| Front end | Vanilla JavaScript, HTML, CSS (no framework, no bundler). The core script is inline in `index.html`; feature modules are plain scripts. |
| Local storage | Dexie 3.2.4 (IndexedDB, loaded from jsDelivr), `localStorage` (`mu_*` keys), Cache Storage (service worker). |
| Player | YouTube IFrame API. |
| Back end | Vercel serverless functions in `api/` (Node.js ≥ 18, CommonJS). |
| Accounts and data | Firebase Authentication and Realtime Database (compat SDK 10.12.0 from gstatic). `firebase-admin` is used by `api/admin-vip.js` and `api/push.js`. |
| Push | Standard Web Push with VAPID keys (`web-push` on the server, service-worker `push` handler on the client). No Firebase Messaging SDK. |
| External services | YouTube (Data API v3 with optional key, public results page as fallback for search), LRCLIB, an audio conversion API on RapidAPI (`youtube-mp36`, used by downloads). |
| Fonts | Google Fonts (Plus Jakarta Sans, Poppins). |
| Dev tooling | `jsdom`, `fake-indexeddb`, `dexie` (test harness), `acorn` (i18n checker). |

## Architecture and file map

There is no build step. Vercel serves the repository root as static files and turns each file in `api/` into a function.

| Path | Role |
| --- | --- |
| `index.html` | Markup, styles and the core inline script: state object `S`, playback, search, playlists, friends, chat, settings and the i18n core (`TX`, `T()`, `TF()`, `applyLang()`, `refreshLanguageUI()`). |
| `features.js` | Playback speed, offline bar, export / import, share card, summary, song-name helpers and settings button. |
| `background.js` | Background / lock-screen playback (modes: off, saver, full), Media Session handlers, streamed and offline audio control. |
| `stats.js` | Profile statistics; writes the summary to `users/{uid}/stats`. |
| `push.js` | Client side of push notifications: settings switch, subscribe / unsubscribe, `MU_PUSH.notify()`, opens the right chat when a notification is clicked. |
| `plus.js` | Keyboard shortcuts, My Data centre (export, delete, privacy toggles), listen-together rooms, weekly report, accessibility helpers. |
| `extras.js` | Lyrics and full-screen lyrics, radio mode (history fallback), room reactions, leaderboard, collaborative playlists, badges. |
| `music-universe-2026.js` | Home sections, categories, holiday theme, Wrapped (slides, PNG, video export). |
| `social-plus.js` | Send a song, shared "moments", Blend, YouTube playlist import, extra shortcuts. |
| `chess-engine.js`, `chess.js` | Chess rules / SAN / PGN / computer player (dependency-free, also used by Node tests) and the Games page UI with friend games over Firebase. |
| `smart-playlists.js`, `mini-wrapped.js`, `quiz.js` | Smart playlists, weekly / monthly recap card (uses `window.MU_CARD` from `features.js` and `MU_MINUTES.events()`), song quiz and the Chess / Quiz tabs. |
| `ui-dialogs.js` | `MU_UI.confirm / alert / copy` dialogs (replace native `confirm` / `prompt`). |
| `playback-nav.js` | `MU_NAV`: Previous / Next logic and the enabled / disabled state of the Previous, Play and Next buttons. |
| `legal-i18n.js`, `terms.html`, `privacy.html`, `copyright.html` | Legal pages. **Generated** from `scripts/legal/*.js` (see [Legal pages](#legal-pages)). |
| `sw.js` | Service worker (precache, runtime caching, offline fallback). |
| `manifest.json` | PWA manifest (icons, share target, shortcuts). |
| `vercel.json` | Rewrites, function time limits, headers. |
| `firebase-config.js` | Firebase web config. **Supplied separately**; not part of the archive. |
| `api/*.js` | Serverless functions (see [API endpoints](#api-endpoints)). |
| `sitemap.xml`, `robots.txt` | Search-engine files: the home page and the three legal pages are listed; `/api/`, `/scripts/`, `/room/` and `/collab/` are disallowed. |
| `scripts/verify-project.js` | Implementation of `npm run check`. |
| `scripts/check-i18n.js`, `scripts/i18n-allow.json` | i18n consistency checker and its allow-list. |
| `scripts/build-legal.js`, `scripts/legal/` | Sources and generator for the legal pages. |
| `scripts/test-*.js`, `scripts/lib/`, `scripts/fixtures/` | Tests, the jsdom harness (with an in-memory fake Firebase) and a reference copy of the database rules used by tests. |

Script order in `index.html` matters: the inline core script first, then `features.js`, `background.js`, `stats.js`, `plus.js`, `extras.js`, `music-universe-2026.js`, `social-plus.js`, `push.js`, `chess-engine.js`, `chess.js`, `smart-playlists.js`, `mini-wrapped.js`, `quiz.js`, `ui-dialogs.js`, `playback-nav.js`. Modules talk to the core through globals (`S`, `T`, `playSong`, …) and `window.MU_*` objects.

Device-only data: IndexedDB database `MUv10` (saved songs, downloads, playlists, history, likes) plus small databases for statistics and Wrapped; `localStorage` keys start with `mu_`.

## Run locally

Requirements: Node.js 18 or newer.

```bash
npm ci                 # installs dependencies (firebase-admin and dev tools)
npm run check          # static verification
npm test               # all tests (jsdom, no browser needed)
```

The app relies on Vercel routing for `/api/*`, `/s/…`, `/room/…`, `/collab/…`, `/terms`, `/privacy` and `/copyright`. Use the Vercel CLI for a full local run:

```bash
npm i -g vercel
vercel dev
```

A plain static server is enough for the UI, but API calls (search, lyrics, downloads) will not work. Without `firebase-config.js` the app runs with Firebase disabled (local features only).

## Deploy to Vercel

1. Import the repository into Vercel (framework preset **Other**, no build command, output directory = repository root).
2. Add `firebase-config.js` next to `index.html` (see [Firebase setup](#firebase-setup)).
3. Set the environment variables:

| Variable | Used by | Required | Purpose |
| --- | --- | --- | --- |
| `YT_API_KEY` | `api/search.js`, `api/related.js`, `api/yt-meta.js`, `api/yt-playlist.js` | Recommended | YouTube Data API v3 key. Without it `/api/search` falls back to parsing YouTube's public results page (best effort, no extra result pages) and responses carry `needsApiKey: true`. |
| `RAPIDAPI_KEY` | `api/dl.js` | Needed for downloads and streamed playback | Key for the `youtube-mp36` RapidAPI service. Without it `/api/dl` returns `no_key`. |
| `FIREBASE_SERVICE_ACCOUNT` | `api/admin-vip.js`, `api/push.js` | For VIP management and push | Service-account JSON used by `firebase-admin`. |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | `api/push.js` | For push notifications | Generate once with `npx web-push generate-vapid-keys`. Without them the push switch is hidden in Settings. |
| `VAPID_SUBJECT` | `api/push.js` | Optional | `mailto:` or `https:` contact for push services (default: the contact e-mail of the Privacy Policy). |

4. Deploy. `vercel.json` sets function time limits (`dl` 60 s, `admin-vip` 30 s, `search` and `yt-playlist` 20 s, the others 15 s), rewrites for the legal pages and deep links, and headers (`sw.js` is served with `no-cache`).
5. After changing any cached static file, increase `VERSION` in `sw.js`. `npm run check` verifies that the value exists and agrees with the "Version" line in the file header.

## Firebase setup

The Firebase web config and the database rules are **not** in the archive.

1. Create a Firebase project, enable **Authentication → Google** and add your domain to the authorised domains.
2. Create a **Realtime Database**.
3. Create `firebase-config.js` (loaded by `index.html` before the core script) with the web config. Without it Firebase features stay disabled.
4. Publish the database rules (`database.rules.json`). The app writes to `users`, `friends`, `friendRequests`, `dms`, `stats`, `notifications`, `collab`, `rooms`, `chatMeta` and (chess) `chess`. Two additions over the older rules: `rooms/$roomId/reactions` (reactions from every member) and `chatMeta` ("typing…" and "seen"). Until they are published the app keeps working: reactions are visible only to the sender and the chat shows no typing / seen status. The app also *attempts* to write `likes/{uid}` and `feed/{uid}`; with the reference rules (no entry for them) Firebase rejects these writes and likes stay local.
5. Keep the `.indexOn` entries of the reference rules (`users` → `email`, `dms/$room` → `ts`, `stats/$uid/songs` → `count`, `notifications/$uid` → `read`, `ts`, `chess` → `w`, `b`); friend search, chat and leaderboards use them.

Push subscriptions (`pushSubs`) and rate-limit stamps (`pushRate`) are written only by the server through the Admin SDK; they have **no** entry in the rules, so browsers cannot read or write them.

`scripts/fixtures/database.rules.json` is a reference copy used by tests (for example to check that the Privacy Policy matches who can read what). It is a test fixture, not a deployment file; your deployed rules remain the source of truth, so update the fixture when they change.

Rules summary (reference copy):

| Path | Read | Write |
| --- | --- | --- |
| `users/{uid}` | any signed-in user | the owner; VIP fields cannot be changed by the owner |
| `friends/{uid}` | any signed-in user | the owner. Someone else may write `friends/{uid}/{fuid}` only to **remove themselves**, or to add themselves while `friendRequests/{fuid}/{uid}` (a pending request) exists, so a friendship can no longer be forged one-sidedly |
| `friendRequests/{uid}` | the owner | the owner; the sender for `…/{from}` |
| `dms/{uidA_uidB}` | the two participants | the two participants (message validated: text ≤ 2000 characters) |
| `stats/{uid}` | any signed-in user | the owner |
| `notifications/{uid}` | the owner | the owner |
| `collab/{id}` | any signed-in user | the creator; members for `songs` |
| `rooms/{id}` | any signed-in user | the host; members for `state`, `reactions` and their own entry |
| `chatMeta/{uidA_uidB}/{uid}` | the two participants | only that `uid`, and only a participant (`typingAt`, `readAt` numbers) |
| `chess/{id}` | the two players (a player may list their own games with `orderByChild('w')` or `orderByChild('b')` with `equalTo(uid)`) | create: only as one of the players and only against a friend; afterwards the two players. Validated: players and creator cannot change, the next move can only be written by the player whose turn it is (`n` goes up by exactly 1 and `mv` grows by one UCI move), `st` only moves `invite → play → end`, the result of a resignation must be the opponent's win, a draw by agreement needs the other player's open offer, unknown fields are rejected. The rules cannot check that a move is *legal*; each client replays the moves and flags a game with an illegal move as broken. |

**Deploying the rules:** paste the **whole** `scripts/fixtures/database.rules.json` into Firebase Console → Realtime Database → Rules → Publish (it is your previous ruleset plus the `chess` block and the stricter `friends` rule, nothing removed). Without it friend chess games cannot be created or listed; the game against the computer and everything else keep working. `likes/` and `feed/` are written by the client but are deliberately **not** allowed by the rules (nothing reads them and the Privacy Policy says likes stay on the device). `pushSubs`, `pushRate`, `giftCodes`, `vipGifts` and `admin_log` have no rules on purpose: only the server (Admin SDK) uses them and clients are denied by default.

## API endpoints

All functions live in `api/` and return JSON. Errors include a stable `code` (for example `bad_id`) next to the Azerbaijani `error` text; the client translates by `code`.

| Endpoint | Method | Parameters | Notes |
| --- | --- | --- | --- |
| `/api/search` | GET | `q` (2–120 chars), `region` (2 letters, default `AZ`), `order` (`relevance` or `viewCount`), `pageToken` | YouTube search. Extra pages need `YT_API_KEY`. |
| `/api/related` | GET | `v` (video ID), `t` (title), `a` (artist) | Related songs for radio and queue. Cached with `s-maxage`. |
| `/api/lyrics` | GET | `track`, `artist`, `dur` (seconds) | Looks up LRCLIB; returns `{found:false}` when nothing matches. |
| `/api/yt-meta` | GET | `ids` (comma-separated, up to 20) | Metadata for known video IDs. |
| `/api/yt-playlist` | GET | `list` (playlist ID) | Public YouTube playlist, up to 200 songs. Auto mixes and private lists return 422 `unsupported_list`. |
| `/api/dl` | GET | `v` (video ID) | Returns `{ok, link, title}` from the RapidAPI conversion service. Accepts requests from the app's own origin only. The server does not store or proxy the audio file. |
| `/api/push` | GET, POST | GET `?key=1`; POST JSON `action` = `subscribe`, `unsubscribe`, `purge`, `notify`, `test`, `listen` plus `idToken`; `reply` (no `idToken`: it carries the signed token `rt` from the notification) | Web Push. GET returns the public VAPID key (404 `no_key` when not configured). POST verifies the Firebase ID token; `notify` works only between mutual friends (`kind: dm`) or for a pending request (`kind: friend`), is rate-limited (4 s per sender, recipient and kind) and builds the payload on the server. `test` sends a test notification to the caller's own devices. Responses include `sent` and, when nothing was delivered, `reason: "no_subscription"` or the push service's status codes in `failed`. |
| `/api/admin-vip` | POST | JSON body: `idToken`, `targetUid`, `vip` | Administrator only; verifies the Firebase ID token and updates the VIP fields. |
| `/api/claim-vip` | POST | JSON body: `idToken`, `code` (or `action: "expire"`) | Gift VIP: verifies the token, checks `giftCodes/{CODE}` (`days`, `maxUses`, `expiresAt`, `enabled`, `uses`), allows one gift per account (`vipGifts/{uid}`) and sets `vip`, `vipUntil`, `vipMethod: "gift:CODE"`. Create codes in the Firebase console, e.g. `giftCodes/BRAWL7 = {days:7, maxUses:500, uses:0, enabled:true}`; share `https://cahsmusic.vercel.app/?gift=BRAWL7`. The deployed rules must protect `vipUntil` (see `scripts/fixtures/database.rules.json`). |

Push events: `notify` with `kind: "dm"` (needs mutual friendship), `"friend"`, or `"chess"` + `gid` + `ev` (`invite`, `accept`, `move`, `end`, `draw`; the server reads `chess/{gid}` and only sends when the game really is in that state and both users are its players). `listen` reads the sender's `users/{uid}/nowPlaying` on the server (so a hidden "Now playing" sends nothing), at most once per 30 minutes per sender and only to mutual friends who turned on *Notify when friends listen*. `reply` is used by the service worker for the inline **Reply** button: the token `rt` = HMAC-SHA256 over (replier, original sender, expiry) with a key derived from `VAPID_PRIVATE_KEY` (no new environment variable), valid for 24 hours; the server re-checks friendship, rate-limits and writes the message to `dms`.

Error codes: `method_not_allowed`, `bad_params`, `forbidden`, `forbidden_origin`, `session_invalid`, `failed`, `bad_id`, `no_key`, `not_found`, `convert_failed`, `query_too_short`, `unavailable`, `bad_list`, `unsupported_list`, `empty`, `not_friends`, `rate_limited`. `/api/search` can also return `noticeCode: "no_more_pages"`.

## PWA and offline behaviour

- `manifest.json`: standalone display, `share_target` (GET `/` with `title`, `text`, `url`), regular and maskable icons.
- Home-screen shortcuts:

| Shortcut | URL |
| --- | --- |
| Discover | `/` |
| Liked songs | `/?do=liked` |
| Import YouTube playlist | `/?do=import` |
| Social | `/?pg=social` |

- `sw.js` precaches the app shell (all scripts, the three legal pages, icons), uses stale-while-revalidate for same-origin files, network-first for page navigations with an offline fallback to `index.html`, and cache-first for YouTube artwork (max 250 images) and fonts. API calls, Firebase and the YouTube player are never cached by the worker. The worker also handles `push` (shows a notification unless the app is focused) and `notificationclick` (focuses the app and opens the chat).
- Offline playback works only for songs you downloaded (IndexedDB). Search, lyrics, YouTube playback and all Firebase features need a connection.

## Shortcuts

Keyboard (ignored while typing in a field or with Ctrl / Cmd / Alt held):

| Key | Action |
| --- | --- |
| `Space`, `K` | Play / pause (disabled until a song is selected) |
| `←`, `J` / `→`, `L` | Seek −10 s / +10 s |
| `↑` / `↓` | Volume +5 / −5 |
| `N` | Next song (disabled when there is no next song) |
| `P` | Previous song or restart (disabled until a song is selected) |
| `M` | Mute |
| `S` | Shuffle |
| `R` | Repeat |
| `Y` | Lyrics |
| `Z` | Full-screen lyrics (press again or `Esc` to close) |
| `A` | Toggle radio mode |
| `O` | Rooms |
| `B` | Leaderboard |
| `G` | Badges |
| `/` | Focus search |
| `?` | Show the shortcut list |
| `F` | Send a song to a friend |
| `T` | Share the current moment |
| `D` | Blend with the friend whose chat is open |
| `I` | Import a YouTube playlist |
| `H` | Like / unlike the current song |

The same state applies to the Media Session handlers (`previoustrack`, `play`, `pause`, `nexttrack`): they do nothing while no song is selected. PWA home-screen shortcuts are listed in [PWA and offline behaviour](#pwa-and-offline-behaviour).

## Internationalisation (i18n)

Languages: `az` (default), `en`, `ru`. The active language is stored in `localStorage.mu_lang`.

How it works:

- Core texts live in the `TX` table in `index.html` (`T(key)`, `TF(key, {param})`). Each module (`features.js`, `background.js`, `stats.js`, `plus.js`, `extras.js`, `music-universe-2026.js`, `social-plus.js`, `ui-dialogs.js`, `playback-nav.js`) keeps its own `az` / `en` / `ru` table.
- `refreshLanguageUI()` is the single entry point. It re-applies the core texts, re-renders the active page, re-renders open core modals and finally dispatches the `window` event **`mu:languagechange`**. Every module listens to it and updates its own DOM (labels, `title`, `aria-label`, placeholders, open modals). The app never reloads the page for a language change.
- `<html lang>`, the meta description, `og:*` / `twitter:*` tags and `Intl` formats follow the active language.
- Server messages are not shown as-is: API functions return a `code`, and the client maps it to `TX.<lang>.api_<code>` through `window.MU_API_MSG(json)`.
- Text passed to `MU_UI` and to `askConfirm` / `askCopy` can be a function (`() => T("key")`), so an open dialog is re-translated on language change.
- Legal pages: texts live in `scripts/legal/` and are compiled to HTML plus `legal-i18n.js`. They switch instantly, react to the `storage` event of other tabs and accept `?lang=az|en|ru`.

Add a new text:

1. Add the key to **all three** languages in the right table (same key, same `{param}` names).
2. Read it with `T("key")` / `TF("key", {…})` (core) or the module's `L("key")` / `tx("key")` **when rendering**, never once at start-up.
3. If the element is created once at start-up, update it in the module's `mu:languagechange` listener or re-render it from state.
4. Run `npm run check` (static consistency) and `npm run test:i18n` (live switching).

Add a new language (for example `tr`):

1. Add a `tr` table next to `az` / `en` / `ru` in `TX` and in every module table; add the language to the selector in `index.html` (`#ldrop` and the hamburger menu) and to the `LANG` validation.
2. Add `tr` to `scripts/legal/*.js`, to `MONTHS`, `UPDATED_LABEL` and `NAV` in `scripts/legal/common.js` and to `LANGS` and `DESC` in `scripts/build-legal.js`; run `node scripts/build-legal.js`.
3. Add `tr` to `LANGS` in `scripts/check-i18n.js`, `scripts/test-i18n-dom.js` and `scripts/test-legal.js`.
4. Extend the locale maps (`og:locale` in `applyLang()`, `locale()` in `music-universe-2026.js`).

## Legal pages

`terms.html`, `privacy.html`, `copyright.html` and `legal-i18n.js` are generated. Edit the sources:

| File | Content |
| --- | --- |
| `scripts/legal/common.js` | "Last updated" date (one value for all languages), contact e-mail |
| `scripts/legal/terms.js`, `privacy.js`, `copyright.js` | Page text in `az` / `en` / `ru` |

```bash
node scripts/build-legal.js          # regenerate
node scripts/build-legal.js --check  # exit 1 when generated files are out of date (part of npm run check)
```

The contact e-mail equals `ADMIN_EMAIL` in `index.html`; `npm run test:legal` fails when they differ. Update the date in `common.js` whenever the text changes. The pages contain no placeholders: if you add facts such as a company name or postal address, add them to the three source files and rebuild.

### Push troubleshooting
1. `/api/push?key=1` must return `{"ok":true,"publicKey":…}`. A `no_key` answer lists the missing settings in `missing` (names only) or a `reason` (`service_account_json`, `service_account_cert`).
2. In Settings turn **Push notifications** on. To check the chain without a friend, run `MU_PUSH.test()` in the browser console (it sends a test notification to your own devices, shown even when the app is focused).
   - "no subscription on the server": switch the toggle off and on again.
   - "push service rejected it": look at the Vercel function logs (`[push] test send failed: <status>`). `403` usually means the subscription was created with different VAPID keys: switch the toggle off and on again on that device.
3. Real notifications go **to the other person's devices**: the friend must be signed in on a device where they turned push on, and must have you as a friend (both directions). The app suppresses a notification when its window is focused. The browser console shows `[push] nobody was notified: …` after you send a message when the friend has no subscription.
4. After a deploy the new service worker takes over on the next page load; reload once or twice.
5. The **Reply** button inside a message notification takes typed text on Android Chrome. Desktop browsers show the button but without a text box: pressing it opens the chat. "Notify when friends listen" only reaches friends who switched it on in *their* Settings, and only while you share *Now playing* in Privacy.

## Tests and checks

| Command | What it does |
| --- | --- |
| `npm run check` | Syntax of all JS, JSON validity, unique HTML ids, service-worker shell paths and version, Vercel rewrites, API guards, i18n tables (`scripts/check-i18n.js`) and legal pages in sync (`build-legal --check`). |
| `npm test` | Runs all suites below (about two minutes). |
| `npm run test:radio` | Radio / related-song logic. |
| `npm run test:nav` | Previous / Play / Next buttons: disabled state, shortcuts, Media Session, immediate enabling (jsdom, fake YouTube player). |
| `npm run test:friends` | Friends list: every friend visible (no inner scroll box, profile without `uid`, unreadable profile), online-first sorting, filter box, no duplicate listeners, leaderboard and send picker include everyone. |
| `npm run test:chat` | Chat reply / delete / typing / seen / privacy switch / fallback when `chatMeta` is denied; room reactions (any member, throttling, fallback); push hooks on send. |
| `npm run test:lyrics` | Full-screen lyrics: LRC parsing, line highlighting by time, tap to seek, font size, Esc / `Z`, wake lock, plain-text fallback, language switch. |
| `npm run test:push` | `api/push.js` with mocked `firebase-admin` and `web-push` (auth, validation, friendship check, rate limit, payload, dead-subscription cleanup, CORS); client module with a fake service worker; `sw.js` push and click handlers in a sandbox. Real delivery through browser push services is **not** testable offline. |
| `npm run test:chess` | `chess-engine.js`: perft node counts for 6 reference positions (move generation incl. castling, en passant, promotion, pins), FEN/SAN/PGN, checkmate / stalemate / insufficient material / 50-move / threefold repetition, UCI replay, and the computer player (finds mates, takes hanging pieces, always legal) |
| `npm run test:features` | Reply from a push notification (signed token), chess / friend-listening push events (`api/push.js`), the service-worker reply action, and in jsdom: `chess.js` (vs computer, review, friend games through the database), `smart-playlists.js`, `mini-wrapped.js`, `quiz.js` |
| `npm run test:rules` | 174 allow / deny checks of the database rules with the Firebase rules simulator (`npm i --no-save targaryen`; the test prints SKIP without it): every operation the app really does, plus attacks (forged friendships, writing other users' data, cheating moves, reading other people's chess games, client access to server-only nodes) |
| `npm run test:legal` | Legal pages: generated files in sync, three languages, one date, no placeholders, facts versus code and rules, instant language switch, `storage` event, links from the app. |
| `npm run test:i18n` | Live language switching (az → en → ru → az) over 37 UI scenarios (pages, open modals, dialogs, chat, player) compared with a fresh load in each language; mixed-script detection; head metadata; locale-aware times; API codes. Takes about one minute. |

`npm run check` reports one failure when `firebase-config.js` is present in the working tree: *External Firebase file must remain separate*. This is expected because the file is supplied separately.

`scripts/check-i18n.js` fails on a key missing in one language, an empty value, different `{param}` sets, or an API `code` without a translation. It warns about values identical in `az` and `en` / `ru` and about text identical in all three languages at run time; intentional cases are listed in `scripts/i18n-allow.json`. `--strict` turns warnings into errors.

The tests run in jsdom with an in-memory Firebase and IndexedDB. They do not replace manual testing in real browsers (audio, lock-screen controls, video export, install prompt).

## Security and privacy notes

- Firebase rules decide access. Any signed-in user can read `users`, `stats`, `friends`, `rooms` and `collab`; only the two participants can read a DM room. The privacy toggles (now playing, statistics, online) are enforced by the app: they stop writing and remove the data, but the rules do not hide existing data from other signed-in users.
- Messages are not end-to-end encrypted. The app lets you delete only your own messages, but the rules technically let both chat participants write to the room.
- Push: `api/push.js` verifies the ID token, only notifies mutual friends, rate-limits, builds the title from the database (not from the client) and never forwards tokens. Notification text (sender name, first 120 characters) travels through the browser vendor's push service. Subscriptions are deleted when you switch push off, when the push service reports them expired, and on account deletion.
- `api/dl.js` answers only requests from the app's own origin and never stores audio; downloaded copies stay in the user's browser. Keep this feature consistent with YouTube's terms and local copyright law.
- `api/admin-vip.js` verifies a Firebase ID token and a fixed administrator UID before changing VIP fields; the rules stop users from changing their own VIP fields.
- The app's own code sets no cookies, has no analytics and loads no advertising scripts (`test:legal` checks the external script hosts). YouTube and Google / Firebase may use their own storage.
- Never commit `RAPIDAPI_KEY`, `YT_API_KEY` or `FIREBASE_SERVICE_ACCOUNT`; set them as Vercel environment variables.
- Report vulnerabilities to the contact e-mail shown in the Privacy Policy.

## Contributing

1. Create a branch and keep changes focused.
2. Do not break existing behaviour: shortcuts, Previous / Next logic (`playback-nav.js`), dialogs (`ui-dialogs.js`), the minutes counter (`MU_MINUTES`) and the Firebase data layout must stay compatible. If a new database field is needed, check it against the rules first and keep a fallback to the old format.
3. Every user-visible text goes into all three languages (see [i18n](#internationalisation-i18n)).
4. When you change or add a cached static file, add new files to `APP_SHELL` in `sw.js` and increase `VERSION`.
5. New script files need a `<script>` tag in `index.html`.
6. Run `npm run check` and `npm test` before opening a pull request and describe what you tested in a browser.
7. Keep the green-and-black visual style and avoid adding frameworks or a build step.

## License

No license file is included, so all rights are reserved by the author. Add a `LICENSE` file if you want to open-source the project.

Music and video content belongs to its rights holders; Music Universe does not host music files.
