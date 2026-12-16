import { useState } from 'react';
import { formatINR } from '../utils/whatsapp.js';

export default function Navbar({ total, scrolled, onGoToBooking }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeAndBook = () => {
    setMenuOpen(false);
    onGoToBooking();
  };

  return (
    <header className={`glass-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="container nav-bar">
        <div className="nav-left">
          <button
            type="button"
            className="nav-hamburger"
            aria-label="Toggle Navigation Menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>

          <nav className="desktop-links" aria-label="Primary Navigation">
            <a href="#voyage-cinema">The Voyage</a>
            <a href="#packages">Packages</a>
            <a href="#slots">Slots</a>
            <a href="#booking">Book</a>
            <a href="#gallery">Gallery</a>
          </nav>
        </div>

        <a href="#hero" className="center-brand" aria-label="Sea Wave Sailing Club Home">
          <span className="center-brand-title">SEA WAVE</span>
          <span className="center-brand-sub">SAILING CLUB • MUMBAI</span>
        </a>

        <div className="nav-right">
          <a
            href="#booking"
            className="nav-quote-pill"
            onClick={(e) => {
              e.preventDefault();
              onGoToBooking();
            }}
          >
            <span>EST.</span>
            <strong>{formatINR(total)}</strong>
          </a>
          <button type="button" className="nav-contact-pill" onClick={onGoToBooking}>
            Book via WhatsApp
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-nav-drawer">
          <a href="#voyage-cinema" onClick={() => setMenuOpen(false)}>01 — The Voyage</a>
          <a href="#packages" onClick={() => setMenuOpen(false)}>02 — Celebration Packages</a>
          <a href="#slots" onClick={() => setMenuOpen(false)}>03 — Daily Time Slots</a>
          <a href="#booking" onClick={() => setMenuOpen(false)}>04 — Guest Details & WhatsApp</a>
          <a href="#gallery" onClick={() => setMenuOpen(false)}>05 — Moments Onboard</a>
          <a href="#location" onClick={() => setMenuOpen(false)}>06 — Jetty No. 5 & Policies</a>
          <button type="button" className="drawer-wa-btn" onClick={closeAndBook}>
            Fill Form & Book on WhatsApp
          </button>
        </div>
      )}
    </header>
  );
}
