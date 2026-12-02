import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.js';
import { onRequestGet } from '../functions/api/youtube-live.js';
import { discoveryCron, feedKey, statusCron } from './feed.js';

test('scheduled updates share one feed and reader requests never contact YouTube', async (t) => {
  let snapshot;
  let live = false;
  const calls = [];
  const channelId = 'UCabcdefghijklmnopqrstuv';
  const env = {
    YOUTUBE_CHANNEL_ID: channelId,
    YOUTUBE_API_KEY: 'test-key',
    YOUTUBE_FEED: {
      async get(key) { assert.equal(key, feedKey); return snapshot; },
      async put(key, value) { assert.equal(key, feedKey); snapshot = JSON.parse(value); },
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
  assert.equal((await onRequestGet({ env })).status, 503);
  const scheduledTime = Date.now() - 120_000;
  await worker.scheduled({ cron: discoveryCron, scheduledTime }, env);
  const upcoming = await (await onRequestGet({ env })).json();
  assert.equal(upcoming.events[0].state, 'upcoming');
  assert.equal(upcoming.roster, undefined);
  assert.deepEqual(calls.map((path) => path.split('/').at(-1)), ['search', 'search', 'videos']);
  live = true;
  await worker.scheduled({ cron: statusCron, scheduledTime: scheduledTime + 120_000 }, env);
  assert.equal((await (await onRequestGet({ env })).json()).events[0].state, 'live');
  assert.equal((await onRequestGet({ env })).status, 200);
  assert.equal(calls.length, 4);
  snapshot.updatedAt -= 16 * 60_000;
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
