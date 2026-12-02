import { getBroadcastDetails, getYouTubeEvents, readRoster, signRoster, youtubeSettings } from '../server/youtube.js';

function reply(data, status = 200, ttl = 0) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      ...(ttl && { 'Vercel-CDN-Cache-Control': `public, s-maxage=${ttl}` }),
    },
  });
}

export default {
  async fetch(request) {
    if (request.method !== 'GET') return reply({ status: 'method_not_allowed' }, 405);
    const query = new URL(request.url).search;
    const statusQuery = /^\?roster=([\w.-]{1,556})$/.exec(query);
    if (!statusQuery && query !== '' && query !== '?mode=featured') return reply({ status: 'invalid_query' }, 400);
    const mode = query ? 'featured' : 'discovery';
    const settings = youtubeSettings(process.env);
    if (!settings.channelId || !settings.key) {
      return reply({ status: settings.preview ? 'demo' : 'unconfigured', events: [] });
    }

    const details = { channelId: settings.channelId, featured: Boolean(settings.featuredId) };
    try {
      if (statusQuery) {
        const ids = readRoster(statusQuery[1], settings);
        if (!ids) return reply({ status: 'invalid_roster' }, 400);
        return reply({ status: 'ok', events: await getBroadcastDetails(ids, settings) }, 200, 120);
      }

      const events = await getYouTubeEvents(settings, mode);
      const roster = mode === 'discovery' ? signRoster(events.map(({ id }) => id).sort(), settings) : null;
      return reply({ status: 'ok', ...details, events, roster }, 200, mode === 'featured' ? 90 : 2700);
    } catch {
      // Upstream errors may contain details that should stay server-side.
      return reply({ status: 'unavailable', ...details, events: [] }, 503, 60);
    }
  },
};
