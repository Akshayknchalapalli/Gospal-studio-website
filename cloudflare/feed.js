export const feedKey = 'youtube-broadcasts';
export const discoveryCron = '0 * * * *';
export const statusCron = '2-58/2 * * * *';

export function publicFeed(snapshot, now = Date.now()) {
  if (!snapshot || now - snapshot.updatedAt > 15 * 60 * 1000) {
    return { status: 'unavailable', events: [] };
  }
  return { status: 'ok', channelId: snapshot.channelId, events: snapshot.events };
}

export async function readFeedResponse(env) {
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
