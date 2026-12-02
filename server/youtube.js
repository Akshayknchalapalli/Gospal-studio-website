import { createHmac, timingSafeEqual } from 'node:crypto';

const videoIdPattern = /^[\w-]{11}$/;
const channelIdPattern = /^UC[\w-]{22}$/;

export function youtubeSettings(env) {
  return {
    channelId: channelIdPattern.test(env.YOUTUBE_CHANNEL_ID || '') ? env.YOUTUBE_CHANNEL_ID : '',
    featuredId: videoIdPattern.test(env.YOUTUBE_FEATURED_VIDEO_ID || '') ? env.YOUTUBE_FEATURED_VIDEO_ID : '',
    key: env.YOUTUBE_API_KEY,
    preview: env.VERCEL_ENV === 'preview',
  };
}

async function youtube(resource, params, key, fetcher) {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${resource}`);
  url.search = new URLSearchParams(params);
  const response = await fetcher(url, {
    headers: { 'X-Goog-Api-Key': key },
    signal: AbortSignal.timeout(4500),
  });
  if (!response.ok) throw new Error(`YouTube API status ${response.status}`);
  const body = await response.json();
  if (!Array.isArray(body.items)) throw new Error('Unexpected YouTube API response');
  return body.items;
}

function toEvent(video, channelId) {
  const { id, snippet, status, liveStreamingDetails: timing } = video;
  if (!videoIdPattern.test(id || '') || snippet?.channelId !== channelId ||
      status?.privacyStatus !== 'public' || !status.embeddable || !timing) return null;

  let state;
  if (timing.actualEndTime) state = 'replay';
  else if (timing.actualStartTime && snippet.liveBroadcastContent === 'live') state = 'live';
  else if (timing.scheduledStartTime && snippet.liveBroadcastContent === 'upcoming') state = 'upcoming';
  if (!state) return null;

  const thumbnails = snippet.thumbnails;
  const thumbnail = ['fhd', 'maxres', 'standard', 'high', 'medium']
    .map((size) => thumbnails?.[size]?.url)
    .find((url) => typeof url === 'string' && url.startsWith('https://i.ytimg.com/'));

  return { id, title: snippet.title, state, startsAt: timing.actualStartTime || timing.scheduledStartTime || null, thumbnail };
}

const priority = { live: 0, upcoming: 1, replay: 2 };

const rosterPeriod = 2 * 60 * 60 * 1000;

function rosterSignature(payload, { key, channelId }) {
  return createHmac('sha256', key).update(`youtube-roster:${channelId}:${payload}`).digest();
}

export function signRoster(ids, settings, now = Date.now()) {
  if (!ids.length) return null;
  const payload = Buffer.from(JSON.stringify({ window: Math.floor(now / rosterPeriod), ids })).toString('base64url');
  return `${payload}.${rosterSignature(payload, settings).toString('base64url')}`;
}

export function readRoster(token, settings, now = Date.now()) {
  if (typeof token !== 'string' || !/^[\w-]{1,512}\.[\w-]{43}$/.test(token)) return null;
  const [payload, signature] = token.split('.');
  const signed = Buffer.from(signature, 'base64url');
  if (signed.toString('base64url') !== signature || !timingSafeEqual(signed, rosterSignature(payload, settings))) return null;

  const { window, ids } = JSON.parse(Buffer.from(payload, 'base64url').toString());
  const current = Math.floor(now / rosterPeriod);
  return window === current || window === current - 1 ? ids : null;
}

export async function getBroadcastDetails(ids, { channelId, key }, fetcher = fetch) {
  if (!ids.length) return [];
  const videos = await youtube('videos', { part: 'snippet,status,liveStreamingDetails', id: ids.join(',') }, key, fetcher);
  return videos.map((video) => toEvent(video, channelId))
    .filter(Boolean)
    .sort((a, b) => priority[a.state] - priority[b.state] || (a.state === 'live'
      ? (b.startsAt || '').localeCompare(a.startsAt || '')
      : (a.startsAt || '').localeCompare(b.startsAt || '')));
}

export async function getYouTubeEvents(settings, mode, fetcher = fetch) {
  const { channelId, featuredId, key } = settings;
  if (mode === 'featured') return getBroadcastDetails(featuredId ? [featuredId] : [], settings, fetcher);

  const results = await Promise.all(['live', 'upcoming'].map((eventType) =>
    youtube('search', { part: 'snippet', channelId, type: 'video', eventType, videoEmbeddable: 'true', maxResults: '10' }, key, fetcher)));
  const ids = [...new Set(results.flat().map(({ id }) => id?.videoId).filter((id) => videoIdPattern.test(id || '')))].sort();
  const events = await getBroadcastDetails(ids, settings, fetcher);
  return events.filter(({ state }) => state !== 'replay');
}
