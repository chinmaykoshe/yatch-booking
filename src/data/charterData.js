export const whatsappNumber = '919833117471';
export const whatsappDisplay = '+91 98331 17471';

export const brand = {
  name: 'SEA WAVE',
  fullName: 'SEA WAVE SAILING CLUB',
  tagline: 'Your Celebration, Our Sailing Experience!',
  locationShort: 'Opposite Taj Hotel, Jetty No. 5, Gateway of India, Mumbai',
  locationFull: 'Opposite Taj Hotel, Near Gateway of India, Jetty No. 5, Mumbai.',
  mapsQuery: 'https://www.google.com/maps/search/?api=1&query=Sea+Wave+Sailing+Club+Gateway+of+India+Mumbai',
  capacity: '2–6 People',
  duration: '2 Hours',
  experience: 'Deep-Sea Boat Ride',
  whatsappNumber,
  whatsappDisplay
};

export const heroScenes = [
  {
    id: 0,
    label: 'Sailing',
    kicker: 'GATEWAY OF INDIA • JETTY NO. 5',
    title: 'SAILING'
  },
  {
    id: 1,
    label: 'Private Charter',
    kicker: '2–6 GUESTS • PRIVATE 2-HR RIDE',
    title: 'CELEBRATE'
  },
  {
    id: 2,
    label: 'Sunset & Twilight',
    kicker: 'OPPOSITE TAJ HOTEL • MUMBAI',
    title: 'HORIZON'
  }
];

export const voyageStages = [
  {
    id: 0,
    step: '01 / 04',
    timeBadge: '00:00 — Departure',
    title: 'Boarding at Jetty No. 5, Opposite Taj Hotel',
    desc: 'Step onto your decorated private yacht as your skipper departs Gateway of India into calm harbour waters.',
    distance: '0.0 NM',
    speed: '4.5 kt',
    heading: '215° SW',
    image: './assets/voyage/frame-1-departure.jpg'
  },
  {
    id: 1,
    step: '02 / 04',
    timeBadge: '00:35 — Open Sea',
    title: 'Gliding Across Deep-Sea Emerald Waters',
    desc: 'Catch steady coastal winds across the Arabian Sea while your personal playlist plays on the onboard speaker.',
    distance: '1.1 NM',
    speed: '8.2 kt',
    heading: '238° WSW',
    image: './assets/voyage/frame-2-cruising.jpg'
  },
  {
    id: 2,
    step: '03 / 04',
    timeBadge: '01:15 — Celebration Hour',
    title: 'Golden Hour Cake & Fruit Champagne Toast',
    desc: 'Pause in calm deep waters for cake cutting, snacks wooden-tray service, and golden-hour photography.',
    distance: '1.9 NM',
    speed: '5.8 kt',
    heading: '190° S',
    image: './assets/voyage/frame-3-golden-hour.jpg'
  },
  {
    id: 3,
    step: '04 / 04',
    timeBadge: '02:00 — Skyline Return',
    title: 'Twilight Return Past the Taj & Gateway',
    desc: 'Cruise back beneath warm deck lights with the illuminated Taj Mahal Palace framing your final moments.',
    distance: '2.6 NM',
    speed: '6.0 kt',
    heading: '042° NE',
    image: './assets/voyage/frame-4-twilight-taj.jpg'
  }
];

export const hotspots = [
  {
    id: 0,
    icon: 'bow',
    title: 'Bow Skyline',
    copy: 'Open-air bow facing Taj Hotel & Gateway.',
    pinPos: { top: '21%', left: '50%' },
    tiltX: 7,
    tiltY: 0
  },
  {
    id: 1,
    icon: 'decor',
    title: 'Decor & Roses',
    copy: 'Foil balloons, drapes & roses styled onboard.',
    pinPos: { top: '41%', left: '37%' },
    tiltX: 3,
    tiltY: -9
  },
  {
    id: 2,
    icon: 'snacks',
    title: 'Snacks Tray',
    copy: 'Drinking water, chips & Dark Fantasy tray.',
    pinPos: { top: '57%', left: '46%' },
    tiltX: -2,
    tiltY: -6
  },
  {
    id: 3,
    icon: 'toast',
    title: 'Cake & Toast',
    copy: 'Cake in Pkg 2; add Fruit Champagne for ₹500/-.',
    pinPos: { top: '58%', left: '58%' },
    tiltX: -2,
    tiltY: 8
  },
  {
    id: 4,
    icon: 'audio',
    title: 'Speaker',
    copy: 'Bluetooth speaker ready for your playlist.',
    pinPos: { top: '69%', left: '56%' },
    tiltX: -5,
    tiltY: 7
  },
  {
    id: 5,
    icon: 'crew',
    title: 'Private Crew',
    copy: 'Licensed skipper • 2 hours for 2–6 guests.',
    pinPos: { top: '81%', left: '50%' },
    tiltX: -8,
    tiltY: 0
  }
];

