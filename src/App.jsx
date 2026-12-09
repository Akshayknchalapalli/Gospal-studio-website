import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, CalendarDays, ClipboardList, FileImage, Mail, MapPin, Menu, MessageCircle, Moon, Phone, Play, SlidersHorizontal, Sun, X } from 'lucide-react';
import { events, films, posters, services, studio } from './content.js';
import Dialog from './components/Dialog.jsx';
import Enquiry from './components/Enquiry.jsx';
import EventExplorer from './components/EventExplorer.jsx';
import Hero from './components/Hero.jsx';
import Capabilities from './components/Capabilities.jsx';
import Pricing from './components/Pricing.jsx';
import WatchLive from './components/WatchLive.jsx';
import { useTheme } from './useTheme.js';
import { useScrollReveal } from './useScrollReveal.js';

const links = [['services', 'Services'], ['events', 'Events'], ['watch-live', 'Watch Live'], ['pricing', 'Pricing'], ['studio', 'Studio'], ['contact', 'Contact']];


function Brand() {
  return <a className="brand" href="#top" aria-label="Suresh Live Medias home">
    <img src="/media/icon.webp" alt="" width="40" height="40" />
    <span>Suresh <small>Live Medias</small></span>
  </a>;
}

function Header({ onBook, theme, toggleTheme }) {
  const isDark = theme === 'dark';
  const [open, setOpen] = useState(false);

  const drawer = useRef(null);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1171px)');
    function closeOnDesktop() {
      if (desktop.matches) drawer.current?.close();
    }
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  function openMenu() {
    drawer.current.showModal();
    setOpen(true);
  }

  function closeMenu() {
    drawer.current.close();
    setOpen(false);
  }

  function dismissBackdrop(event) {
    if (event.target !== event.currentTarget) return;
    const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
    const { clientX, clientY } = event;
    if (clientX < left || clientX > right || clientY < top || clientY > bottom) closeMenu();
  }

  return <header className="header">
    <div className="container header-inner">
      <Brand />
      <div className="header-tools">
        <button className="icon-button theme-toggle" type="button" aria-label="Dark mode" aria-pressed={isDark}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleTheme}>
          {isDark ? <Sun key="sun" size={19} aria-hidden="true" /> : <Moon key="moon" size={19} aria-hidden="true" />}
        </button>
        <button className="button button-primary header-action" type="button" onClick={() => onBook()}>{studio.quoteAction} <ArrowUpRight aria-hidden="true" size={16} /></button>
        <button className="icon-button menu-toggle" type="button" aria-controls="mobile-navigation" aria-haspopup="dialog" aria-expanded={open}
          aria-label="Open menu" onClick={openMenu}><Menu aria-hidden="true" /></button>
      </div>
      <nav className="navigation" aria-label="Main navigation">
        {links.map(([id, label]) => <a href={`#${id}`} key={id}>{label}</a>)}
      </nav>
    </div>
    <dialog id="mobile-navigation" ref={drawer} className="mobile-drawer" aria-label="Menu"
      onClose={() => setOpen(false)} onClick={dismissBackdrop}>
      <div className="drawer-header">
        <span className="drawer-title">Menu</span>
        <button className="icon-button" type="button" aria-label="Close menu" onClick={closeMenu}><X aria-hidden="true" /></button>
      </div>
      <nav className="drawer-links" aria-label="Mobile navigation">
        {links.map(([id, label]) => <a href={`#${id}`} key={id} onClick={closeMenu}>{label}</a>)}
      </nav>
      <button className="button button-primary" type="button" onClick={() => { closeMenu(); onBook(); }}>{studio.quoteAction}</button>
    </dialog>
  </header>;
}

const planningSteps = [
  { title: 'Share your event details', description: 'Tell us your date, location and what you’re planning.', Icon: CalendarDays },
  { title: 'Choose your coverage', description: 'Discuss which camera, screen, sound and streaming services fit your event.', Icon: SlidersHorizontal },
  { title: 'Confirm the setup', description: 'Agree on availability, costs and what’s included before booking.', Icon: ClipboardList },
];

function Planning() {
  return <section className="planning" aria-labelledby="planning-title">
    <div className="container planning-inner">
      <h2 id="planning-title" data-scroll-reveal>How booking works</h2>
      <ol>{planningSteps.map(({ title, description, Icon }) => <li key={title} data-scroll-reveal>
        <Icon size={25} aria-hidden="true" /><h3>{title}</h3><p>{description}</p>
      </li>)}</ol>
    </div>
  </section>;
}

function Studio({ onPoster }) {
  return <section className="section container studio" id="studio" aria-labelledby="studio-title">
    <figure className="studio-photo">
      <img src="/media/studio.webp" alt="Illustrative photograph of a professional camera on a studio set" width="1000" height="750" loading="lazy" />
      <figcaption>Illustrative imagery</figcaption>
    </figure>
    <div className="studio-copy" data-scroll-reveal>
      <p className="eyebrow">The studio</p>
      <h2 id="studio-title">Visit us in Bhimavaram.</h2>
      <p>Come by to discuss a studio session, show us your venue plans, or choose coverage for an upcoming event.</p>
      <address><MapPin size={22} aria-hidden="true" /><span>{studio.address[0]}<br />{studio.address[1]}<br />Andhra Pradesh</span></address>
      <a className="button button-outline" href={studio.phones[0].href}><Phone size={16} aria-hidden="true" /> Call for studio directions</a>
      <div className="posters" aria-label="Studio service posters">
        {posters.map((poster) => <button className="poster" type="button" key={poster.title} onClick={() => onPoster(poster)}>
          <FileImage size={17} aria-hidden="true" /><span>{poster.title} poster</span><ArrowUpRight size={16} aria-hidden="true" />
        </button>)}
      </div>
    </div>
  </section>;
}

