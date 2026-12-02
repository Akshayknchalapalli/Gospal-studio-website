import { getBroadcastDetails, getYouTubeEvents, youtubeSettings } from '../server/youtube.js';
import { discoveryCron, feedKey, statusCron } from './feed.js';

export default {
  async scheduled(controller, env) {
    const settings = youtubeSettings(env);
    if (!settings.channelId || !settings.key) throw new Error('Missing YouTube Worker settings');

    const previous = await env.YOUTUBE_FEED.get(feedKey, 'json');
    if (previous?.updatedAt >= controller.scheduledTime) return;

    let events;
    if (controller.cron === discoveryCron) {
      events = await getYouTubeEvents(settings, 'discovery');
    } else if (controller.cron === statusCron && previous?.channelId === settings.channelId) {
      const ids = previous.events.map(({ id }) => id);
      events = ids.length ? await getBroadcastDetails(ids, settings) : [];
    } else {
      return;
    }
    await env.YOUTUBE_FEED.put(feedKey, JSON.stringify({
      channelId: settings.channelId,
      updatedAt: controller.scheduledTime,
      events: events.filter(({ state }) => state === 'upcoming' || state === 'live'),
    }));
  },
};
