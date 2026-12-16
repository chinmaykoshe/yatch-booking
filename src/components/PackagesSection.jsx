import { useState } from 'react';
import { occasions, packages } from '../data/charterData.js';
import { formatINR } from '../utils/whatsapp.js';

export default function PackagesSection({
  booking,
  onChangeBooking,
  onGoToBooking
}) {
  const [expanded, setExpanded] = useState({ pkg1: false, pkg2: false });

  const pkg1 = packages.pkg1;
  const pkg2 = packages.pkg2;
  const total = packages[booking.pkg].price + (booking.champagne ? 500 : 0);

  const togglePkg = (id) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <section id="packages" className="packages-band">
      <div className="container">
        <div className="royal-showcase-panel">
          <div className="royal-panel-head">
            <span className="eyebrow-gold">PRIVATE CHARTERS</span>
            <h2>Select Your Celebration Package</h2>
          </div>

          <div className="featured-cards-grid">
            {[
              { key: 'pkg1', data: pkg1, pill: '2 HOURS • 2–6 GUESTS', isPopular: false },
              { key: 'pkg2', data: pkg2, pill: 'POPULAR • CAKE + FOIL', isPopular: true }
            ].map(({ key, data, pill, isPopular }) => (
              <article key={key} className={`charter-white-card ${booking.pkg === key ? 'is-selected' : ''}`}>
                <div className="cw-media">
                  <img src={data.image} alt={data.name} />
                  <span className={`cw-pill ${isPopular ? 'gold' : ''}`}>{pill}</span>
                </div>
                <div className="cw-body">
                  <span className="cw-cat">{data.badge.toUpperCase()}</span>
                  <h3>{data.name}</h3>

                  <button
                    type="button"
                    className={`arrow-disclosure-btn ${expanded[key] ? 'is-open' : ''}`}
                    aria-expanded={expanded[key]}
                    onClick={() => togglePkg(key)}
                  >
                    <span>Inclusions ({data.includes.length})</span>
                    <span className="chev-glyph" aria-hidden="true">›</span>
                  </button>

                  {expanded[key] && (
                    <div className="disclosure-body">
                      <p className="cw-desc">{data.desc}</p>
                      <ul className="cw-list">
                        {data.includes.map((item, idx) => (
                          <li key={item}><span>0{idx + 1}</span> {item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="cw-footer">
                    <div className="cw-price">{formatINR(data.price)}<span>/-</span></div>
                    <button
                      type="button"
                      className={`cw-btn ${booking.pkg === key ? 'active' : ''}`}
                      onClick={() => onChangeBooking({ pkg: key })}
                    >
                      {booking.pkg === key ? 'Selected ✓' : `Select ${data.shortName}`}
                    </button>
                  </div>
                </div>
              </article>
            ))}

            {/* Visual Add-On & Theme Card */}
            <article className="charter-white-card addon-white-card">
              <div className="cw-media">
                <img src="./assets/pinterest-proposal-dusk.jpg" alt="Fruit Champagne and sunset proposal setup on yacht bow" />
                <span className="cw-pill">ADD-ON • ₹500/-</span>
              </div>
              <div className="cw-body">
                <span className="cw-cat">THEME & TOAST</span>
                <h3>Champagne & Occasion</h3>

                <div className="champagne-toggle-row">
                  <div>
                    <strong>Fruit Champagne</strong>
                    <span>+ ₹500/- chilled onboard</span>
                  </div>
                  <label className="wa-switch" aria-label="Toggle Fruit Champagne Add-On">
                    <input
                      type="checkbox"
                      checked={booking.champagne}
                      onChange={(e) => onChangeBooking({ champagne: e.target.checked })}
                    />
                    <span className="wa-slider"></span>
                  </label>
                </div>

                <div className="occ-mini-grid">
                  {occasions.map((occ) => (
                    <button
                      key={occ.id}
                      type="button"
                      className={`occ-mini-btn ${booking.occasion === occ.id ? 'active' : ''}`}
                      onClick={() => onChangeBooking({ occasion: occ.id })}
                    >
                      {occ.label}
                    </button>
                  ))}
                </div>

                <div className="cw-live-summary">
                  <div className="sum-row-flex">
                    <span className="sum-lbl">{packages[booking.pkg].shortName} Estimate</span>
                    <strong className="sum-val">{formatINR(total)}/-</strong>
                  </div>
                  <button type="button" className="btn-wa-card" onClick={onGoToBooking}>
                    Continue to Booking <span aria-hidden="true">›</span>
                  </button>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
