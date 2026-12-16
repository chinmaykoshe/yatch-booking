import { useState, useEffect, useCallback } from 'react';
import { packages } from './data/charterData.js';
import { formatINR } from './utils/whatsapp.js';
import AmbientOceanBg from './components/AmbientOceanBg.jsx';
import Navbar from './components/Navbar.jsx';
import ScrollVoyageSection from './components/ScrollVoyageSection.jsx';
import CharterBookingFlow from './components/CharterBookingFlow.jsx';
import MomentsGallery from './components/MomentsGallery.jsx';
import LocationFooter from './components/LocationFooter.jsx';

export default function App() {
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const [booking, setBooking] = useState({
    name: '',
    phone: '',
    date: tomorrow,
    guests: 2,
    slot: '4:00 PM – 6:00 PM',
    slotPeriod: 'Evening',
    pkg: 'pkg2',
    occasion: 'Birthday Surprise',
    champagne: false,
    note: ''
  });

  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleBookingChange = useCallback((patch) => {
    setBooking((prev) => ({ ...prev, ...patch }));
  }, []);

  // Redirect all external WhatsApp / Book CTAs straight to #booking so the user fills out the form first
  const handleGoToBookingForm = useCallback(() => {
    const el = document.getElementById('booking');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => {
        const nameInput = document.getElementById('waName');
        if (nameInput) nameInput.focus({ preventScroll: true });
      }, 450);
    }
  }, []);

  const total = packages[booking.pkg].price + (booking.champagne ? 500 : 0);

  return (
    <div className="swsc-app">
      <AmbientOceanBg />
      <Navbar total={total} scrolled={scrolled} onGoToBooking={handleGoToBookingForm} />

      <main className="site-foreground-flow">
        <ScrollVoyageSection onGoToBooking={handleGoToBookingForm} />

        <CharterBookingFlow
          booking={booking}
          onChangeBooking={handleBookingChange}
          onGoToBooking={handleGoToBookingForm}
        />

        <MomentsGallery
          onChangeBooking={handleBookingChange}
          onGoToBooking={handleGoToBookingForm}
        />

        <LocationFooter onGoToBooking={handleGoToBookingForm} />
      </main>

      {/* Mobile Sticky Bottom Conversion Dock (redirects to form to fill details) */}
      <div className="mobile-sticky-wa-bar" role="region" aria-label="Quick Booking Form Bar">
        <div className="msw-info">
          <strong>{formatINR(total)}/-</strong>
          <span>{booking.slotPeriod} • {booking.slot}</span>
        </div>
        <button type="button" className="msw-btn" onClick={handleGoToBookingForm}>
          Book via WhatsApp →
        </button>
      </div>
    </div>
  );
}