export const packages = {
  pkg1: {
    id: 'pkg1',
    badge: 'Package 1',
    name: 'Classic Celebration Sail',
    shortName: 'Package 1',
    price: 3500,
    image: './assets/pinterest-birthday-setup.jpg',
    desc: '2-hour private deep-sea ride for 2–6 people with refreshments, birthday & anniversary decorations, and speaker.',
    includes: [
      'Drinking Water',
      'Chips',
      'Dark Fantasy',
      'Birthday & Anniversary Decorations',
      'Speaker Available'
    ]
  },
  pkg2: {
    id: 'pkg2',
    badge: 'Package 2 • Most Popular',
    name: 'Grand Cake & Foil Charter',
    shortName: 'Package 2',
    price: 4500,
    image: './assets/pinterest-champagne-sunset.jpg',
    desc: 'Complete 2-hour private celebration featuring a celebration cake and metallic foil balloon decorations.',
    includes: [
      'Drinking Water',
      'Chips',
      'Dark Fantasy',
      'Celebration Cake',
      'Birthday & Anniversary Foil Decorations',
      'Speaker Available'
    ]
  }
};

export const occasions = [
  { id: 'Birthday Surprise', label: 'Birthday Surprise' },
  { id: 'Anniversary Celebration', label: 'Anniversary' },
  { id: 'Proposal / Marry Me', label: 'Proposal / Marry Me' },
  { id: 'Special Occasion Sail', label: 'Special Day' }
];

export const slotGroups = [
  {
    period: 'Morning',
    icon: '01',
    summary: 'Calm waters & crisp morning light',
    slots: [
      { time: '7:00 AM – 9:00 AM', tag: 'Early Sunrise Breeze', vibe: 'Calmest Tide • Soft Morning Light' },
      { time: '9:00 AM – 11:00 AM', tag: 'Morning Harbour', vibe: 'Bright Sky • Clear Taj Views' }
    ]
  },
  {
    period: 'Afternoon',
    icon: '02',
    summary: 'Open-sea sunshine & steady breeze',
    slots: [
      { time: '12:00 PM – 2:00 PM', tag: 'Midday Deep-Sea', vibe: 'Turquoise Swell • Steady Sails' },
      { time: '2:00 PM – 4:00 PM', tag: 'Afternoon Sail', vibe: 'Warm Sunlit Deck • Harbour Breeze' }
    ]
  },
  {
    period: 'Evening',
    icon: '03',
    summary: 'Golden sunset & skyline lights',
    slots: [
      { time: '4:00 PM – 6:00 PM', tag: 'Golden Sunset • Popular', vibe: 'Amber Horizon • Sunset Hour' },
      { time: '6:00 PM – 8:00 PM', tag: 'Twilight Skyline', vibe: 'Illuminated Gateway & Taj' }
    ]
  }
];

