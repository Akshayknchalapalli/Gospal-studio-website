import { useState } from 'react';
import { Play, Radio } from 'lucide-react';

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Kolkata',
});
const discoveryEnabled = import.meta.env.MODE === 'cloudflare-worker'
  || import.meta.env.VITE_YOUTUBE_AUTO_DISCOVERY === 'true';

async function getFeed(query = '') {
  const response = await fetch(`/api/youtube-live${query}`);
  return response.json();
}

const filters = [
  { state: 'upcoming', label: 'Show scheduled streams' },
  { state: 'live', label: 'Show live streams' },
];

const stateLabels = { upcoming: 'Upcoming', live: 'Live now', replay: 'Replay' };
const playLabels = { upcoming: 'View scheduled stream', live: 'Watch live here', replay: 'Watch replay here' };

function StreamPlayer({ event }) {
  const [loaded, setLoaded] = useState(false);
  const watchUrl = `https://www.youtube.com/watch?v=${event.id}`;
  const fallbackThumbnail = `https://i.ytimg.com/vi/${event.id}/hqdefault.jpg`;
  const [failedThumbnails, setFailedThumbnails] = useState([]);
  const thumbnail = [event.thumbnail, fallbackThumbnail].find((url) => url && !failedThumbnails.includes(url));
  const label = playLabels[event.state];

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
        <p className={`stream-state stream-state-${event.state}`}>{stateLabels[event.state]}</p>
        <h3>{event.title}</h3>
        {event.state === 'upcoming' && event.startsAt && <p className="stream-time">
          <time dateTime={event.startsAt}>{dateFormat.format(new Date(event.startsAt))}</time> IST
        </p>}
      </div>
      <a className="button button-outline" href={watchUrl} target="_blank" rel="noreferrer">Open on YouTube</a>
    </div>
  </article>;
}

export default function WatchLive() {
  const [feed, setFeed] = useState(null);
  const [pending, setPending] = useState(false);
  const [checkedLive, setCheckedLive] = useState(false);
  const [filter, setFilter] = useState(null);
  const [selected, setSelected] = useState(null);

  async function loadStreams({ checkStatus = false, reuseFeed = false } = {}) {
    if (pending || !discoveryEnabled) return;
    setPending(true);
    try {
      const result = reuseFeed ? { ...feed } : await getFeed();
      if (result.status === 'ok' && (result.featured || (checkStatus && result.roster))) {
        const [featured, tracked] = await Promise.allSettled([
          result.featured ? getFeed('?mode=featured') : null,
          checkStatus && result.roster ? getFeed(`?roster=${encodeURIComponent(result.roster)}`) : null,
        ]);
        const hasFreshStatus = tracked.value?.status === 'ok';
        const details = hasFreshStatus ? tracked.value.events : result.events;
        if (hasFreshStatus) setCheckedLive(true);
        const featuredEvent = featured.value?.events?.[0];
        result.events = featuredEvent ? [featuredEvent, ...details.filter(({ id }) => id !== featuredEvent.id)] : details;
      }
      setFeed(result);
    } catch {
      setFeed({ status: 'unavailable', events: [] });
    } finally {
      setPending(false);
    }
  }

  function showStreams(state) {
    setFilter(state);
    setSelected(null);
    if (!feed || feed.status === 'unavailable') loadStreams({ checkStatus: state === 'live' });
    else if (state === 'live' && feed.roster && !checkedLive) loadStreams({ checkStatus: true, reuseFeed: true });
  }

  const events = feed?.events?.filter(({ state }) => state === filter) || [];
  const selectedEvent = events.find(({ id }) => id === selected) || feed?.events?.find(({ id }) => id === selected);
  const event = selectedEvent || events[0];
  const channelId = feed?.channelId || import.meta.env.VITE_YOUTUBE_CHANNEL_ID;
  const channelUrl = /^UC[\w-]{22}$/.test(channelId || '') && `https://www.youtube.com/channel/${channelId}/streams`;
  const emptyMessage = pending ? 'Checking broadcasts…' : feed?.status === 'ok'
    ? (filter === 'live' ? 'No streams are live right now' : 'No scheduled streams right now')
    : 'Broadcast listings are temporarily unavailable';

  return <section className="watch-live section" id="watch-live" aria-labelledby="watch-live-title">
    <div className="container">
      <div className="section-heading">
        <div><p className="eyebrow"><Radio aria-hidden="true" size={17} /> YouTube broadcasts</p><h2 id="watch-live-title">Watch Live</h2></div>
        {channelUrl && <a className="button button-outline" href={channelUrl} target="_blank" rel="noreferrer">View all streams on YouTube</a>}
      </div>
      {discoveryEnabled && <div className="stream-filter-controls" role="group" aria-label="Browse broadcasts">
        {filters.map(({ state, label }) => <button key={state} type="button" className="button button-outline" disabled={pending}
          aria-pressed={filter === state} onClick={() => showStreams(state)}>{label}</button>)}
      </div>}
      {event && <StreamPlayer key={event.id} event={event} />}
      {events.length > 1 && <ul className="stream-list" aria-label="Available broadcasts">
        {events.map((item) => <li key={item.id}><button type="button" aria-pressed={item.id === event?.id}
          onClick={() => setSelected(item.id)}><small>{stateLabels[item.state]}</small>{item.title}</button></li>)}
      </ul>}
      {!event && (filter || !discoveryEnabled) && <div className="stream-empty" aria-live="polite">
        <h3>{emptyMessage}</h3>
        <a className="button button-outline" href={channelUrl || '#films'}> {channelUrl ? 'Check YouTube for updates' : 'Watch event films'}</a>
      </div>}
    </div>
  </section>;
}
