# Keep the existing Cloudflare Workers site

A static-only Worker has no script to receive bindings. This deployment adds a script with a saved-feed endpoint and scheduled YouTube updates. Other requests are served as static assets.

1. Create a Workers KV namespace and copy its ID. Prefer a dedicated namespace if another Worker is already updating a YouTube feed.
2. Copy `cloudflare/wrangler.site.example.toml` to `cloudflare/wrangler.site.toml`. Replace the name with the exact name shown on the existing Workers site, and replace the KV namespace ID. The config already has the studio's channel ID. Keep this config file untracked.
3. From the repo root, run `npm ci`, then `VITE_YOUTUBE_AUTO_DISCOVERY=true npm run build`. On PowerShell, use `$env:VITE_YOUTUBE_AUTO_DISCOVERY = 'true'` before `npm run build`. If you have an existing Cloudflare Git build for that Worker, pause it before the CLI deploy. To resume it, point its deploy command at this same Worker configuration and set its build variable. Otherwise an automatic static-only deployment can overwrite the script.
4. Run `npx wrangler login` and `npx wrangler deploy --config cloudflare/wrangler.site.toml`. Set the API key with `npx wrangler secret put YOUTUBE_API_KEY --config cloudflare/wrangler.site.toml`. Enter the key when prompted. The key is a Worker secret and is never compiled into the site.
5. Allow the first hourly discovery to run. On the existing site URL, open `/api/youtube-live` and confirm `status: ok`, then open `/#watch-live`. The buttons read the shared feed. Only the scheduled Worker calls YouTube.

Use one updater for this feed. The site Worker already runs the hourly discovery and the two-minute status checks, so it needs no separate feed Worker or Pages project. Keep the Google API key restricted to YouTube Data API v3. YouTube discovery and Cloudflare Workers/KV quotas still apply.
