# AJT — Music & Video Streaming MVP

A full-stack React + Express + Supabase (Postgres) streaming app with separate admin login, user signup/login, media management,
HTTP Range streaming, playlists, likes, history, search, and a responsive dark UI.

## Requirements
- Node.js 20+
- A free Supabase project (Postgres database)

## Setup

### 1. Configure the server
```bash
cd server
cp .env.example .env
```
Edit `.env` and set your own strong `ADMIN_USERNAME` and `ADMIN_PASSWORD`, a long random `JWT_SECRET`,
and `DATABASE_URL`. Do not commit `.env`.

**Supabase setup**
1. Create a project at supabase.com and note the database password.
2. Dashboard, Connect, copy the **Session pooler** connection string (works over IPv4) into `DATABASE_URL`
   and replace `[YOUR-PASSWORD]`. Do not add `?sslmode=...`.
3. Create the tables: open **SQL Editor**, paste `server/sql/schema.sql`, Run. (Or run `npm run db:init` in `server`.)

The server talks to Postgres directly with the database password, so the Supabase service-role key is not used.
Row Level Security is enabled on all tables with no policies, so Supabase's public API cannot read them.

### 2. Install and run the server
```bash
npm install
npm run dev
```
The server runs at `http://localhost:5000`. On startup it creates the admin account if absent.

### 3. Install and run the client (new terminal)
```bash
cd client
npm install
npm run dev
```
Open `http://localhost:5173`.

## Routes
- `/signup`, `/login`, `/admin/login`
- `/` Home, `/music`, `/videos`, `/search`, `/library`, `/profile`
- `/admin` Dashboard, `/admin/songs`, `/admin/videos`, `/admin/users`

## YouTube videos (admin)
- Get a YouTube Data API v3 key in Google Cloud and set `YOUTUBE_API_KEY` in `server/.env` (server-side only).
- Admin panel, Videos tab, "YouTube link": paste a link; title, channel, thumbnail and duration are fetched automatically.
- Videos play through the official YouTube embed player. Nothing is downloaded or re-hosted.
- Videos whose owner disabled embedding are rejected when you add them.
- Search page: typing 3+ characters also searches YouTube (needs `YOUTUBE_API_KEY`); clicking a result plays it in the embed player.
  Each YouTube search costs 100 of the default 10,000 daily API quota units, so results are cached for 10 minutes and limited to 20 searches/minute per IP.

## My files (play songs and videos stored on the device)
- Open **My files** in the menu, tap **Add songs & videos** (or **Add folder** on a computer) and pick files from the device. Music plays in the bottom player (next, shuffle, repeat, seek), videos open a full video page.
- Files are copied into the browser's own storage (IndexedDB) on that device, so they keep working offline. **Nothing is uploaded to the server**, and no account is needed. Removing an item only removes the copy inside AJT.
- Formats depend on the browser: MP3, M4A/AAC, WAV, OGG, FLAC, MP4 (H.264) and WebM work. Some MKV/AVI files cannot be played and show "Can't play this file".
- Local files do not use likes, playlists or recommendations (those need the server).

## Android app
1. **Install from Chrome (easiest, no APK)**: deploy the site (see Deploying), open it in Chrome on the phone, tap the **Install app** button in the top bar (or Chrome menu, Install app / Add to Home screen). It opens full screen with the AJT icon and My files works offline.
2. **APK file**: go to pwabuilder.com, enter your site address, then Package for Android and download the APK (sideload it, or use the bundle for Google Play). PWABuilder also shows an `assetlinks.json`; save it as `client/public/.well-known/assetlinks.json` and deploy again so the app opens without the browser address bar.
3. Advanced (native features, own Android Studio build): wrap the site with Capacitor (`npm i @capacitor/core @capacitor/cli @capacitor/android`, `npx cap init AJT com.ajt.app --web-dir dist`, set `server.url` in `capacitor.config.json` to your site address, `npx cap add android`, `npx cap open android`).
- The site is a PWA: `public/manifest.webmanifest`, icons `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, and `public/sw.js` (caches the app files only, never `/api` or uploaded media).

## AJT features (search, Tamil feed, theme)
- **Name and theme**: the app is called AJT, with a red theme. Colours live in `client/tailwind.config.js` (`brand`) and `client/src/index.css`. Pictures are in `client/public/` (`logo.svg`, `favicon.svg`, `hero.svg` for the home banner, `auth-bg.svg` for login). Replace them with your own images using the same file names, or edit the `<img src>` in `App.jsx` for a `.jpg`/`.png`.
- **Search history and suggestions**: click the search box to see your recent searches (remove one with the x, or Clear all). While typing you get suggestions: your history first, then YouTube autocomplete (public suggest endpoint, no quota; if it is unreachable, built-in Tamil ideas are used). History is kept in the browser, separately for guests and each account. Results page shows "Related searches" (channels from the results).
- **Home suggestions**: "Because you searched ..." rows are built from the results saved by your recent searches, so they cost no YouTube quota.
- **Auto load**: scrolling loads more by itself on search results, the Tamil feeds on Home and the "Up next" list. Extra YouTube pages load automatically up to 3 pages per search (each costs 100 quota units); there is always a Show more button too.
- **Tamil Nadu trending**: YouTube's API has no state-level trending, so the server builds it as Tamil-language music, India region, most viewed in the last 30 days, plus all-time Tamil hits. Only real songs (1.5 to 13 min), embeddable, with Tamil title/channel/language. Cached 6 hours and shared by all visitors (about 2 searches per refresh).
- **Up next**: on every watch page it shows Tamil songs only, most similar (same channel, title words) first, more as you scroll. Own videos also get a "More on AJT" list.

## Admin login not working?
- Use the admin page: `/admin/login` (normal `/login` rejects the admin account).
- `ADMIN_USERNAME` / `ADMIN_PASSWORD` in `server/.env` are only used the first time the server starts, when no admin exists. If you change them later, run `npm run admin:reset` in the `server` folder, then restart the server.
- On start the server prints `Admin login ready: <username>` when `.env` matches the database, or a WARNING telling you what does not match.
- After 10 failed logins from one address the login is blocked for 15 minutes (the page now says so). Wait, or restart the server.
- If the page says "Cannot reach the server", the server is not running or the address in the client is wrong.

## Deploying (Netlify website + Render backend + Supabase database)
Netlify only hosts static files, so the Express server must run somewhere else (Render here). The website forwards `/api` and `/uploads` to the backend, so login cookies stay on the website's own address.
1. **Backend on Render**: push the project to GitHub, then Render, New, Web Service. Root directory = the folder that contains `server/package.json`'s `server` folder, Build `npm install`, Start `npm start`.
   Environment variables: `DATABASE_URL`, `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `YOUTUBE_API_KEY`, `NODE_ENV=production`, `COOKIE_SECURE=true`, `TRUST_PROXY=2`, `CLIENT_ORIGIN=https://YOUR-SITE.netlify.app`.
   Check `https://YOUR-BACKEND.onrender.com/api/health` shows `{"ok":true}`. The free plan sleeps after idle time, so the first request can take about a minute.