export const galleryItems = [
  {
    id: 'g1',
    cat: 'romance',
    tall: true,
    tag: 'AI Editorial • Proposal',
    title: 'Twilight Rose Petals & Fairy Lights on Bow',
    image: './assets/pinterest-proposal-dusk.jpg'
  },
  {
    id: 'g2',
    cat: 'birthday',
    tall: false,
    tag: 'AI Editorial • Package Tray',
    title: 'Water, Chips, Biscuits & Speaker Setup',
    image: './assets/pinterest-birthday-setup.jpg'
  },
  {
    id: 'g3',
    cat: 'romance',
    tall: true,
    tag: 'AI Editorial • Package 2 + Add-On',
    title: 'Golden Hour Cake & Fruit Champagne Toast',
    image: './assets/pinterest-champagne-sunset.jpg'
  },
  {
    id: 'g4',
    cat: 'birthday',
    tall: false,
    tag: 'Deck Decor Setup',
    title: 'Happy Birthday Foil Balloons & Snack Tray',
    image: './assets/gallery/birthday-deck.jpg'
  },
  {
    id: 'g5',
    cat: 'romance',
    tall: true,
    tag: 'Deck Decor Setup',
    title: 'Sunset "Marry Me" Letters & Heart Balloons',
    image: './assets/gallery/marry-me-sunset.jpg'
  },
  {
    id: 'g6',
    cat: 'harbour',
    tall: false,
    tag: 'AI Waterfront View',
    title: 'Twilight Sail Opposite Gateway & Taj',
    image: './assets/voyage/frame-4-twilight-taj.jpg'
  },
  {
    id: 'g7',
    cat: 'birthday',
    tall: true,
    tag: 'AI Editorial • Evening Deck',
    title: 'Rose-Gold Balloons, Roses & Harbour Lights',
    image: './assets/pinterest-celebration-deck.jpg'
  },
  {
    id: 'g8',
    cat: 'birthday',
    tall: false,
    tag: 'Deck Decor Setup',
    title: '25th Birthday Foil Setup Opposite Taj Hotel',
    image: './assets/gallery/birthday-25-taj.jpg'
  },
  {
    id: 'g9',
    cat: 'romance',
    tall: false,
    tag: 'Deck Decor Setup',
    title: '"I Love U" Red Foil Balloons & Rose Rail',
    image: './assets/gallery/love-taj.jpg'
  }
];

export const legalPolicies = {
  privacy: {
    title: 'Privacy & Data Handling Policy',
    updated: 'Effective December 2026',
    points: [
      'No Hidden Server Storage or Tracking: Details you enter in the booking form (Name, Contact Number, Preferred Date, and Celebration Note) are formatted locally inside your browser strictly to prepare your WhatsApp inquiry message.',
      'Direct Consent Before Messaging: We never send automated messages or store your phone number on third-party marketing lists. Clicking "Send on WhatsApp" only opens WhatsApp when you explicitly submit the form.',
      'Third-Party Services: Fonts are loaded from Google Fonts; clicking WhatsApp or Google Maps links transitions to those respective services under their own privacy policies.'
    ]
  },
  terms: {
    title: 'Charter Terms & Safety Guidelines',
    updated: 'Harbour Compliance • Mumbai',
    points: [
      'Slot Duration & Punctuality: Each private booking covers a 2-hour sailing experience from Jetty No. 5, Gateway of India (Opposite Taj Hotel). Guests are requested to arrive 15 minutes prior to their scheduled slot; late arrivals may reduce sailing time within the slot window.',
      'Capacity & Safety: Vessel capacity is strictly limited to 2–6 guests per private charter. Life jackets are provided onboard and all passengers must follow skipper and Maharashtra Maritime Board / Harbour Authority instructions.',
      'Refreshments & Add-On: Package pricing (₹3,500/- and ₹4,500/-) and the Fruit Champagne add-on (₹500/-, non-alcoholic sparkling beverage) are subject to advance slot confirmation.',
      'No Outside Hazardous Items: Fireworks, confetti cannons, illegal substances, and heavy glass items are prohibited onboard to protect marine safety.'
    ]
  },
  cancellation: {
    title: 'Booking Confirmation, Cancellation & Weather Policy',
    updated: 'Sea Wave Sailing Club',
    points: [
      'Slot Availability: Submitting a WhatsApp request checks real-time harbour slot availability; a booking is confirmed only once confirmed by Sea Wave Sailing Club.',
      'Weather & Tide Rescheduling: If the Coast Guard, Port Authority, or skipper advises against sailing due to high swells, heavy rain, or harbour restrictions, you will be offered a priority reschedule to the next available slot.',
      'Visual Representations: Certain editorial lifestyle and voyage previews displayed on this site are AI-generated visual illustrations alongside authentic deck decoration photographs.'
    ]
  }
};
