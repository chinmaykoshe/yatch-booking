import { packages, whatsappNumber } from '../data/charterData.js';

export function formatINR(amount) {
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}

export function formatDateLabel(isoDate) {
  if (!isoDate) return 'Flexible / To Confirm';
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

export function buildWhatsAppMessage(booking) {
  const pkg = packages[booking.pkg];
  const total = pkg.price + (booking.champagne ? 500 : 0);
  const lines = [
    '*SEA WAVE SAILING CLUB - YACHT BOOKING REQUEST*',
    '',
    `Name: ${booking.name ? booking.name.trim() : '[Please enter your name]'}`,
    `Phone: ${booking.phone ? booking.phone.trim() : '[Please enter your phone]'}`,
    `Date: ${formatDateLabel(booking.date)}`,
    `Slot: ${booking.slotPeriod} (${booking.slot})`,
    `Guests: ${booking.guests} People (2-6 Cap. | 2-Hr Private Ride)`,
    `Occasion: ${booking.occasion}`,
    `Package: ${pkg.shortName} - ${pkg.name} (${formatINR(pkg.price)}/-)`,
    `Fruit Champagne: ${booking.champagne ? 'Yes (+ ₹500/-)' : 'No'}`,
    booking.note && booking.note.trim() ? `Custom Note: ${booking.note.trim()}` : null,
    'Onboard Speaker: Included',
    `Total Estimate: ${formatINR(total)}/-`,
    'Location: Opposite Taj Hotel, Near Gateway of India, Jetty No. 5, Mumbai.',
    '',
    'Please confirm slot availability for my private sail.'
  ].filter((line) => line !== null);

  return lines.join('\n');
}

export function buildWhatsAppUrl(booking, overrideNumber) {
  const message = buildWhatsAppMessage(booking);
  const encoded = encodeURIComponent(message);
  const cleanNum = (overrideNumber || whatsappNumber || '').replace(/\D/g, '');
  if (cleanNum.length >= 10) {
    return `https://wa.me/${cleanNum}?text=${encoded}`;
  }
  return `https://api.whatsapp.com/send?text=${encoded}`;
}
