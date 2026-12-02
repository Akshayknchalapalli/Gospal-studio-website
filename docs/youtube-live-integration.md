# Watch Live on Suresh Live Medias

The existing React and Vite site stays on Vercel. YouTube hosts the livestream, player and replays. The site needs neither its own video storage nor an always-on server. A small Vercel Function can identify the current public broadcast without exposing the YouTube Data API key.

## Recommended rollout

1. Add a **Watch Live** navigation link and a dedicated page or section with a responsive, click-to-load YouTube player. Use a lightweight poster before loading the player. Keep **Watch on YouTube** available even if the embed fails. Continue to link to the site's existing event films.
2. Start with one configured YouTube channel ID. Resolve the official channel URL before implementation. Have the owner confirm an embeddable public test broadcast. Use the actual video ID in the official embed.
3. Add `GET /api/youtube/live` as a Vercel Function. Configure `YOUTUBE_CHANNEL_ID` and `YOUTUBE_API_KEY` in the Vercel environment, with the API key restricted to YouTube Data API v3 and read only by the function. Keep it out of the frontend bundle, Git and logs. Public broadcast discovery does not need a channel-owner OAuth login.
4. Discover public broadcasts using `search.list` with `channelId`, `type=video`, `eventType=live` and `videoEmbeddable=true`. Batch any candidate IDs via `videos.list` and verify the channel, visibility, embeddability and live state. Use the configured event first when present. Otherwise display the latest confirmed active broadcast and let viewers choose if more than one eligible broadcast is live.
5. For scheduled events, support an optional `YOUTUBE_FEATURED_VIDEO_ID` in Vercel. The operator can enter the scheduled YouTube video ID and deploy in advance. Check it via the lower-cost `videos.list` endpoint so a scheduled event can show its start time, switch to Live as soon as it is confirmed on a subsequent refresh, and transition to a replay when YouTube makes it playable. An unset, invalid or ended featured ID leaves the manual channel link and automatic live discovery available.

## Page and API behavior

- Return only public display fields for this channel, including the video ID, title, stream state and scheduled start time when available. The API accepts no visitor-provided channel IDs or URLs. Build embed and watch URLs from validated YouTube IDs.
- Show **Live now** only after YouTube confirms playback is live. Distinguish upcoming, live, replay, offline and unavailable states. For offline, link to the channel and existing event films. For API errors or unplayable embeds, keep the direct YouTube link. Treat missing/stale live confirmation as unknown and avoid presenting playback failures as proof the channel is offline.
- Use a fixed URL and cache positive and empty discovery responses. Start with a 30-minute discovery TTL and a 1–2-minute featured-video TTL. Refresh only while the Watch Live view is visible. Handle timeouts and quota errors with backoff and short-lived or uncached errors. Google currently lists 100 `search.list` calls per day by default in a separate quota bucket. A single 30-minute refresh stream would make up to about 48 calls daily, but Vercel CDN cache misses can differ by region and environment. Check actual quota and cache behavior with production traffic before shortening the TTL. If hit rates are poor, coordinate a single shared refresh before increasing frequency.
- Automatic discovery is best effort because YouTube search indexing and caching can delay transitions. Use the scheduled ID for time-sensitive events. Replays appear only when an embeddable recording is available. Keep an accessible titled iframe with fullscreen support and a valid referrer. Prevent automatic playback.

## Acceptance checks

- Test a real scheduled broadcast in Vercel Preview, from upcoming through live, end and replay. Confirm the public YouTube URL and in-page playback on desktop and mobile.
- Test unknown IDs, no broadcast, multiple live broadcasts, disabled embedding, private or removed content, API timeouts and quota errors. Confirm that fallback links work. Verify that public discovery does not expose private or unlisted events.
- Verify the API key is absent from responses, browser network calls to Google Data API and compiled assets. Confirm caching of offline responses, request counts under concurrent traffic and usable navigation during an outage.
- Confirm the public channel URL, whether one or more channels are required, and who will pin scheduled events before production release.

## References

- [YouTube embed documentation](https://support.google.com/youtube/answer/171780)
- [YouTube Data API search](https://developers.google.com/youtube/data/reference/rest/v3/search/list)
- [YouTube video details](https://developers.google.com/youtube/data/reference/rest/v3/videos/list)
- [YouTube API quotas](https://developers.google.com/youtube/data/determine_quota_cost)
- [Vercel Functions](https://vercel.com/docs/functions)
- [Vercel CDN caching](https://vercel.com/docs/caching/cdn-cache)
