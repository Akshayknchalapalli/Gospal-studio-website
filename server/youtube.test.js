import assert from 'node:assert/strict';
import test from 'node:test';
import { getYouTubeEvents, readRoster, signRoster } from './youtube.js';

const channelId = 'UCabcdefghijklmnopqrstuv';
const settings = { channelId, featuredId: 'aaaaaaaaaaa', key: 'test-key' };

function entry(id, state, status = {}) {
  return {
    id,
    snippet: { channelId, title: id, liveBroadcastContent: state, thumbnails: {
      medium: { url: 'https://i.ytimg.com/vi/aaaaaaaaaaa/mqdefault.jpg' },
      maxres: { url: 'https://i.ytimg.com/vi/aaaaaaaaaaa/maxresdefault.jpg' },
    } },
    status: { privacyStatus: 'public', embeddable: true, ...status },
    liveStreamingDetails: {
      scheduledStartTime: '2026-12-03T10:00:00Z',
      ...(state !== 'upcoming' && { actualStartTime: '2026-12-03T10:02:00Z' }),
      ...(state === 'none' && { actualEndTime: '2026-12-03T11:00:00Z' }),
    },
  };
}

test('discovery looks for both live and upcoming broadcasts and verifies public playback', async () => {
  const filters = [];
  const events = await getYouTubeEvents(settings, 'discovery', async (url, options) => {
    assert.equal(url.searchParams.has('key'), false);
    assert.equal(options.headers['X-Goog-Api-Key'], settings.key);
    if (url.pathname.endsWith('/search')) {
      filters.push(url.searchParams.get('eventType'));
      const items = ['aaaaaaaaaaa', 'bbbbbbbbbbb', 'ccccccccccc', 'ddddddddddd'].map((videoId) => ({ id: { videoId } }));
      return Response.json({ items });
    }
    assert.equal(url.searchParams.get('id'), 'aaaaaaaaaaa,bbbbbbbbbbb,ccccccccccc,ddddddddddd');
    return Response.json({ items: [
      entry('aaaaaaaaaaa', 'upcoming'), entry('bbbbbbbbbbb', 'live'),
      entry('ccccccccccc', 'live', { privacyStatus: 'unlisted' }),
      entry('ddddddddddd', 'live', { embeddable: false }),
    ] });
  });
  assert.deepEqual(filters.sort(), ['live', 'upcoming']);
  assert.deepEqual(events.map(({ state }) => state), ['live', 'upcoming']);
  assert.equal(events[0].thumbnail, 'https://i.ytimg.com/vi/aaaaaaaaaaa/maxresdefault.jpg');
});

test('featured mode uses only video details and retains an ended stream as a replay', async () => {
  const events = await getYouTubeEvents(settings, 'featured', async (url) => {
    assert.equal(url.pathname, '/youtube/v3/videos');
    assert.equal(url.searchParams.get('id'), settings.featuredId);
    return Response.json({ items: [entry(settings.featuredId, 'none')] });
  });
  assert.equal(events[0]?.state, 'replay');
});

test('status requests accept only a current signed set for the configured channel', () => {
  const now = Date.UTC(2026, 11, 3, 10);
  const roster = signRoster(['aaaaaaaaaaa', 'bbbbbbbbbbb'], settings, now);
  assert.deepEqual(readRoster(roster, settings, now), ['aaaaaaaaaaa', 'bbbbbbbbbbb']);
  assert.equal(readRoster('A' + roster.slice(1), settings, now), null);
  assert.equal(readRoster(roster, { ...settings, channelId: 'other' }, now), null);
  assert.equal(readRoster(roster, settings, now + 4 * 60 * 60 * 1000), null);
});
