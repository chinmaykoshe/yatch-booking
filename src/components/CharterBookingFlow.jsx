import { useState, useRef, useEffect } from 'react';
import {
  occasions,
  packages,
  slotGroups,
  whatsappDisplay
} from '../data/charterData.js';
import {
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  formatDateLabel,
  formatINR
} from '../utils/whatsapp.js';

export default function CharterBookingFlow({
  booking,
  onChangeBooking,
  onGoToBooking
}) {
  const [expandedPkg, setExpandedPkg] = useState({ pkg1: false, pkg2: false });
  const [openSlotDetails, setOpenSlotDetails] = useState({});
  const [copied, setCopied] = useState(false);
  const [formNotice, setFormNotice] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [showMsgPreview, setShowMsgPreview] = useState(false);
  const [activeStep, setActiveStep] = useState('packages');

  const nameRef = useRef(null);
  const phoneRef = useRef(null);

  // Highlight the active step in the stepper bar as the user scrolls through 01 -> 02 -> 03
  useEffect(() => {
    const ids = ['packages', 'slots', 'booking'];
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target?.id) setActiveStep(visible.target.id);
      },
      { threshold: [0.25, 0.55], rootMargin: '-80px 0px -30% 0px' }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const pkg1 = packages.pkg1;
  const pkg2 = packages.pkg2;
  const activePkg = packages[booking.pkg];
  const total = activePkg.price + (booking.champagne ? 500 : 0);
  const waMessage = buildWhatsAppMessage(booking);
  const waUrl = buildWhatsAppUrl(booking);

  const togglePkg = (id) => setExpandedPkg((prev) => ({ ...prev, [id]: !prev[id] }));
  const togglePeriod = (period) => setOpenSlotDetails((p) => ({ ...p, [period]: !p[period] }));

  const scrollToStep = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(waMessage);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = waMessage;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 3500);
  };

  const validateAndLaunchWhatsApp = () => {
    if (!booking.name.trim()) {
      setFormNotice('Please enter your name before sending your booking on WhatsApp.');
      nameRef.current?.focus();
      return;
    }
    if (!booking.phone.trim()) {
      setFormNotice('Please enter your phone / WhatsApp number before sending.');
      phoneRef.current?.focus();
      return;
    }
    if (!agreedTerms) {
      setFormNotice('Please confirm the charter & safety guidelines checkbox.');
      return;
    }
    setFormNotice('');
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleSubmitSend = (e) => {
    e.preventDefault();
    validateAndLaunchWhatsApp();
  };

  return (
    <section className="charter-flow-band">
      <div className="container">
        {/* Live Connected Step Progress Bar */}
        <div className="flow-stepper-bar" role="navigation" aria-label="Booking Steps">
          <button
            type="button"
            className={`flow-step-pill ${activeStep === 'packages' ? 'is-active' : ''}`}
            onClick={() => scrollToStep('packages')}
          >
            <span className="fsp-num">01</span>
            <div className="fsp-text">
              <span>Package & Theme</span>
              <strong>{activePkg.shortName}{booking.champagne ? ' + Champagne' : ''} • {booking.occasion}</strong>
            </div>
          </button>

          <span className="flow-step-arrow" aria-hidden="true">→</span>

          <button
            type="button"
            className={`flow-step-pill ${activeStep === 'slots' ? 'is-active' : ''}`}
            onClick={() => scrollToStep('slots')}
          >
            <span className="fsp-num">02</span>
            <div className="fsp-text">
              <span>Sail Slot</span>
              <strong>{booking.slotPeriod} • {booking.slot}</strong>
            </div>
          </button>

          <span className="flow-step-arrow" aria-hidden="true">→</span>

          <button
            type="button"
            className={`flow-step-pill is-cta ${activeStep === 'booking' ? 'is-active' : ''}`}
            onClick={onGoToBooking}
          >
            <span className="fsp-num">03</span>
            <div className="fsp-text">
              <span>WhatsApp Booking</span>
              <strong>{formatINR(total)}/- • Enter Details</strong>
            </div>
          </button>
        </div>

        {/* STEP 01: PACKAGES & THEME */}
        <div id="packages" className="flow-step-block">
          <div className="section-flow-head left">
            <span className="eyebrow-gold">STEP 01 • PRIVATE CHARTERS</span>
            <h2 className="section-title-light">Select Your Celebration Package</h2>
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
                    className={`arrow-disclosure-btn ${expandedPkg[key] ? 'is-open' : ''}`}
                    aria-expanded={expandedPkg[key]}
                    onClick={() => togglePkg(key)}
                  >
                    <span>Inclusions ({data.includes.length})</span>
                    <span className="chev-glyph" aria-hidden="true">›</span>
                  </button>

                  {expandedPkg[key] && (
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
                    <span className="sum-lbl">{activePkg.shortName} Estimate</span>
                    <strong className="sum-val">{formatINR(total)}/-</strong>
                  </div>
                  <button type="button" className="btn-wa-card" onClick={() => scrollToStep('slots')}>
                    Next: Choose Sail Slot <span aria-hidden="true">›</span>
                  </button>
                </div>
              </div>
            </article>
          </div>
        </div>

        {/* STEP 02: SAIL SLOTS (DIRECTLY CONNECTED BELOW PACKAGES) */}
        <div id="slots" className="flow-step-block">
          <div className="section-flow-head left">
            <span className="eyebrow-gold">STEP 02 • DAILY DEPARTURES • 2 HOURS</span>
            <h2 className="section-title-light">Choose Your Sail Slot</h2>
          </div>

          <div className="slot-groups-grid">
            {slotGroups.map((grp) => {
              const isOpen = !!openSlotDetails[grp.period];
              return (
                <div key={grp.period} className="slot-period-card">
                  <div className="sp-head">
                    <span className="sp-icon">{grp.icon}</span>
                    <div className="sp-head-title">
                      <h3>{grp.period}</h3>
                    </div>
                    <button
                      type="button"
                      className={`sp-arrow-btn ${isOpen ? 'is-open' : ''}`}
                      aria-label={`Toggle ${grp.period} slot details`}
                      aria-expanded={isOpen}
                      onClick={() => togglePeriod(grp.period)}
                    >
                      <span className="chev-glyph" aria-hidden="true">›</span>
                    </button>
                  </div>

                  {isOpen && <p className="sp-summary-note">{grp.summary}</p>}

                  <div className="sp-buttons">
                    {grp.slots.map((slot) => {
                      const isActive = booking.slot === slot.time;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          className={`slot-select-btn ${isActive ? 'active' : ''}`}
                          onClick={() => onChangeBooking({ slot: slot.time, slotPeriod: grp.period })}
                        >
                          <span className="ss-time">{slot.time}</span>
                          {isActive && <span className="ss-active-badge">Selected ✓</span>}
                          {isOpen && <span className="ss-tag">{slot.tag}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* STEP 03: STREAMLINED GUEST DETAILS + LIVE WHATSAPP PASS */}
        <div id="booking" className="flow-step-block flow-step-final">
          <div className="section-flow-head left">
            <span className="eyebrow-gold">STEP 03 • WHATSAPP RESERVATION • {whatsappDisplay}</span>
            <h2 className="section-title-light">Enter Guest Details & Send Request</h2>
          </div>

          <div className="booking-unified-card">
            <div className="wa-form-panel">
              {/* Compact Live Selection Chips (No Redundant Form Controls!) */}
              <div className="booking-selection-strip">
                <button type="button" className="bss-chip" onClick={() => scrollToStep('packages')}>
                  <div className="bss-top"><span>Package</span><em>Edit</em></div>
                  <strong>{activePkg.shortName}{booking.champagne ? ' + Champagne' : ''}</strong>
                </button>
                <button type="button" className="bss-chip" onClick={() => scrollToStep('packages')}>
                  <div className="bss-top"><span>Occasion</span><em>Edit</em></div>
                  <strong>{booking.occasion}</strong>
                </button>
                <button type="button" className="bss-chip" onClick={() => scrollToStep('slots')}>
                  <div className="bss-top"><span>Slot</span><em>Edit</em></div>
                  <strong>{booking.slotPeriod} • {booking.slot}</strong>
                </button>
              </div>

              <form onSubmit={handleSubmitSend} className="wa-form" noValidate>
                <div className="wa-row-2">
                  <div className="wa-field">
                    <label htmlFor="waName">Full Name *</label>
                    <input
                      ref={nameRef}
                      id="waName"
                      type="text"
                      placeholder="e.g., Rohan & Meera"
                      value={booking.name}
                      onChange={(e) => { setFormNotice(''); onChangeBooking({ name: e.target.value }); }}
                      required
                    />
                  </div>

                  <div className="wa-field">
                    <label htmlFor="waPhone">Phone / WhatsApp *</label>
                    <input
                      ref={phoneRef}
                      id="waPhone"
                      type="tel"
                      placeholder="+91 98XXX XXXXX"
                      value={booking.phone}
                      onChange={(e) => { setFormNotice(''); onChangeBooking({ phone: e.target.value }); }}
                      required
                    />
                  </div>
                </div>

                <div className="wa-row-2">
                  <div className="wa-field">
                    <label htmlFor="waDate">Sail Date *</label>
                    <input
                      id="waDate"
                      type="date"
                      min={new Date().toISOString().split('T')[0]}
                      value={booking.date}
                      onChange={(e) => onChangeBooking({ date: e.target.value })}
                      required
                    />
                  </div>

                  <div className="wa-field">
                    <label>Guests (2–6)</label>
                    <div className="guest-stepper">
                      <button
                        type="button"
                        aria-label="Decrease guests"
                        onClick={() => onChangeBooking({ guests: Math.max(2, booking.guests - 1) })}
                      >
                        −
                      </button>
                      <span>{booking.guests} People</span>
                      <button
                        type="button"
                        aria-label="Increase guests"
                        onClick={() => onChangeBooking({ guests: Math.min(6, booking.guests + 1) })}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                <div className="wa-field">
                  <label htmlFor="waNote">Custom Banner / Cake Note</label>
                  <input
                    id="waNote"
                    type="text"
                    placeholder="Optional (e.g., Happy Birthday Meera)"
                    value={booking.note}
                    onChange={(e) => onChangeBooking({ note: e.target.value })}
                  />
                </div>

                <label className="wa-consent-check">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => { setFormNotice(''); setAgreedTerms(e.target.checked); }}
                  />
                  <span>Confirm slot availability & harbour safety terms apply.</span>
                </label>

                {formNotice && (
                  <div className="wa-form-notice" role="alert">{formNotice}</div>
                )}

                <div className="wa-actions-row">
                  <button type="submit" className="btn-send-whatsapp">
                    <span>Send on WhatsApp • {formatINR(total)}/- →</span>
                  </button>
                  <button type="button" className="btn-copy-msg" onClick={handleCopy}>
                    {copied ? 'Copied ✓' : 'Copy'}
                  </button>
                </div>
              </form>
            </div>

            <div className="wa-pass-col">
              <div className="luxury-boarding-pass">
                <div className="lbp-head">
                  <div>
                    <span>SEA WAVE SAILING CLUB</span>
                    <h3>Private Charter Summary</h3>
                  </div>
                  <span className="lbp-badge">2-HR PRIVATE</span>
                </div>

                <div className="lbp-route">
                  <div>
                    <strong>JETTY 05</strong>
                    <span>Gateway of India</span>
                  </div>
                  <div className="lbp-line">— — —</div>
                  <div className="text-right">
                    <strong>DEEP SEA</strong>
                    <span>2–6 Guests</span>
                  </div>
                </div>

                <div className="lbp-grid">
                  <div><span>Guest</span><strong>{booking.name ? `${booking.name} (${booking.guests})` : `Enter Name (${booking.guests} Guests)`}</strong></div>
                  <div><span>Date</span><strong>{formatDateLabel(booking.date)}</strong></div>
                  <div><span>Slot</span><strong>{booking.slotPeriod} • {booking.slot}</strong></div>
                  <div><span>Occasion</span><strong>{booking.occasion}</strong></div>
                </div>

                <div className="lbp-inc">
                  <span>{activePkg.shortName}{booking.champagne ? ' + Fruit Champagne' : ''}</span>
                  <p>{[...activePkg.includes, booking.champagne ? 'Fruit Champagne' : null].filter(Boolean).join(' • ')}</p>
                </div>

                <div className="lbp-cut"></div>

                <div className="lbp-foot">
                  <div>
                    <span>Total Estimate</span>
                    <strong>{formatINR(total)}/-</strong>
                  </div>
                  <button
                    type="button"
                    className="lbp-wa-link"
                    onClick={validateAndLaunchWhatsApp}
                  >
                    Open WhatsApp ↗
                  </button>
                </div>
              </div>

              <button
                type="button"
                className={`arrow-disclosure-btn dark full ${showMsgPreview ? 'is-open' : ''}`}
                aria-expanded={showMsgPreview}
                onClick={() => setShowMsgPreview((v) => !v)}
              >
                <span>WhatsApp Message Preview</span>
                <span className="chev-glyph" aria-hidden="true">›</span>
              </button>

              {showMsgPreview && (
                <div className="wa-preview-bubble">
                  <div className="wpb-head">
                    <span>To: {whatsappDisplay}</span>
                    <span>Plain Text</span>
                  </div>
                  <pre>{waMessage}</pre>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
