import { readFeedResponse } from '../../cloudflare/feed.js';

export function onRequestGet({ env }) {
  return readFeedResponse(env);
}
