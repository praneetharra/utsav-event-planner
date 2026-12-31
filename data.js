// Utsav event planner: reference lists and the sample data the draft starts with.
// Everything here is made up for the demo. Phone numbers and emails are placeholders.
window.UTSAV = (() => {
  const CATS = [
    { id: 'photography', name: 'Photography', color: '#7a1233' },
    { id: 'catering', name: 'Catering', color: '#a34a06' },
    { id: 'decor', name: 'Decor', color: '#c2410c' },
    { id: 'venue', name: 'Venue', color: '#6b2d12' },
    { id: 'makeup', name: 'Makeup & mehendi', color: '#9d174d' },
    { id: 'music', name: 'Music & DJ', color: '#3f2a7a' },
    { id: 'invites', name: 'Invitations', color: '#14532d' },
    { id: 'other', name: 'Other services', color: '#3f3f46' }
  ];

  // Inner SVG for 24x24 line icons.
  const ICONS = {
    photography: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7l1.5-3h5L16 7"/><circle cx="12" cy="13.5" r="3.5"/>',
    catering: '<path d="M3 12h18a9 9 0 0 1-18 0z"/><path d="M8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4"/>',
    decor: '<circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="6" r="2.8"/><circle cx="17.6" cy="10" r="2.8"/><circle cx="15.5" cy="16.6" r="2.8"/><circle cx="8.5" cy="16.6" r="2.8"/><circle cx="6.4" cy="10" r="2.8"/>',
    venue: '<path d="M4 20V11h16v9M2 20h20M8 20v-5M12 20v-5M16 20v-5M6 11a6 6 0 0 1 12 0"/>',
    makeup: '<path d="M14 3l7 7-9 9-4 1 1-4z"/><path d="M12 5l7 7"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    invites: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    other: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
    guests: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2c3 .2 5.5 2.5 5.5 5.8"/>'
  };

  // Event types and the sub-events suggested for each ([name, ticked by default]).
  const TYPES = [
    { id: 'wedding', name: 'Wedding', example: "Priya & Arjun's wedding", subs: [['Engagement', 0], ['Mehendi', 0], ['Sangeeth', 1], ['Haldi', 1], ['Wedding day', 1], ['Reception', 1], ['Pre-wedding shoot', 0]] },
    { id: 'engagement', name: 'Engagement', example: "Meera & Kiran's engagement", subs: [['Ring ceremony', 1], ['Engagement party', 0]] },
    { id: 'birthday', name: 'Birthday', example: "Aarav's 5th birthday", subs: [['Birthday party', 1], ['Cake cutting', 0]] },
    { id: 'anniversary', name: 'Anniversary', example: "Mom and Dad's 25th anniversary", subs: [['Anniversary celebration', 1]] },
    { id: 'babyshower', name: 'Baby shower', example: "Divya's baby shower", subs: [['Baby shower', 1], ['Naming ceremony', 0]] },
    { id: 'housewarming', name: 'Housewarming', example: 'New home housewarming', subs: [['Puja', 1], ['Lunch', 1]] },
    { id: 'corporate', name: 'Corporate event', example: 'Annual team offsite', subs: [['Main event', 1], ['Dinner', 0]] },
    { id: 'other', name: 'Other', example: 'Family get-together', subs: [['Main event', 1]] }
  ];

  const CITIES = ['Hyderabad', 'Bengaluru', 'Chennai', 'Mumbai', 'Delhi', 'Pune', 'Kolkata', 'Vijayawada', 'Visakhapatnam'];

  const UNITS = ['per event', 'per day', 'per plate', 'per shoot', 'per hour', 'per card', 'per person', 'package'];

  // Sample vendors. Every vendor can log in with its email and the password demo123.
  const VENDORS = [
    { biz: 'Lens & Light Studio', owner: 'Ravi', email: 'lens@example.com', phone: '+91 90000 10001', city: 'Hyderabad', area: 'Banjara Hills',
      about: 'A team of four photographers and two filmmakers covering weddings across Telangana and Andhra.',
      portfolios: [
        { title: 'Candid wedding photography', cat: 'photography', price: 60000, unit: 'per day', desc: 'Natural, unposed coverage of every ceremony, from the Haldi splash to the Reception send-off. Two photographers, edited gallery in three weeks.', highlights: ['Two photographers', '600+ edited photos', 'Online gallery for family'] },
        { title: 'Pre-wedding shoots', cat: 'photography', price: 35000, unit: 'per shoot', desc: 'Half-day shoot at a location you pick in and around Hyderabad, with outfit changes and a short teaser reel.', highlights: ['Up to 3 outfits', '60-second teaser', 'Location scouting'] }
      ] },
    { biz: 'Godavari Caterers', owner: 'Lakshmi', email: 'godavari@example.com', phone: '+91 90000 10002', city: 'Hyderabad', area: 'Kukatpally',
      about: 'Andhra and Telangana wedding menus, cooked fresh at the venue.',
      portfolios: [
        { title: 'South Indian wedding feast', cat: 'catering', price: 650, unit: 'per plate', desc: 'A full traditional meal served on banana leaf or buffet, with pulihora, gongura, two curries, payasam and more.', highlights: ['Veg and non-veg menus', 'Tasting session', 'Serving staff included'] },
        { title: 'Live counters & chaat', cat: 'catering', price: 350, unit: 'per plate', desc: 'Dosa, pani puri and jalebi counters that keep Sangeeth and Mehendi guests happy through the evening.', highlights: ['4 live counters', 'Evening events', 'Kids menu'] }
      ] },
    { biz: 'Marigold Mantra Decor', owner: 'Swathi', email: 'marigold@example.com', phone: '+91 90000 10003', city: 'Hyderabad', area: 'Jubilee Hills',
      about: 'Flower-first decor for home functions and big venues.',
      portfolios: [
        { title: 'Haldi & Mehendi decor', cat: 'decor', price: 80000, unit: 'per event', desc: 'Marigold drapes, floor seating, swings and photo corners in yellow and green.', highlights: ['Fresh marigold', 'Photo booth', 'Set up in 4 hours'] },
        { title: 'Mandap and stage design', cat: 'decor', price: 250000, unit: 'per event', desc: 'Custom mandap and reception stage with lighting, entry arch and aisle flowers.', highlights: ['3D design preview', 'Lighting included', 'Entry arch'] }
      ] },
    { biz: 'Rhythm Republic', owner: 'Karthik', email: 'rhythm@example.com', phone: '+91 90000 10004', city: 'Hyderabad', area: 'Gachibowli',
      about: 'DJs, choreographers and sound for Sangeeth nights.',
      portfolios: [
        { title: 'Sangeeth DJ & choreography', cat: 'music', price: 45000, unit: 'per event', desc: 'A DJ with full sound and lights, plus three rehearsal sessions for family dance performances.', highlights: ['3 rehearsals', 'Sound and lights', 'Custom song mixes'] }
      ] },
    { biz: 'Henna by Sana', owner: 'Sana', email: 'henna@example.com', phone: '+91 90000 10005', city: 'Hyderabad', area: 'Tolichowki',
      about: 'Bridal and guest mehendi, traditional and modern patterns.',
      portfolios: [
        { title: 'Bridal mehendi', cat: 'makeup', price: 15000, unit: 'per event', desc: 'Full hands and feet bridal designs, with two artists for guests on the same day.', highlights: ['Organic henna', '2 guest artists', 'Name hidden in the design'] }
      ] },
    { biz: 'Lotus Lawns', owner: 'Prakash', email: 'lotus@example.com', phone: '+91 90000 10006', city: 'Hyderabad', area: 'Shamshabad',
      about: 'Open lawns and a covered hall near the airport road.',
      portfolios: [
        { title: 'Open lawn for 1,000 guests', cat: 'venue', price: 300000, unit: 'per day', desc: 'Two acres of lawn with a covered dining area, bridal rooms and parking for 300 cars.', highlights: ['1,000 guests', 'Bridal rooms', 'Parking for 300 cars'] }
      ] },
    { biz: 'Frame Story Films', owner: 'Nikhil', email: 'framestory@example.com', phone: '+91 90000 10007', city: 'Bengaluru', area: 'Indiranagar',
      about: 'Cinematic wedding films with drone coverage.',
      portfolios: [
        { title: 'Wedding films & teasers', cat: 'photography', price: 90000, unit: 'per event', desc: 'A 5-minute highlight film, a full-length edit and a teaser for social media.', highlights: ['Drone coverage', 'Highlight film', 'Same-day teaser'] }
      ] },
    { biz: 'Udupi Grand Caterers', owner: 'Shankar', email: 'udupi@example.com', phone: '+91 90000 10008', city: 'Bengaluru', area: 'Jayanagar',
      about: 'Pure vegetarian Udupi-style catering for 50 to 2,000 guests.',
      portfolios: [
        { title: 'Traditional banana-leaf meals', cat: 'catering', price: 550, unit: 'per plate', desc: 'Twenty-item Udupi meal with holige, bisi bele bath and filter coffee.', highlights: ['Pure vegetarian', '20 items', 'Filter coffee counter'] }
      ] },
    { biz: 'Petal & Pine', owner: 'Ananya', email: 'petalpine@example.com', phone: '+91 90000 10009', city: 'Bengaluru', area: 'Whitefield',
      about: 'Themed decor for birthdays, baby showers and small functions.',
      portfolios: [
        { title: 'Birthday and baby shower themes', cat: 'decor', price: 25000, unit: 'per event', desc: 'Balloon arches, backdrops, cake tables and return-gift corners in the theme you choose.', highlights: ['30+ themes', 'Balloon arch', 'Cake table styling'] }
      ] },
    { biz: 'Kalyana Clicks', owner: 'Murugan', email: 'kalyana@example.com', phone: '+91 90000 10010', city: 'Chennai', area: 'T. Nagar',
      about: 'Traditional and candid photography for Tamil weddings.',
      portfolios: [
        { title: 'Traditional + candid combo', cat: 'photography', price: 50000, unit: 'per day', desc: 'One traditional and one candid photographer, with a printed album.', highlights: ['Printed album', 'Two photographers', 'Muhurtham coverage'] }
      ] },
    { biz: 'Mylapore Mahal', owner: 'Geetha', email: 'mylapore@example.com', phone: '+91 90000 10011', city: 'Chennai', area: 'Mylapore',
      about: 'An air-conditioned wedding hall with a dining hall below.',
      portfolios: [
        { title: 'Banquet hall for 600 guests', cat: 'venue', price: 180000, unit: 'per day', desc: 'AC hall with stage, dining for 300 at a time and rooms for both families.', highlights: ['600 guests', 'Dining for 300', 'Family rooms'] }
      ] },
    { biz: 'Glam by Riya', owner: 'Riya', email: 'glam@example.com', phone: '+91 90000 10012', city: 'Mumbai', area: 'Bandra',
      about: 'Bridal and party makeup, HD and airbrush.',
      portfolios: [
        { title: 'Bridal makeup, HD and airbrush', cat: 'makeup', price: 35000, unit: 'per event', desc: 'Bridal makeup and hair with a trial session, plus draping for two outfits.', highlights: ['Trial session', 'Hair and draping', 'Travels to venue'] }
      ] },
    { biz: 'The Tiffin Table', owner: 'Farhan', email: 'tiffin@example.com', phone: '+91 90000 10013', city: 'Mumbai', area: 'Andheri',
      about: 'Party buffets for homes and small halls.',
      portfolios: [
        { title: 'Birthday party buffets', cat: 'catering', price: 450, unit: 'per plate', desc: 'Kid-friendly and grown-up menus, from pav bhaji to pasta, set up and cleared by our team.', highlights: ['Kids menu', 'Set-up and clearing', 'From 40 guests'] }
      ] },
    { biz: 'Shaadi Beats', owner: 'Harpreet', email: 'beats@example.com', phone: '+91 90000 10014', city: 'Delhi', area: 'Lajpat Nagar',
      about: 'Live bands and dhol for baraats and Sangeeths.',
      portfolios: [
        { title: 'Live band & dhol', cat: 'music', price: 70000, unit: 'per event', desc: 'A six-piece band for the Sangeeth and two dhol players for the baraat.', highlights: ['Six-piece band', 'Baraat dhol', 'Bollywood and Punjabi sets'] }
      ] },
    { biz: 'PaperLeaf Invites', owner: 'Neha', email: 'paperleaf@example.com', phone: '+91 90000 10015', city: 'Delhi', area: 'Karol Bagh',
      about: 'Printed and digital invitations, shipped across India.',
      portfolios: [
        { title: 'Custom wedding invitations', cat: 'invites', price: 120, unit: 'per card', desc: 'Designed to your story, printed on handmade paper, with a matching digital invite for WhatsApp.', highlights: ['Handmade paper', 'Digital version', 'Ships across India'] }
      ] }
  ];

  // What a customer and a vendor work out together, by service. Each field is [key, label, hint].
  const BRIEFS = {
    photography: { fields: [['style', 'Photography style', 'Candid, traditional, cinematic, or a mix'], ['poses', 'Pose and shot ideas', 'Couple entry, family groups, ring close-up, dance floor'], ['costumes', 'Outfits and costumes', 'Who wears what, and colours to plan around'], ['locations', 'Location spots', 'Garden arch at sunset, terrace, stage backdrop'], ['timeline', 'Timings and must-capture moments', 'When to arrive, rituals that cannot be missed']], list: 'Shot list', listHint: 'e.g. Haldi splash close-ups', refs: 'Reference photos: poses, outfits, location spots' },
    catering: { fields: [['people', 'Number of people', 'e.g. 250 adults and 30 children'], ['style', 'Serving style', 'Buffet, banana leaf, live counters'], ['area', 'Catering area arrangement', 'Dining layout, counters, seating, water and wash area'], ['dietary', 'Dietary needs', 'Jain, no onion or garlic, allergies'], ['timeline', 'Serving times', 'e.g. dinner from 8 PM to 11 PM']], list: 'Menu items', listHint: 'e.g. Gongura pachadi', refs: 'Reference photos: dishes, counters, area layout' },
    decor: { fields: [['theme', 'Theme and colours', 'e.g. yellow and green with marigold'], ['areas', 'Areas to decorate', 'Entrance, stage, seating, photo corner'], ['flowers', 'Flowers and materials', 'Fresh or artificial, any you want to avoid'], ['setup', 'Set-up and clearing times', 'When the venue is free for set-up']], list: 'Decor items', listHint: 'e.g. Swing for the bride', refs: 'Reference photos: themes, stage, entrance' },
    venue: { fields: [['guests', 'Guests expected', ''], ['layout', 'Layout and seating', 'Stage, dining, rooms for families'], ['timings', 'Booking times', 'Check-in, event, check-out'], ['rules', 'Venue rules', 'Music cut-off, outside caterers, decor limits'], ['parking', 'Parking and access', '']], list: 'Requirements', listHint: 'e.g. Generator backup', refs: 'Reference photos: halls, lawns, layouts' },
    makeup: { fields: [['looks', 'Looks wanted', 'Natural, glam, traditional'], ['outfits', 'Outfits and jewellery', ''], ['people', 'Who needs to get ready', 'Bride, mother, sisters'], ['timing', 'Start time and place', '']], list: 'People to get ready', listHint: 'e.g. Bride, 6 AM', refs: 'Reference photos: looks, mehendi designs' },
    music: { fields: [['performances', 'Performances', 'Family dances, couple dance, solo songs'], ['songs', 'Song requests', ''], ['equipment', 'Sound and equipment', 'Mics, screens, lights'], ['timing', 'Programme timings', '']], list: 'Song list', listHint: 'e.g. Couple dance song', refs: 'Reference photos and videos: stage, lighting' },
    invites: { fields: [['wording', 'Wording and languages', 'Telugu and English'], ['quantity', 'Quantity', ''], ['design', 'Design ideas', 'Colours, motifs, photos'], ['delivery', 'Delivery', 'Printed, digital, both']], list: 'Proofs to check', listHint: 'e.g. Spelling of grandparents\' names', refs: 'Reference photos: designs you like' },
    other: { fields: [['needs', 'What you need', ''], ['timing', 'Timings', ''], ['place', 'Where', '']], list: 'Items', listHint: 'Add an item', refs: 'Reference photos' }
  };


  // Stock photos for the hosted site (Unsplash License: free to use, no permission needed).
  // The claude.ai preview can't load outside images, so the app falls back to drawn art there.
  const PH = {
    canopy: '1727430256509-0f897d6f4765', ceremony: '1587271636175-90d58cdad458', ritual: '1587271407850-8d438ca9fdf2',
    couple: '1599462616558-2b75fd26a283', river: '1630526720753-aa4e71acf67d', couple2: '1665960213508-48f07086d49c',
    bride: '1610173827043-9db50e0d8ef9', bride2: '1610047614301-13c63f00c032',
    henna: '1621801306185-8c0ccf9c8eb8', henna2: '1505932794465-147d1f1b2c97', henna3: '1771992226177-759e116e72f4',
    haldi: '1780227102903-956ab5da42d0', haldi2: '1670774837214-21b88943a6bb', haldi3: '1681717166573-f71589207785',
    dance: '1724847665609-c648e04dda32', dance2: '1587012521796-6359d3678f2a',
    thali: '1742281257687-092746ad6021', thali2: '1742281258189-3b933879867a', thali3: '1742281257707-0c7f7e5ca9c6', thali4: '1794468507547-1c193172d3c2',
    stage: '1745573673583-a51f665ae48e', stage2: '1591203281954-23fa2ff8ef18', stage3: '1745573674206-1d4805fcc427',
    garland: '1789971649652-ae5dfeeaa7b4', marigold: '1796374515459-c50496ff2456', arch: '1772127822552-ce9ef537bdcf',
    lawn: '1772127822562-a898d9f5733c', lawn2: '1772127822525-7eda37383b9f', lawn3: '1772127822514-682aeffcc0d3',
    dj: '1470225620780-dba8ba36b745', mixer: '1594623930572-300a3011d9ae',
    invite: '1721176487015-5408ae0e9bc2', invite2: '1632610992723-82d7c212f6d7',
    bday: '1741969494307-55394e3e4071', bday2: '1643175816971-a463dee6ae61', rings: '1697217866029-2aef7068ecee',
    diya: '1605292356183-a77d0a9c9d1d', diya2: '1577083753695-e010191bacb5',
    shooter: '1623783356340-95375aac85ce', camera: '1488684430052-f2d92fb178c2'
  };
  // Photo-style images made for this app (stored in img/, so they show everywhere, the claude.ai preview included).
  const LOCAL = {
    mandap: 'img/mandap.jpg', haldiP: 'img/haldi.jpg', mehendi: 'img/mehendi.jpg', sangeeth: 'img/sangeeth.jpg',
    reception: 'img/reception.jpg', feast: 'img/feast.jpg', decorP: 'img/decor.jpg', stageP: 'img/stage.jpg',
    venue: 'img/venue.jpg', cards: 'img/invitations.jpg', party: 'img/birthday.jpg', photog: 'img/photographer.jpg'
  };
  const photo = (k, w = 800) => LOCAL[k] || (PH[k] ? `https://images.unsplash.com/photo-${PH[k]}?auto=format&fit=crop&w=${w}&q=70` : '');
  // Photos for the sample portfolios, by title, and a few for each service.
  const PF_PHOTOS = {
    'Candid wedding photography': ['photog', 'mandap', 'couple', 'canopy', 'bride', 'river'],
    'Pre-wedding shoots': ['venue', 'photog', 'river', 'couple2', 'shooter'],
    'South Indian wedding feast': ['feast', 'thali', 'thali3', 'thali2'],
    'Live counters & chaat': ['reception', 'feast', 'thali2', 'thali4', 'thali'],
    'Haldi & Mehendi decor': ['decorP', 'haldiP', 'haldi2', 'garland', 'marigold'],
    'Mandap and stage design': ['mandap', 'stageP', 'ceremony', 'stage', 'arch'],
    'Sangeeth DJ & choreography': ['sangeeth', 'dance', 'dj', 'dance2'],
    'Bridal mehendi': ['mehendi', 'henna2', 'henna', 'henna3'],
    'Open lawn for 1,000 guests': ['venue', 'lawn', 'lawn2', 'lawn3'],
    'Wedding films & teasers': ['sangeeth', 'mandap', 'canopy', 'couple2', 'camera'],
    'Traditional banana-leaf meals': ['feast', 'thali4', 'thali3', 'thali'],
    'Birthday and baby shower themes': ['party', 'bday', 'bday2'],
    'Traditional + candid combo': ['haldiP', 'photog', 'ritual', 'couple', 'bride2'],
    'Banquet hall for 600 guests': ['reception', 'stageP', 'stage3', 'ritual', 'stage2'],
    'Bridal makeup, HD and airbrush': ['haldiP', 'mehendi', 'bride2', 'bride'],
    'Birthday party buffets': ['feast', 'party', 'thali2', 'bday'],
    'Live band & dhol': ['stageP', 'sangeeth', 'dance2', 'dj', 'mixer'],
    'Custom wedding invitations': ['cards', 'invite', 'invite2']
  };
  const CAT_PHOTOS = { photography: ['photog', 'shooter', 'camera'], catering: ['feast', 'thali'], decor: ['decorP', 'stage'], venue: ['venue', 'lawn'], makeup: ['mehendi', 'bride'], music: ['sangeeth', 'dj'], invites: ['cards', 'invite'], other: ['stageP', 'diya'] };
  // A photo for a ceremony or event by its name.
  function scenePhoto(name, w) {
    const k = String(name || '').toLowerCase();
    const key = /haldi/.test(k) ? 'haldiP' : /mehe?n?d|henna/.test(k) ? 'mehendi' : /sang|dance|music/.test(k) ? 'sangeeth' : /recep/.test(k) ? 'reception'
      : /engage|ring/.test(k) ? 'rings' : /birthday|cake/.test(k) ? 'party' : /anniv/.test(k) ? 'couple2' : /baby|naming/.test(k) ? 'diya2'
      : /house|puja/.test(k) ? 'diya' : /pre-wedding/.test(k) ? 'river' : /wedding|muhurt|mandap|shaadi/.test(k) ? 'mandap' : /corporate|office/.test(k) ? 'stageP' : '';
    return key ? photo(key, w) : '';
  }

  return { CATS, ICONS, TYPES, CITIES, UNITS, VENDORS, BRIEFS, PH, photo, PF_PHOTOS, CAT_PHOTOS, scenePhoto };
})();
