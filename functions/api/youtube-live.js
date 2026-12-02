import { feedKey, publicFeed } from '../../cloudflare/feed.js';

export async function onRequestGet({ env }) {
  let feed;
  try {
    feed = publicFeed(await env.YOUTUBE_FEED.get(feedKey, 'json'));
  } catch {
    feed = publicFeed(null);
  }

  return Response.json(feed, {
    status: feed.status === 'ok' ? 200 : 503,
    headers: { 'Cache-Control': feed.status === 'ok' ? 'public, max-age=60' : 'no-store' },
  });
}
