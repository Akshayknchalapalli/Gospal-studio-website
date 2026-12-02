# Cloudflare Pages Watch Live setup

Use branch `feature/cloudflare-watch-live` to test with a Cloudflare Pages preview. Existing Vercel deployments continue using the Vercel handler.

1. In Cloudflare, create a Workers KV namespace named `suresh-youtube-feed`.
2. Copy `cloudflare/wrangler.example.toml` to `cloudflare/wrangler.toml` and replace the namespace ID with the one Cloudflare assigned. Run `npx wrangler login`, then `npx wrangler deploy --config cloudflare/wrangler.toml` from the repo root. Set the key with `npx wrangler secret put YOUTUBE_API_KEY --config cloudflare/wrangler.toml`. In the Worker’s settings, add `YOUTUBE_CHANNEL_ID` as a runtime text variable. You can also add the API key there as a Secret. The Pages project does not need the key. If deploying a second Worker for testing, use a separate KV namespace to avoid running competing schedules.
3. Connect the repo to Pages with `npm run build` and output directory `dist`. In the Pages environment for the deployment you are testing, bind that KV namespace as `YOUTUBE_FEED` and set the build variable `VITE_YOUTUBE_AUTO_DISCOVERY=true`. A branch preview uses the Preview settings and the production branch uses Production settings. Redeploy after binding KV and setting the variable.
4. Allow for Cron Trigger propagation and the first scheduled update. Request `/api/youtube-live` on the Pages URL and confirm `status: ok`. Open Watch Live and verify both buttons. The first click reads the shared list and switching filters reuses it. YouTube playback is embedded separately. If the feed is temporarily unavailable, the site retains a link to the YouTube channel.

The Worker searches YouTube once an hour for upcoming and live broadcasts, using up to 48 searches for a fully running day under normal scheduling. Every two minutes between searches, it checks known video IDs in one batch if there are events to track. The Pages Function only reads KV. The data endpoint returns no roster, so it does not trigger a second browser request for status. The daily YouTube and Cloudflare free-plan quotas still apply. Static website traffic does not invoke Pages Functions, as the routing file scopes functions to the feed API.

The hourly refresh can delay discovery of a newly scheduled event. A direct YouTube link is useful during that window. Verify the test deployment before switching DNS.
