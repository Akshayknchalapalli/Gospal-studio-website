import { readFeedResponse } from './feed.js';
import feedWorker from './worker.js';

export default {
  scheduled: feedWorker.scheduled,
  fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/youtube-live') return env.ASSETS.fetch(request);

    if (request.method !== 'GET') {
      return new Response(null, { status: 405, headers: { Allow: 'GET' } });
    }
    return readFeedResponse(env);
  },
};
