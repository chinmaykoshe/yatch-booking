import { useState } from 'react';
import { brand, legalPolicies } from '../data/charterData.js';

export default function LocationFooter({ onGoToBooking }) {
  const [activePolicyKey, setActivePolicyKey] = useState(null);
  const [showGuide, setShowGuide] = useState(false);

  const activePolicy = activePolicyKey ? legalPolicies[activePolicyKey] : null;

  return (
    <>
      <section id="location" className="location-band">
        <div className="container">
          <div className="location-glass-shell location-card-grid">
            <div className="loc-copy">
              <span className="eyebrow-gold">BOARDING POINT</span>
              <h2>Jetty No. 5, Gateway of India</h2>
              <p className="loc-address">{brand.locationFull}</p>

              <div className="loc-quick-facts">
                <div className="loc-fact">
                  <strong>15 min</strong>
                  <span>Prior arrival</span>
                </div>
                <div className="loc-fact">
                  <strong>2–6</strong>
                  <span>Private guests</span>
                </div>
                <div className="loc-fact">
                  <strong>Included</strong>
                  <span>Life jackets</span>
                </div>
              </div>

              <button
                type="button"
                className={`arrow-disclosure-btn dark ${showGuide ? 'is-open' : ''}`}
                aria-expanded={showGuide}
                onClick={() => setShowGuide((v) => !v)}
              >
                <span>Boarding & Safety Notes</span>
                <span className="chev-glyph" aria-hidden="true">›</span>
              </button>

              {showGuide && (
                <div className="loc-notes">
                  <div className="loc-box">
                    <span className="loc-code">01</span>
                    <div>
                      <strong>Google Maps Pin</strong>
                      <p>Search <em>"Sea Wave Sailing Club"</em> for exact Jetty No. 5 directions.</p>
                    </div>
                  </div>
                  <div className="loc-box">
                    <span className="loc-code">02</span>
                    <div>
                      <strong>Arrival & Life Jackets</strong>
                      <p>Arrive 15 mins prior. Safety jackets provided for all 2–6 guests.</p>
                    </div>
                  </div>
                </div>
              )}

              <div className="loc-actions">
                <a
                  href={brand.mapsQuery}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold-solid"
                >
                  Open Google Maps ›
                </a>
                <button type="button" className="btn-sharp-outline" onClick={onGoToBooking}>
                  Book Your Sail ›
                </button>
              </div>
            </div>

            <div className="loc-image-card">
              <img
                src="./assets/voyage-sailing/frame-080.jpg"
                alt="Private yacht sailing opposite Taj Mahal Palace and Gateway of India at twilight"
              />
              <div className="loc-floating-pin">
                <span className="pin-dot"></span>
                <div>
                  <strong>Jetty No. 5 • Gateway of India</strong>
                  <span>Opposite Taj Mahal Palace Hotel, Mumbai</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="club-footer">
        <div className="container footer-cols">
          <div>
            <div className="footer-brand-title">{brand.fullName}</div>
            <p className="footer-tagline">{brand.tagline}</p>
            <p className="footer-desc">
              Private 2-hour deep-sea rides for birthdays, anniversaries & proposals (2–6 guests) departing Jetty No. 5, Mumbai.
            </p>
            <div className="footer-contact-links">
              <a
                href={`https://wa.me/${brand.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-maps-link"
              >
                WhatsApp: {brand.whatsappDisplay} ↗
              </a>
              <a
                href={brand.mapsQuery}
                target="_blank"
                rel="noopener noreferrer"
                className="footer-maps-link"
              >
                Google Maps: Sea Wave Sailing Club ↗
              </a>
            </div>
          </div>

          <div className="f-col">
            <h4>Packages</h4>
            <a href="#packages">Package 1 – ₹3,500/-</a>
            <a href="#packages">Package 2 – ₹4,500/-</a>
            <a href="#packages">Fruit Champagne – ₹500/-</a>
            <a
              href="#booking"
              onClick={(e) => {
                e.preventDefault();
                onGoToBooking();
              }}
            >
              Book Charter Form →
            </a>
          </div>

          <div className="f-col">
            <h4>Daily Slots</h4>
            <a href="#slots">Morning: 7–9 AM & 9–11 AM</a>
            <a href="#slots">Afternoon: 12–2 PM & 2–4 PM</a>
            <a href="#slots">Evening: 4–6 PM & 6–8 PM</a>
          </div>

          <div className="f-col">
            <h4>Legal & Compliance</h4>
            <button type="button" className="f-policy-link" onClick={() => setActivePolicyKey('terms')}>
              Terms & Charter Rules
            </button>
            <button type="button" className="f-policy-link" onClick={() => setActivePolicyKey('privacy')}>
              Privacy & Data Policy
            </button>
            <button type="button" className="f-policy-link" onClick={() => setActivePolicyKey('cancellation')}>
              Cancellation & Weather Policy
            </button>
          </div>
        </div>

        <div className="container footer-legal">
          <div className="footer-legal-links">
            <span>© 2026 Sea Wave Sailing Club, Mumbai.</span>
            <button type="button" onClick={() => setActivePolicyKey('terms')}>Terms</button>
            <button type="button" onClick={() => setActivePolicyKey('privacy')}>Privacy</button>
            <button type="button" onClick={() => setActivePolicyKey('cancellation')}>Weather & Refunds</button>
          </div>
          <span>Indicative charter estimates subject to slot confirmation. Visual previews include AI editorial scenes.</span>
        </div>
      </footer>

      {activePolicy && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setActivePolicyKey(null)}>
          <div className="legal-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="legal-modal-head">
              <div>
                <span>{activePolicy.updated}</span>
                <h3>{activePolicy.title}</h3>
              </div>
              <button type="button" className="modal-close-inline" aria-label="Close policy dialog" onClick={() => setActivePolicyKey(null)}>✕</button>
            </div>
            <ul className="legal-modal-list">
              {activePolicy.points.map((pt) => (
                <li key={pt}>{pt}</li>
              ))}
            </ul>
            <div className="legal-modal-foot">
              <button type="button" className="btn-navy-solid" onClick={() => setActivePolicyKey(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
