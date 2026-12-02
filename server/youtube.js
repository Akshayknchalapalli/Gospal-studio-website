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

  return { id, title: snippet.title, state, startsAt: timing.actualStartTime || timing.scheduledStartTime || null };
}

const priority = { live: 0, upcoming: 1, replay: 2 };

export async function getYouTubeEvents({ channelId, featuredId, key }, mode, fetcher = fetch) {
  let ids;
  if (mode === 'featured') {
    ids = featuredId ? [featuredId] : [];
  } else {
    const results = await Promise.all(['live', 'upcoming'].map((eventType) =>
      youtube('search', { part: 'snippet', channelId, type: 'video', eventType, videoEmbeddable: 'true', maxResults: '10' }, key, fetcher)));
    ids = [...new Set(results.flat().map(({ id }) => id?.videoId).filter((id) => videoIdPattern.test(id || '')))];
  }
  if (!ids.length) return [];

  const videos = await youtube('videos', { part: 'snippet,status,liveStreamingDetails', id: ids.join(',') }, key, fetcher);
  return videos.map((video) => toEvent(video, channelId))
    .filter((event) => event && (mode === 'featured' || event.state !== 'replay'))
    .sort((a, b) => priority[a.state] - priority[b.state] || (a.state === 'live'
      ? (b.startsAt || '').localeCompare(a.startsAt || '')
      : (a.startsAt || '').localeCompare(b.startsAt || '')));
}