2. **Website on Netlify**: open `client/public/_redirects` and replace `YOUR-BACKEND.onrender.com` with your Render address. Then in `client` run `npm install` and `npm run build`.
   Drag the **`client/dist` folder** (the one that has `index.html` directly inside) onto Netlify, Projects, Add new project, Deploy manually. Do not drop the whole project or `client/src`.
3. Open the Netlify address: Home must load without login. Test signup, login and `/admin/login`.
- Uploaded audio/video files are stored on the server disk, and Render's free disk is wiped on every deploy/restart. Use YouTube links, or move files to Supabase Storage, before relying on uploads in production.

## Login is optional (guest mode)
- Without an account anyone can open the site and watch videos, play music, search (library + YouTube) and see trending and popular feeds.
- An account (signup/login) is only needed to like, save playlists, use the Library, keep history and get a personalised feed.
  When a guest taps Like or Save, they are sent to the login page and come back to the same page afterwards.
- Admin pages always need the admin login.
- Search results: one YouTube search call fetches up to 50 results (same 100 quota units as 12). The page shows 20 and "Show more" reveals the rest for free; when they run out it loads the next YouTube page (costs another search).
- Because search is public, uncached YouTube searches are capped per day (`YOUTUBE_SEARCH_DAILY_LIMIT`, default 80) so visitors cannot use up the free API quota.
  Guest views are counted once per minute per visitor and item.

## Recommendations (YouTube-style feed)
- Home feed rows: Recommended for you, Music for you, Videos for you, Trending, Play again, plus trending music from YouTube (India by default, set `YOUTUBE_REGION` to change).
- Watch pages show an "Up next" list. When a song queue ends, similar songs keep playing automatically.
- How it learns: it builds a taste profile from what you play (recent plays count more), like (counts 3x) and watch on YouTube.
  Items are scored by matching artist/channel, genre, category, album and title words, plus popularity and freshness, then varied so one artist does not fill the page.
  New users get popular + fresh items. Fill in artist, genre and category when uploading, because the recommender depends on them.
- Views are counted once per minute per user per item. YouTube trending uses 1 quota unit and is cached for 30 minutes.
- Upgrading an existing database: run `server/sql/schema.sql` again in the Supabase SQL Editor (safe to re-run, it adds the `yt_history` table).

## Notes
- v1 stores uploads under `server/uploads`. Back up this folder.
- Audio/video files are streamed with HTTP Range support (206 responses).
- For production, use HTTPS, set `COOKIE_SECURE=true`, configure a strict `CLIENT_ORIGIN`,
  use the Supabase database, object storage (S3/Cloudinary), and a reverse proxy/CDN.
- The local upload directory is suitable for development/small deployments, not horizontally
  scaled production. For multiple server instances, move media to shared object storage.
- `remember me` controls cookie lifetime. Access tokens are kept only in HTTP-only cookies.
- This is an MVP foundation; add moderation, malware scanning, quotas, transcoding, backups,
  observability and automated tests before public deployment.

## Development
Both apps have their own `npm run dev` command. The API allows credentials from the configured
client origin only.
