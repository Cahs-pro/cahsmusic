# 🎵 Music Universe

**Music Universe** is a free, ad-free web app (PWA) for listening to music, creating playlists, and sharing them with friends. It can be installed on your phone and controlled from the notification panel.

🌐 Live demo: **https://cahsmusic.vercel.app**

## Features
- **Music playback:** a ready-made catalog, plus adding songs by pasting a YouTube link (using YouTube's embedded player)
- **Playlists, favorites, and listening history**
- **Friends and chat:** add friends, see what your friends are listening to, and view profile statistics (plays, minutes)
- **Audio features:** tempo (0.75x–1.5x), equalizer, crossfade, and sleep timer
- **Notification panel / lock screen:** play-pause, previous-next, and forward-back controls (Media Session API)
- **Share card** and a **"My most played"** summary image
- **Backup:** export and import playlists, favorites, and settings as a JSON file
- **"My Data" center:** export all your data, choose what friends can see (now playing, statistics, online status), and fully delete your account and data
- **Listen-together rooms:** friends listen to the same song at the same time (synced with Firebase Realtime Database), joined with a room code and invite link
- **Share from YouTube → open in the app:** with the PWA share_target, a link shared from YouTube plays directly in Music Universe
- **Personal listening report:** a chart of the last 7 days, listening by hour, top artists, and a day streak
- **Accessibility:** full keyboard control (?, Space, ←→, ↑↓, N, P, M, S, R, Y lyrics, A radio, O room, B leaderboard, G badges, plus F send song, T share moment, D Blend, I import YouTube playlist, H like), screen reader labels, and high-contrast and large-text modes
- **Lyrics:** the lyrics of the current song with one click from the player (LRCLIB)
- **Radio / smart mix:** when a song ends, a similar song plays automatically. Candidates come from YouTube's own Mix, the "up next" list and an artist search, are scored server-side, and are re-ranked in the browser with your own listening taste, artist variety and skip signals (see "Radio" below)
- **Room reactions:** floating emoji (❤️🔥👏😂🎉) while listening together
- **Weekly leaderboard:** this week's listening ranking among friends
- **Shared playlists:** invite friends with a link, and everyone can add songs
- **107 badges in 21 categories:** streak (🔥 2–365 days), listening (🎧 10–10000), weekly/daily records, artist/song variety, night and morning listening, friends, messages, rooms, reactions, playlists, likes, downloads, shares, account age, radio, lyrics, and shared playlists, shown on the profile with progress per category
- **Badge notifications:** a toast and a system notification (if permission is granted) when you earn a new badge
- **Enriched profile:** song/artist counts, streak, most active hour and day, first listening date, and earned badges
- **Friend streaks and taste match:** in the social section, each friend shows a 🔥 streak of consecutive chat days and a 🎧 percentage of shared music taste (respecting the friend's privacy settings)
- **PWA:** offline mode, installation, and 3 languages (AZ, EN, RU)

## Technologies
Vanilla JavaScript (no build step), Dexie (IndexedDB), Firebase Authentication and Realtime Database, YouTube IFrame Player API, Service Worker, Vercel Serverless Functions.

## Structure
```
index.html          main app (HTML + CSS + JS)
music-universe-2026.js  2026 search, Discover, New Year events and Wrapped
features.js         tempo, offline bar, export/import, share card, summary, song title cleanup
background.js       notification panel and background mode
stats.js            profile statistics
plus.js             "My Data" center, listening room, listening report, accessibility
extras.js           lyrics, radio, room reactions, leaderboard, shared playlists, badges
social-plus.js      send songs in chat, Blend playlists, YouTube playlist import, moment sharing
ui-dialogs.js       modern confirm / alert / copy dialogs (replace the browser alert, confirm and prompt)
playback-nav.js     back/forward history, playlist context and the Next button logic
api/lyrics.js       song lyrics (LRCLIB)
api/related.js      similar music candidates (radio mode)
api/search.js       YouTube music search (Data API key recommended)
api/yt-meta.js      YouTube video metadata
api/yt-playlist.js  public YouTube playlist reader for import (Data API key recommended)
api/admin-vip.js    admin VIP action (Firebase service account env var)
api/dl.js           MP3 link provider (RapidAPI key required)
NE-ETMELIYEM.md     Azerbaijani Vercel/Firebase deployment guide
scripts/verify-project.js  local syntax/structure/API guard checks
Firebase files      supplied separately; not included in the main archive
sw.js               service worker (PWA precache + runtime cache strategies)
manifest.json       PWA settings
api/dl.js           audio link for offline storage / streaming (optional)
api/yt-meta.js      song title and channel information
api/admin-vip.js    admin grants VIP status
terms.html · privacy.html · copyright.html   legal pages
```


## Privacy and legal
- [Terms of Use](https://cahsmusic.vercel.app/terms) · [Privacy Policy](https://cahsmusic.vercel.app/privacy) · [Copyright](https://cahsmusic.vercel.app/copyright)
- We do not store or distribute music files on our servers. Content is displayed through YouTube's player, and all rights belong to their owners.
- The service is free, with no ads and no payments.

## Contact
alahsukur120@gmail.com

© 2026 Music Universe

## Music Universe 2026 update

The optional 2026 experience is loaded from `music-universe-2026.js` and adds:
- YouTube-backed song search (submit song/artist queries with Enter; local recent-search suggestions appear while typing. YouTube links still open directly. Uses the official YouTube Data API when `YT_API_KEY` is configured; otherwise a conservative parser for YouTube's public results page).
- Ten cached Discover categories, lazy loading and pagination when the Data API provides a page token.
- A temporary New Year 2026/2027 event that automatically expires at 00:00 on 1 January 2027.
- Music Wrapped 2026 from locally available `MUreport` events, plus newly measured active player time stored in the local `MU2026` IndexedDB database.

### YouTube search configuration

For the best-supported search, set `YT_API_KEY` as a **Vercel server-side environment variable** (Production/Preview as needed). Never put this key in browser code. The official API path filters videos to YouTube's Music category (`categoryId=10`), supports page tokens, and caches responses. YouTube Data API search requests consume quota; the local and CDN caches reduce repeat calls. Without a key, a best-effort results-page parser is used and only keeps results with strong music/channel metadata signals; it may return fewer results and does not provide pagination. The fallback is not an official YouTube API guarantee and may stop working if YouTube changes its page structure.

The Popular category is ordered by YouTube view count where supported. It is **not** represented as an official global chart. Music genre is not inferred for Wrapped because the stored listening records do not contain a verified genre field.

### Wrapped data coverage and minutes

Wrapped filters events to local timestamps in calendar year 2026. It reads the existing `MUreport` play log and the `MU2026` measurements, and shows **minutes on every slide**:

- **Measured minutes:** from this update onward the app measures real player time per play (elapsed wall-clock time while a song is actually playing, so throttled background timers do not lose time).
- **Estimated minutes:** older plays have no stored duration. Their minutes are estimated with your own measured average per play (when at least 5 plays were measured), otherwise 3.5 minutes per play (the same convention the profile page uses). Estimated totals are always marked "estimated" and the breakdown "measured + estimated" is shown on the first slide.
- **Time on the site:** a separate daily counter in the `MU2026use` IndexedDB database. It counts time while the tab is visible and you have interacted in the last 5 minutes, or while music plays in the background. It starts with this update; the slide shows the date it has been measured since.

The legacy event log may itself be incomplete if it was seeded from the older, limited recent-history list. Data stays on the device; clearing browser site data removes it. `MU2026use` is included in the JSON backup, the "My Data" export and "delete all data". Music genre is not inferred because no verified genre field is stored.

The slides are drawn from one scene description (1080x1920) by two renderers: SVG on screen and canvas for the PNG export, so the shared image is identical to what you see. The service worker does not intercept CORS-mode requests to YouTube thumbnails, otherwise the cached opaque copy would make the PNG export lose the covers.

### Radio

`api/related.js` fetches three sources in parallel (YouTube Mix `list=RD<id>`, the watch-page "up next" list, a search for the same artist), rejects non-songs (mixes, compilations, covers, reactions, 1-hour loops, other uploads of the same song) and scores the rest: source rank, agreement between sources, same artist, script/language affinity and duration. `extras.js` then re-ranks with the listener's taste (last 180 days of plays, likes), avoids repeating songs and artists, uses the last three songs as context, penalises artists you skipped within 30 seconds, and chooses weighted-randomly among the best few instead of always the first. Without network it falls back to your likes and the built-in catalog. With radio on, "Next" at the end of the list continues the radio.

Run `npm run test:radio` for the offline tests (YouTube pages are faked). Live YouTube parsing cannot be verified offline: it depends on YouTube's page structure, like the existing search endpoint.

### Social extras (`social-plus.js`)

- **Send a song to a friend:** the 🎵 button in chat (or the send button in the player / ⋯ menu) opens a picker (now playing, liked, recent), friends, an optional note and "start at current time". The song is stored as an ordinary text message (`🎵 Title — Artist` + share link), so no Firebase schema or rules change is needed and older clients still see a readable link. Newer clients render it as a card with **Play** and **Playlist** buttons.
- **Blend:** the 🎧 button in a friend's chat builds a playlist from songs you both play (shown first) and your top songs alternating with theirs (`stats/{uid}/songs`). It respects the friend's "statistics" privacy switch and the free-plan playlist limit. You can play it or save it as a playlist.
- **YouTube playlist import:** *Playlists → Import YouTube playlist*, or paste a `youtube.com/playlist?list=…` link into the search box. `api/yt-playlist.js` reads up to 200 songs (Data API with `YT_API_KEY`; without a key the public page is parsed, usually the first ~100). Only public/unlisted lists work; auto Mixes (`RD…`), Liked (`LL`) and Watch later (`WL`) are rejected.
- **Moment sharing:** the ⏱ button shares `…/s/VIDEO_ID?s=83`; opening it starts the song at that second (`startAt` is passed to the YouTube player as `startSeconds`). Links without `?s=` behave exactly as before.

### Minutes and play counts: one source (the same as Wrapped)

Everything that shows minutes or a play count for **you** takes both numbers from `MU_MINUTES` (defined in `music-universe-2026.js`), which runs exactly the Wrapped calculation: measured player time, plus your own average listening time for older plays that were never measured. This applies to the profile card, the number published for friends (`users/{uid}/stats` → `plays`, `mins`), the weekly report, the weekly leaderboard (`weekPlays.plays`, `weekPlays.mins`) and the recap card. The profile therefore shows the same count and minutes as the Wrapped card, even if the cloud counter (`stats/{uid}/songs`) is higher because of other devices or older plays; that counter is still used for the per-song "top songs" list. A friend's profile shows the numbers that friend's own app published. Only when this device has no local plays does the app fall back to the cloud count × 3.5 min. If the database rules reject the new `mins` field in `weekPlays`, the app falls back to the old format automatically. Numbers use the same locale formatting everywhere.

### Dialogs (`ui-dialogs.js`)

`MU_UI.confirm / alert / copy` replace the browser's `confirm`, `alert` and `prompt`: deleting a downloaded song, a playlist or the history, and the "copy this link manually" fallback. Esc cancels, Enter confirms (focus starts on **Cancel** for destructive actions), Tab stays inside, and global shortcuts are paused while a dialog is open. If the file fails to load the old browser dialogs are used.

### Next button (`playback-nav.js`)

**Next** works only when there is something to go to: you are playing from a list (playlist, Liked Songs, Blend, Saved, History, shared playlist), the queue has songs, Radio is on, or you pressed **Previous** earlier (so there is a forward history). Otherwise the button is dimmed and does nothing, so a single song picked from search no longer jumps to an unrelated track. **Previous** now goes back to the song you actually played before (restarting the song when there is nothing to go back to). Next/Previous follow the order of the list you started from.

### App shortcuts

Long-pressing the installed app icon offers Discover, **Liked Songs** (`/?do=liked`), **Import YouTube playlist** (`/?do=import`) and **Friends** (`/?pg=social`). The `do` / `pg` parameters are removed from the address after use.

### Firebase files are supplied separately

The main project archive intentionally does not include Firebase configuration files. Copy the separately supplied `firebase-config.js` into the project root for Google sign-in and cloud features. If it is absent, cloud features remain disabled while the local music experience can still load.

The separate `database.rules.json` and `firebase.json` are only needed when updating Realtime Database Rules with the Firebase CLI. Place both files in the project root, review the rules against your app's data model, select the correct Firebase project, then run `firebase deploy --only database`. Alternatively, paste `database.rules.json` into Firebase Console → Realtime Database → Rules and Publish. These files do not deploy themselves.

### Verification notes

JavaScript syntax and JSON configuration are checked in the packaged project. Live YouTube requests, Firebase authentication/database writes, and Vercel deployment still need to be tested in the configured project. Official YouTube search requires the server-side `YT_API_KEY` environment variable in Vercel; this key is not included in the project archive.

### Service worker cache behavior

`sw.js` implements the PWA cache directly (no separate cache package is required):
- **Precache on install:** core HTML/JS/CSS-independent assets and icons are saved in the `mu-shell-v56` cache. The separately supplied `/firebase-config.js` is optional and is cached only when present.
- **Runtime cache:** same-origin static requests use stale-while-revalidate (`mu-runtime-v56`): cached content is returned immediately while a fresh response updates the cache.
- **Navigation:** pages use network-first; when offline, the worker returns the saved page or `/index.html`.
- **Images / fonts / CDN:** YouTube thumbnails, web fonts, and approved script CDNs use cache-first strategies with entry limits.
- **Not cached:** `/api/*`, Firebase/Google API traffic, YouTube player pages, video streams, and other live external requests remain network-only.
- **Updates:** cache names include `v56`; activating the new worker deletes older `mu-*` caches and claims open tabs.

To confirm it is active, open DevTools → Application → Service Workers and check that `/sw.js` is activated. Then open Application → Cache Storage and look for `mu-shell-v56`, `mu-runtime-v56`, `mu-images-v56`, `mu-fonts-v56`, and `mu-cdn-v56`. For a practical test, load the site once online, enable Offline in DevTools → Network, then reload the app. The app shell should load from cache; live search, Firebase sign-in/sync, and YouTube playback still need an internet connection.


