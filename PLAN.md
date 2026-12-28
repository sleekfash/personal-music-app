# Implementation notes

## Premium feature batch — status

This batch added the ranked premium items from the plan and was verified against the running dev server at `http://localhost:3000`.

### Verified
- Build passes: `npm run build` completes with compiled successfully and no type errors.
- Dev returns HTTP 200 on `/` after restart.
- Catalog API: `/api/catalog` returns 200 with 13 songs, 5 albums, 3 artists.
- Search API: `/api/search?q=mira` returns 5 songs and 1 artist; `/api/search?q=lumen` returns 5 songs, 1 artist, 2 albums; `/api/search?q=ocean` returns 2 songs and 1 album; `/api/search?genre=Lo-fi` returns 3 songs; `/api/search?genre=Electronic` returns 3 songs; `/api/search?genre=Chill` returns 2 songs.
- Pages return 200: `/albums/al-city-walk`, `/albums/al-night-sky`, `/artists/ar-mira-vale`, `/library`, `/upload`, `/offline`.
- Static assets: `/manifest.webmanifest` and `/sw.js` return 200.
- Monitoring: POST `/api/events` returns 204 and appends to `storage/events.log`.

### Deployment gates — verified on the standalone production build

These checks ran on the local standalone build (`NEXT_OUTPUT=standalone npm run build`, `node server.js`) with `STORAGE_DIR=/tmp/music-verify`, in the cloud browser.

- **Browser playback smoke test: PASS.** Clicked "Play City Walk by The Slow Hours". The `<audio>` element played `/audio/city-walk.wav`. `paused=false`, `currentTime=2.25s` of 8s, `readyState=4`, no error.
- **End-to-end upload flow: PASS.** The upload form sent JSON before, but `/api/upload` expects multipart form data. Fixed in `components/upload/UploadForm.tsx` (commit `3dfba4d`). After the fix, uploaded `public/audio/city-walk.wav` with title "Gate Upload Song". `POST /api/upload` returned 201 and the browser went to the new album page `/albums/al-gate-album-0819e8`. A Range request to the uploaded file returned 206 with `Content-Range: bytes 0-1023/352844` and `Accept-Ranges: bytes`. The uploaded song played (`currentTime=1.83s`, `duration=8s`, `readyState=4`). `db.json`, `events.log`, and the audio file were written to `STORAGE_DIR`.
- **PWA offline behavior: PASS.** The service worker registered and activated, and it controls the page. Cache `music-shell-v1` holds `/offline`, `/manifest.webmanifest`, and both icons. Cache `music-covers-v1` is also filled. Offline `/` and `/search` returned the `/offline` shell ("You are offline"). The manifest returned 200 with `display: standalone` and `start_url: /`. The 192 and 512 icons returned 200.

### Not yet verified
- **PWA install prompt: needs a real browser.** The "Install app" button did not appear in the cloud browser, so `beforeinstallprompt` did not fire. Check it in a real browser.
