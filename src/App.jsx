import { useState, useEffect, useCallback } from 'react';
import { packages } from './data/charterData.js';
import { formatINR } from './utils/whatsapp.js';
import AmbientOceanBg from './components/AmbientOceanBg.jsx';
import Navbar from './components/Navbar.jsx';
import HeroSection from './components/HeroSection.jsx';
import AboutAndQuickSearch from './components/AboutAndQuickSearch.jsx';
import ScrollVoyageSection from './components/ScrollVoyageSection.jsx';
import YachtMotionExplorer from './components/YachtMotionExplorer.jsx';
import PackagesSection from './components/PackagesSection.jsx';
import TimeSlotsAndGallery from './components/TimeSlotsAndGallery.jsx';
import WhatsAppBooking from './components/WhatsAppBooking.jsx';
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

  const [whatsappOverride, setWhatsappOverride] = useState('');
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
        <HeroSection onGoToBooking={handleGoToBookingForm} />

        <AboutAndQuickSearch
          booking={booking}
          onChangeBooking={handleBookingChange}
          onGoToBooking={handleGoToBookingForm}
        />

        <ScrollVoyageSection />

        <YachtMotionExplorer />

        <PackagesSection
          booking={booking}
          onChangeBooking={handleBookingChange}
          onGoToBooking={handleGoToBookingForm}
        />

        <TimeSlotsAndGallery
          booking={booking}
          onChangeBooking={handleBookingChange}
          onGoToBooking={handleGoToBookingForm}
        />

        <WhatsAppBooking
          booking={booking}
          onChangeBooking={handleBookingChange}
          whatsappOverride={whatsappOverride}
          onChangeWhatsappOverride={setWhatsappOverride}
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
