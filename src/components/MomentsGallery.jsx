import { useState } from 'react';
import { galleryItems } from '../data/charterData.js';

export default function MomentsGallery({ onChangeBooking, onGoToBooking }) {
  const [filter, setFilter] = useState('all');
  const [lightboxItem, setLightboxItem] = useState(null);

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
    <section id="gallery" className="gallery-band">
      <div className="container">
        <div className="pin-board-header">
          <div className="pin-board-identity">
            <div className="pin-board-monogram" aria-hidden="true">SW</div>
            <div>
              <span className="eyebrow-gold">MOOD BOARD • {galleryItems.length} LOOKS</span>
              <h2 className="section-title-light">Moments Onboard</h2>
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
                <div className="pin-caption-hover">
                  <span>{item.tag}</span>
                  <strong>{item.title}</strong>
                  <em>Use This Setup ↗</em>
                </div>
              </div>
            </article>
          ))}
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
