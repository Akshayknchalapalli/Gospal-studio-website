# Watch Live setup

## Pinned stream without an API key

The preview uses a real YouTube event from the studio’s channel. Edit `youtubeChannel.broadcasts` in `src/content.js` to add or replace an event. Enter its public video ID, title and optional event date, then deploy. The page embeds YouTube directly. The date is shown as supplied, and the YouTube player determines playback availability.

Pinned broadcasts work without a YouTube Data API key or a server request from the website. Set `VITE_YOUTUBE_AUTO_DISCOVERY=true` when you want automatic discovery in addition to pinned broadcasts. The channel’s YouTube Streams tab is always linked.

## YouTube Studio

1. Verify the official channel and enable live streaming. Allow up to 24 hours for first-time activation. Confirm the channel has no active streaming restrictions.
2. Open YouTube Studio → Create → Go live → Manage → Schedule stream. Choose a title, start time and thumbnail. Set visibility to Public, select the correct audience setting and enable Allow embedding.
3. Copy the public watch URL and verify playback on the deployed website using one test event. For an encoder such as OBS, enter the stream key only in the encoder. Start the encoder, then confirm Go Live in YouTube Studio unless auto-start was explicitly enabled.
4. Keep the stream public and embeddable if a public replay is wanted. Playback may take time to become available after the event.

## Vercel Preview environment for optional automatic discovery

- `YOUTUBE_CHANNEL_ID` — The official channel ID starting with UC. Do not use the channel handle for this variable.
- `YOUTUBE_API_KEY` — Enable YouTube Data API v3 in Google Cloud and create a key restricted to that API. Save it directly in Vercel, scoped to Preview and this branch for testing. Redeploy the preview after setting variables. The key stays on the server. No channel OAuth or stream key is required for public discovery.
- `YOUTUBE_FEATURED_VIDEO_ID` — Optional 11-character video ID from the scheduled public watch URL. Set it before deploying for a time-sensitive broadcast. The function verifies the video belongs to the configured channel.

The automatic feed finds upcoming and active public, embeddable broadcasts. It uses two searches per discovery cache miss. A 45-minute cadence is about 64 searches per day for a single continuously active cache. Edge caches can fill separately across locations or deployments, so review actual Google Cloud usage before shortening the interval.

Once the feed finds events, it returns a signed list of those video IDs. The website uses it to batch status checks when a visitor first checks the live list or selects Refresh streams. The roster response is cached for two minutes. Each cache miss uses one video-details unit and zero search calls. An opened broadcast stays selected when a manual refresh updates its status. A completed stream can remain visible as a replay while the current set is tracked. Discovery does not search the full replay archive.

Enable `VITE_YOUTUBE_AUTO_DISCOVERY=true` to enable discovery. The browser requests the feed only when a visitor selects Show scheduled streams or Show live streams. Switching views reuses the discovered list. The first live view can check those known IDs for their latest status. A successful empty API feed displays an empty schedule. The independently configured preview stream remains available if discovery is disabled or unavailable. Playback goes directly through YouTube.

## Verification

Run `npm run build` and `node --test server/youtube.test.js`. Test the deployed preview with a public sample broadcast through Upcoming, Live and Replay. Confirm playback on mobile and desktop, the YouTube fallback link, and the no-broadcast page state. Keep the existing production deployment in place until the preview is approved.

- [Schedule a stream in YouTube Studio](https://support.google.com/youtube/answer/2907883)
- [YouTube embedding settings](https://support.google.com/youtube/answer/171780)
- [YouTube Data API setup and quota](https://developers.google.com/youtube/data/getting-started)
