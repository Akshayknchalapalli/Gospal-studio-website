import { getBroadcastDetails, getYouTubeEvents, youtubeSettings } from '../server/youtube.js';
import { discoveryCron, feedKey, statusCron } from './feed.js';

const attemptKey = 'youtube-discovery-attempt';
const hour = 60 * 60 * 1000;

export default {
  async scheduled(controller, env) {
    const settings = youtubeSettings(env);
    if (!settings.channelId || !settings.key) throw new Error('Missing YouTube Worker settings');

    const previous = await env.YOUTUBE_FEED.get(feedKey, 'json');
    if (previous?.updatedAt >= controller.scheduledTime) return;

    if (controller.cron !== discoveryCron && controller.cron !== statusCron) return;

    const hasFeed = previous?.channelId === settings.channelId;
    const shouldDiscover = controller.cron === discoveryCron || !hasFeed;
    let events;
    if (shouldDiscover) {
      const window = Math.floor(controller.scheduledTime / hour);
      const attempted = await env.YOUTUBE_FEED.get(attemptKey, 'json');
      if (attempted?.channelId === settings.channelId && attempted.window >= window) return;
      // Record the attempt before calling YouTube so an upstream failure does not
      // turn each status tick into another pair of discovery searches.
      await env.YOUTUBE_FEED.put(attemptKey, JSON.stringify({ channelId: settings.channelId, window }));
      events = await getYouTubeEvents(settings, 'discovery');
    } else {
      const ids = previous.events.map(({ id }) => id);
      events = ids.length ? await getBroadcastDetails(ids, settings) : [];
    }
    await env.YOUTUBE_FEED.put(feedKey, JSON.stringify({
      channelId: settings.channelId,
      updatedAt: controller.scheduledTime,
      events: events.filter(({ state }) => state === 'upcoming' || state === 'live'),
    }));
  },
};
