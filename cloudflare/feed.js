export const feedKey = 'youtube-broadcasts';
export const discoveryCron = '0 * * * *';
export const statusCron = '2-58/2 * * * *';

export function publicFeed(snapshot, now = Date.now()) {
  if (!snapshot || now - snapshot.updatedAt > 15 * 60 * 1000) {
    return { status: 'unavailable', events: [] };
  }
  return { status: 'ok', channelId: snapshot.channelId, events: snapshot.events };
}
