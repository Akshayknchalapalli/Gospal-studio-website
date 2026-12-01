import { Camera, Check, Video } from 'lucide-react';
import { events, studio } from '../content.js';

const weddingType = events.find(({ id }) => id === 'wedding').type;
const prices = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const packages = [
  {
    name: 'Wedding Essentials',
    amount: 25000,
    from: true,
    includes: ['Photography', '1 video camera', '15-sheet album', '1 edited video'],
    services: ['photo', 'film'],
  },
  {
    name: 'Wedding Plus',
    amount: 50000,
    includes: ['Photography', '2 video cameras', '30-sheet album', '1 edited video', 'Drone coverage'],
    services: ['photo', 'film', 'drone'],
  },
  {
    name: 'Wedding Premium',
    amount: 100000,
    includes: [
      'Traditional and candid photography',
      'Traditional and candid videography',
      'Drone coverage',
      'Two 6 × 8 LED walls',
      '50-sheet album',
      '1 edited video',
    ],
    services: ['photo', 'film', 'drone', 'led'],
  },
];

const standalone = [
  { name: 'Photography', id: 'photo', amount: 3000, Icon: Camera },
  { name: 'Videography', id: 'film', amount: 3000, Icon: Video },
];

export default function Pricing({ onBook }) {
  return <section className="section pricing" id="pricing" aria-labelledby="pricing-title">
    <div className="container">
      <div className="section-heading">
        <h2 id="pricing-title">Packages & pricing</h2>
        <p>Compare wedding packages or book photography and videography separately.</p>
      </div>
      <h3 className="pricing-group-title">Wedding packages</h3>
      <ul className="pricing-packages">
        {packages.map(({ name, amount, from, includes, services }) => {
          const price = prices.format(amount);
          return <li className="price-package" key={name}>
            <h4>{name}</h4>
            <p className="package-price">{from && <span>From </span>}{price}</p>
            <ul className="package-inclusions">
              {includes.map((item) => <li key={item}><Check size={17} aria-hidden="true" />{item}</li>)}
            </ul>
            <button className="button button-outline" type="button"
              onClick={() => onBook(weddingType, services, `${name} (${from ? 'from ' : ''}${price})`)}>
              Enquire about {name}
            </button>
          </li>;
        })}
      </ul>
      <h3 className="pricing-group-title">Standalone services</h3>
      <ul className="standalone-prices">
        {standalone.map(({ name, id, amount, Icon }) => {
          const price = prices.format(amount);
          return <li key={id}>
            <div><Icon size={20} aria-hidden="true" /><h4>{name}</h4></div>
            <strong>{price}</strong>
            <button className="button button-outline" type="button" aria-label={`Enquire about ${name}`}
              onClick={() => onBook('', [id], `${name} (${price})`)}>Enquire</button>
          </li>;
        })}
      </ul>
      <p className="pricing-note">Share your date and venue to confirm availability and scope. Drone coverage depends on weather, location and permissions.</p>
      <button className="button button-primary" type="button" onClick={() => onBook()}>{studio.quoteAction}</button>
    </div>
  </section>;
}
