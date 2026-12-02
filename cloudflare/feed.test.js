import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.js';
import { onRequestGet } from '../functions/api/youtube-live.js';
import { discoveryCron, feedKey, statusCron } from './feed.js';

test('scheduled updates share one feed and reader requests never contact YouTube', async (t) => {
  const storage = new Map();
  let live = false;
  const calls = [];
  const channelId = 'UCabcdefghijklmnopqrstuv';
  const env = {
    YOUTUBE_CHANNEL_ID: channelId,
    YOUTUBE_API_KEY: 'test-key',
    YOUTUBE_FEED: {
      async get(key) { return storage.get(key); },
      async put(key, value) { storage.set(key, JSON.parse(value)); },
    },
  };
  t.mock.method(globalThis, 'fetch', async (url) => {
    calls.push(url.pathname);
    if (url.pathname.endsWith('/search')) return Response.json({ items: [{ id: { videoId: 'aaaaaaaaaaa' } }] });
    return Response.json({ items: [{
      id: 'aaaaaaaaaaa',
      snippet: { channelId, title: 'Test event', liveBroadcastContent: live ? 'live' : 'upcoming' },
      status: { privacyStatus: 'public', embeddable: true },
      liveStreamingDetails: { scheduledStartTime: '2026-12-03T10:00:00Z', ...(live && { actualStartTime: '2026-12-03T10:01:00Z' }) },
    }] });
  });
  const empty = await onRequestGet({ env });
  assert.equal(empty.status, 503);
  assert.deepEqual(await empty.json(), { status: 'unavailable', channelId, events: [] });
  const scheduledTime = Date.now() - 120_000;
  await worker.scheduled({ cron: statusCron, scheduledTime }, env);
  const upcoming = await (await onRequestGet({ env })).json();
  assert.equal(upcoming.events[0].state, 'upcoming');
  assert.equal(upcoming.roster, undefined);
  assert.deepEqual(calls.map((path) => path.split('/').at(-1)), ['search', 'search', 'videos']);
  live = true;
  await worker.scheduled({ cron: statusCron, scheduledTime: scheduledTime + 120_000 }, env);
  assert.equal((await (await onRequestGet({ env })).json()).events[0].state, 'live');
  assert.equal((await onRequestGet({ env })).status, 200);
  const changedChannel = 'UCzyxwvutsrqponmlkjihgfe';
  const changed = await onRequestGet({ env: { ...env, YOUTUBE_CHANNEL_ID: changedChannel } });
  assert.equal(changed.status, 503);
  assert.deepEqual(await changed.json(), { status: 'unavailable', channelId: changedChannel, events: [] });
  assert.equal(calls.length, 4);
  storage.get(feedKey).updatedAt -= 16 * 60_000;
  assert.equal((await onRequestGet({ env })).status, 503);
});

test('the site Worker serves the saved feed and delegates assets', async () => {
  const { default: site } = await import('./site-worker.js');
  const env = {
    ASSETS: { fetch: () => new Response('static asset') },
    YOUTUBE_FEED: { get: async () => ({ channelId: 'test-channel', updatedAt: Date.now(), events: [] }) },
  };
  assert.equal(await (await site.fetch(new Request('https://test.example/'), env)).text(), 'static asset');
  const feed = await site.fetch(new Request('https://test.example/api/youtube-live'), env);
  assert.deepEqual(await feed.json(), { status: 'ok', channelId: 'test-channel', events: [] });
  const rejected = await site.fetch(new Request('https://test.example/api/youtube-live', { method: 'POST' }), env);
  assert.equal(rejected.status, 405);
});

test('a failed discovery does not spend the quota again on every startup tick', async (t) => {
  const storage = new Map();
  const env = {
    YOUTUBE_CHANNEL_ID: 'UCabcdefghijklmnopqrstuv',
    YOUTUBE_API_KEY: 'test-key',
    YOUTUBE_FEED: {
      async get(key) { return storage.get(key); },
      async put(key, value) { storage.set(key, JSON.parse(value)); },
    },
  };
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 403 }));
  const scheduledTime = Date.UTC(2026, 11, 2, 16, 2);
  await assert.rejects(worker.scheduled({ cron: statusCron, scheduledTime }, env), /YouTube API status 403/);
  await worker.scheduled({ cron: statusCron, scheduledTime: scheduledTime + 120_000 }, env);
  assert.equal(fetch.mock.callCount(), 2);
  await assert.rejects(worker.scheduled({ cron: discoveryCron, scheduledTime: Date.UTC(2026, 11, 2, 17) }, env));
  assert.equal(fetch.mock.callCount(), 4);
});