const coverageCards = [
  { id: 'wedding', serviceIds: ['photo', 'film', 'drone'] },
  { id: 'stage', serviceIds: ['led', 'sound', 'stream'] },
].map(({ id, serviceIds }) => ({
  event: events.find((event) => event.id === id),
  film: films.find(({ event }) => event === id),
  services: serviceIds.map((serviceId) => services.find(({ id }) => id === serviceId).name),
}));

function Films() {
  return <section className="films section container" id="films" aria-labelledby="films-title">
    <h2 id="films-title" className="visually-hidden">Real event films</h2>
    <ul className="coverage-cards">
      {coverageCards.map(({ event, film, services }) => (
        <li className="coverage-card" key={event.id}>
          <figure className="coverage-image">
            <img src={event.image} alt={event.alt} width="1000" height="750" loading="lazy" />
            <figcaption>Illustrative imagery</figcaption>
          </figure>
          <div className="coverage-copy">
            <h3>{event.tab}</h3>
            <p>{services.join(' · ')}</p>
            <a className="coverage-film-link" href={film.url} target="_blank" rel="noreferrer">
              <Play size={18} aria-hidden="true" /> <span>Watch {film.title} <small>on YouTube</small></span>
            </a>
          </div>
        </li>
      ))}
    </ul>
  </section>;
}

function LiveProduction({ onBook }) {
  return <section className="production-feature" aria-labelledby="production-feature-title">
    <div className="container production-feature-inner">
      <figure className="production-feature-image">
        <img src="/media/broadcast.webp" alt="Illustration of a technician overseeing a live video mix" width="1000" height="750" loading="lazy" />
        <figcaption>Illustrative imagery</figcaption>
      </figure>
      <div className="production-feature-copy" data-scroll-reveal>
        <h2 id="production-feature-title">Live production for your event</h2>
        <p>Suresh Live Medias provides livestreaming, multi-camera production, LED screens and sound for celebrations, school programmes, stage shows and community events in Bhimavaram.</p>
        <div className="production-feature-actions">
          <button className="button button-primary" type="button" onClick={() => onBook('', ['stream', 'mix', 'led', 'sound'])}>{studio.quoteAction}</button>
          <a className="coverage-film-link" href="#watch-live">
            <Play size={18} aria-hidden="true" /> Explore live streams
          </a>
        </div>
      </div>
    </div>
  </section>;
}

function Contact({ onBook }) {
  return <section className="contact" id="contact" aria-labelledby="contact-title">
    <div className="container contact-inner">
      <div className="contact-copy">
        <p className="eyebrow">Bookings</p>
        <h2 id="contact-title">Tell us about your event.</h2>
        <button className="button button-primary" type="button" onClick={() => onBook()}>
          <MessageCircle size={19} aria-hidden="true" /> {studio.quoteAction}
        </button>
      </div>
      <ul className="contact-links" aria-label="Studio contact details">
        {studio.phones.map(({ href, label }, index) => <li key={href}>
          <a href={href}>
            <Phone size={17} aria-hidden="true" />
            <span><small>{index === 0 ? 'Call the studio' : 'Alternate number'}</small>{label}</span>
          </a>
        </li>)}
        <li>
          <a href={`mailto:${studio.email}`}>
            <Mail size={18} aria-hidden="true" />
            <span><small>Email</small>{studio.email}</span>
          </a>
        </li>
      </ul>
    </div>
  </section>;
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  useScrollReveal();
  const [enquiry, setEnquiry] = useState(null);
  const [poster, setPoster] = useState(null);
  const openEnquiry = (type = '', selected = [], pricingOption = '') => setEnquiry({ type, services: selected, pricingOption });

  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    <div id="top" />
    <Header onBook={openEnquiry} theme={theme} toggleTheme={toggleTheme} />
    <main id="main">
      <Hero onBook={openEnquiry} />
      <Films />
      <Capabilities onBook={openEnquiry} />
      <WatchLive />
      <section className="section events" id="events" aria-labelledby="events-title">
        <div className="container">
          <div className="events-intro" data-scroll-reveal>
            <p className="eyebrow">Event coverage</p>
            <h2 id="events-title">Coverage for your event.</h2>
            <p className="events-description">Choose your event type to see suggested services and what to share for a quote.</p>
          </div>
          <EventExplorer onBook={openEnquiry} />
        </div>
      </section>
      <Pricing onBook={openEnquiry} />
      <LiveProduction onBook={openEnquiry} />
      <Planning />
      <Studio onPoster={setPoster} />
      <Contact onBook={openEnquiry} />
    </main>
    <footer className="container footer"><Brand /><span>{studio.location}</span><a href="#top">Back to top <ArrowUpRight size={16} aria-hidden="true" /></a></footer>
    {enquiry && <Enquiry initial={enquiry} onClose={() => setEnquiry(null)} />}
    {poster && <Dialog title={poster.title} className="poster-dialog" onClose={() => setPoster(null)}><img src={poster.image} alt={`${poster.title} service poster`} /></Dialog>}
  </>;
}
