import { useEffect, useState } from 'react';
import { Play, Radio } from 'lucide-react';
import { films, youtubeChannel } from '../content.js';

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Kolkata',
});
const dayFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'full', timeZone: 'Asia/Kolkata' });
const discoveryEnabled = !youtubeChannel.broadcasts.length || import.meta.env.VITE_YOUTUBE_AUTO_DISCOVERY === 'true';
const sample = films.find(({ event }) => event === 'gospel');
const demoStart = new Date(Date.now() + 86400_000).toISOString();
const demoVideo = { id: new URL(sample.url).searchParams.get('v'), title: sample.title };

async function getFeed(query, signal) {
  const response = await fetch(`/api/youtube-live${query}`, { signal });
  return response.json();
}

function useYouTubeSchedule() {
  const [feed, setFeed] = useState(null);
  const [featured, setFeatured] = useState(null);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    if (!discoveryEnabled) return;
    const controller = new AbortController();

    async function refresh(query, update) {
      if (document.hidden) return;
      try {
        update(await getFeed(query, controller.signal));
      } catch {
        if (!controller.signal.aborted) update({ status: 'unavailable', events: [] });
      }
    }
    const refreshFeed = () => refresh('', setFeed);
    refreshFeed();
    const discover = window.setInterval(refreshFeed, 300_000);
    document.addEventListener('visibilitychange', refreshFeed);
    return () => {
      controller.abort();
      window.clearInterval(discover);
      document.removeEventListener('visibilitychange', refreshFeed);
    };
  }, []);

  const hasFeatured = Boolean(feed?.featured || featured?.featured);
  useEffect(() => {
    if (!hasFeatured) return;
    const controller = new AbortController();
    async function refresh() {
      if (document.hidden) return;
      try {
        setFeatured(await getFeed('?mode=featured', controller.signal));
      } catch {
        if (!controller.signal.aborted) setFeatured({ status: 'unavailable', events: [] });
      }
    }
    refresh();
    const interval = window.setInterval(refresh, 90_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [hasFeatured]);

  const roster = feed?.roster;
  useEffect(() => {
    if (!roster) return;
    const controller = new AbortController();

    async function refresh() {
      if (document.hidden) return;
      try {
        const current = await getFeed(`?roster=${roster}`, controller.signal);
        if (!controller.signal.aborted && current.status === 'ok') setStatus({ roster, events: current.events });
      } catch {
        // The discovery response stays visible if a status check fails.
      }
    }

    refresh();
    const interval = window.setInterval(refresh, 120_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [roster]);

  return { feed, featured, tracked: status && roster === status.roster ? status.events : feed?.events };
}

const stateLabels = { upcoming: 'Upcoming', live: 'Live now', replay: 'Replay' };
const streamLabels = { ...stateLabels, pinned: 'Featured broadcast' };
const playLabels = { upcoming: 'View scheduled stream', live: 'Watch live here', replay: 'Watch replay here', pinned: 'Open stream player' };

function StreamPlayer({ event, demo = false }) {
  const [loaded, setLoaded] = useState(false);
  const watchUrl = `https://www.youtube.com/watch?v=${event.id}`;
  const fallbackThumbnail = `https://i.ytimg.com/vi/${event.id}/hqdefault.jpg`;
  const [failedThumbnails, setFailedThumbnails] = useState([]);
  const thumbnail = [event.thumbnail, fallbackThumbnail].find((url) => url && !failedThumbnails.includes(url));
  const label = demo ? 'Play sample recording' : playLabels[event.state];

  return <article className="stream-card">
    <div className="stream-screen">
      {loaded ? <iframe title={`YouTube player: ${event.title}`}
        src={`https://www.youtube-nocookie.com/embed/${event.id}?playsinline=1`}
        allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin" />
      : <button type="button" className="stream-play" onClick={() => setLoaded(true)}>
        {thumbnail && <img className="stream-thumbnail" src={thumbnail} alt="" loading="lazy"
          onError={() => setFailedThumbnails((previous) => [...previous, thumbnail])} />}
        <span className="stream-play-label"><Play aria-hidden="true" size={24} />{label}</span>
      </button>}
    </div>
    <div className="stream-detail">
      <div>
        <p className={`stream-state stream-state-${event.state}`}>{demo ? `Demo · ${stateLabels[event.state]}` : streamLabels[event.state]}</p>
        <h3>{event.title}</h3>
        {event.date && <p className="stream-time"><time dateTime={event.date}>
          {dayFormat.format(new Date(event.date))}
        </time></p>}
        {event.state === 'upcoming' && event.startsAt && <p className="stream-time">
          <time dateTime={event.startsAt}>{dateFormat.format(new Date(event.startsAt))}</time> IST
        </p>}
      </div>
      <a className="button button-outline" href={watchUrl} target="_blank" rel="noreferrer">Open on YouTube</a>
    </div>
  </article>;
}

export default function WatchLive() {
  const { feed, featured, tracked } = useYouTubeSchedule();
  const [selected, setSelected] = useState(null);
  const [demoState, setDemoState] = useState('upcoming');
  const featuredEvent = featured?.events?.[0];
  const discovered = tracked?.filter(({ id }) => id !== featuredEvent?.id) || [];
  const automatic = [featuredEvent, ...discovered].filter(Boolean);
  const fallback = feed?.status === 'ok' ? [] : youtubeChannel.broadcasts.filter(({ id }) => id !== featuredEvent?.id);
  const events = [...automatic, ...fallback];
  const event = events.find(({ id }) => id === selected) || events.find(({ state }) => state === 'live') || events[0];
  const demo = !event && feed?.status === 'demo';
  const channelId = feed?.channelId || featured?.channelId || youtubeChannel.id;
  const channelUrl = channelId && `https://www.youtube.com/channel/${channelId}/streams`;

  return <section className="watch-live section" id="watch-live" aria-labelledby="watch-live-title">
    <div className="container">
      <div className="section-heading">
        <div><p className="eyebrow"><Radio aria-hidden="true" size={17} /> YouTube broadcasts</p><h2 id="watch-live-title">Watch Live</h2></div>
        {channelUrl && <a className="button button-outline" href={channelUrl} target="_blank" rel="noreferrer">View all streams on YouTube</a>}
      </div>
      {event && <StreamPlayer key={event.id} event={event} />}
      {events.length > 1 && <ul className="stream-list" aria-label="Available broadcasts">
        {events.map((item) => <li key={item.id}><button type="button" aria-pressed={item.id === event.id}
          onClick={() => setSelected(item.id)}><small>{streamLabels[item.state]}</small>{item.title}</button></li>)}
      </ul>}
      {demo && <><p className="stream-note">Preview only. Switch between schedule states below. Playback uses a past broadcast.</p>
        <div className="stream-demo-controls" role="group" aria-label="Preview broadcast state">
          {Object.entries(stateLabels).map(([state, label]) => <button key={state} type="button" className="button button-outline"
            aria-pressed={state === demoState} onClick={() => setDemoState(state)}>{label}</button>)}
        </div>
        <StreamPlayer key={demoState} event={{ ...demoVideo, state: demoState, startsAt: demoStart }} demo /></>}
      {!event && !demo && <div className="stream-empty">
        <h3>{feed?.status === 'ok' ? 'No live or upcoming broadcasts' : !feed ? 'Checking broadcast schedule…' : 'Broadcast schedule is unavailable'}</h3>
        <a className="button button-outline" href={channelUrl || '#films'}> {channelUrl ? 'Check YouTube for updates' : 'Watch event films'}</a>
      </div>}
    </div>
  </section>;
}
