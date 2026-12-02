# Deploy the existing Cloudflare Workers site

The root `wrangler.jsonc` deploys the site assets and a Worker script for both the saved-feed endpoint and scheduled YouTube updates. Wrangler 4.45 or later can provision the `YOUTUBE_FEED` namespace on deployment if it is not already bound. The channel ID is declared in the config.

## Deploy from your Cloudflare dashboard

1. Open your existing Worker in **Workers & Pages**. Under **Settings → Build**, connect the GitHub repository if needed and select `main`.
2. Set the build command to `npm run build:cloudflare` and the deploy command to `npx wrangler@4 deploy --config wrangler.jsonc`. Leave the root directory at the repository root. The target in the config is `gospal-studio-website`. If the build reports a name mismatch, accept only a change to the `name` that matches your existing Worker's name.
3. Run a build. Once the Worker script and binding are deployed, open the Worker's **Settings → Variables and Secrets** and set `YOUTUBE_API_KEY` as a **Secret**. Use your existing Google Cloud YouTube Data API v3 key.
4. Once the scheduled Worker has populated the feed, check `/api/youtube-live` for `"status":"ok"`, then open `/#watch-live` and test both buttons.

## Deploy from the command line

If the existing Worker is not named `gospal-studio-website`, pass `--name YOUR_WORKER_NAME` to both Wrangler commands. Run from the repo root and enter the key only at the prompt.

```sh
npm ci
npm run build:cloudflare
npx wrangler@4 login
npx wrangler@4 deploy --config wrangler.jsonc
npx wrangler@4 secret put YOUTUBE_API_KEY --config wrangler.jsonc
```

Use one updater per feed. The site Worker initializes an empty feed on the next scheduled run, then runs hourly discovery and checks known video IDs every two minutes between discovery runs. Static paths are served as assets. A request to the feed endpoint reads KV and makes no YouTube request. The YouTube and Cloudflare free-plan quotas still apply.
