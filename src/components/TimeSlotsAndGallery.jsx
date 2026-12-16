import { useState } from 'react';
import { galleryItems, slotGroups } from '../data/charterData.js';

export default function TimeSlotsAndGallery({
  booking,
  onChangeBooking,
  onGoToBooking
}) {
  const [filter, setFilter] = useState('all');
  const [lightboxItem, setLightboxItem] = useState(null);
  const [openSlotDetails, setOpenSlotDetails] = useState({});

  const togglePeriod = (period) => setOpenSlotDetails((p) => ({ ...p, [period]: !p[period] }));

  const applyVibeToBooking = (item) => {
    const occasion = item.cat === 'romance'
      ? 'Proposal / Marry Me'
      : item.cat === 'birthday'
      ? 'Birthday Surprise'
      : 'Special Occasion Sail';
    onChangeBooking({
      occasion,
      note: item.title
    });
    setLightboxItem(null);
    onGoToBooking();
  };

  const visibleGallery = filter === 'all'
    ? galleryItems
    : galleryItems.filter((item) => item.cat === filter);

  return (
    <section id="slots" className="slots-gallery-band">
      <div className="container">
        {/* Clean Time Slots Header */}
        <div className="split-header">
          <div>
            <span className="eyebrow-dot">DAILY DEPARTURES • 2 HOURS</span>
            <h2 className="editorial-heading">Choose Your Sail Slot</h2>
          </div>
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
                        {isOpen && <span className="ss-tag">{slot.tag}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="active-slot-ribbon">
          <div>
            <span className="ribbon-lbl">Selected:</span>
            <strong>{booking.slotPeriod} • {booking.slot}</strong>
          </div>
          <button type="button" className="ribbon-cta" onClick={onGoToBooking}>
            Book Slot ›
          </button>
        </div>

        {/* PINTEREST STYLE MOOD BOARD ("Moments Onboard") */}
        <div id="gallery" className="pinterest-board-section">
          <div className="pin-board-header">
            <div className="pin-board-identity">
              <div className="pin-board-monogram" aria-hidden="true">SW</div>
              <div>
                <span className="eyebrow-dot">MOOD BOARD • {galleryItems.length} LOOKS</span>
                <h2 className="editorial-heading">Moments Onboard</h2>
              </div>
            </div>

            <div className="pin-board-toolbar">
              <div className="gallery-filter-pills" role="tablist" aria-label="Filter gallery photos">
                {[
                  { id: 'all', label: 'All Photos' },
                  { id: 'birthday', label: 'Birthdays' },
                  { id: 'romance', label: 'Proposals & Romance' },
                  { id: 'harbour', label: 'Harbour Views' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`gf-pill ${filter === tab.id ? 'active' : ''}`}
                    onClick={() => setFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pinterest-waterfall">
            {visibleGallery.map((item) => (
              <article
                key={item.id}
                className="pin-card pin-photo-only"
                onClick={() => setLightboxItem(item)}
              >
                <div className="pin-media-wrap">
                  <img src={item.image} alt={item.title} />
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>

      {lightboxItem && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setLightboxItem(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" aria-label="Close" onClick={() => setLightboxItem(null)}>✕</button>
            <img src={lightboxItem.image} alt={lightboxItem.title} />
            <div className="modal-caption">
              <div>
                <span>{lightboxItem.tag}</span>
                <h4>{lightboxItem.title}</h4>
              </div>
              <div className="modal-pin-actions">
                <button
                  type="button"
                  className="btn-navy-solid"
                  onClick={() => applyVibeToBooking(lightboxItem)}
                >
                  Use This Setup →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
