import 'package:material_ui/material_ui.dart';

// Reference lists, kept in step with data.js on the website.

class Cat {
  final String id, name;
  final Color color;
  final IconData icon;
  const Cat(this.id, this.name, this.color, this.icon);
}

const cats = <Cat>[
  Cat('photography', 'Photography', Color(0xFF7A1233), Icons.photo_camera_outlined),
  Cat('catering', 'Catering', Color(0xFFA34A06), Icons.restaurant_outlined),
  Cat('decor', 'Decor', Color(0xFFC2410C), Icons.local_florist_outlined),
  Cat('venue', 'Venue', Color(0xFF6B2D12), Icons.account_balance_outlined),
  Cat('makeup', 'Makeup & mehendi', Color(0xFF9D174D), Icons.brush_outlined),
  Cat('music', 'Music & DJ', Color(0xFF3F2A7A), Icons.music_note_outlined),
  Cat('invites', 'Invitations', Color(0xFF14532D), Icons.mail_outline),
  Cat('other', 'Other services', Color(0xFF3F3F46), Icons.auto_awesome_outlined),
];
Cat catOf(String? id) => cats.firstWhere((c) => c.id == id, orElse: () => cats.last);

class EventType {
  final String id, name, example;
  final IconData icon;
  final List<(String, bool)> subs;
  const EventType(this.id, this.name, this.example, this.icon, this.subs);
}

const eventTypes = <EventType>[
  EventType('wedding', 'Wedding', "Priya & Arjun's wedding", Icons.favorite_outline, [
    ('Engagement', false),
    ('Mehendi', false),
    ('Sangeeth', true),
    ('Haldi', true),
    ('Wedding day', true),
    ('Reception', true),
    ('Pre-wedding shoot', false),
  ]),
  EventType('engagement', 'Engagement', "Meera & Kiran's engagement", Icons.diamond_outlined, [('Ring ceremony', true), ('Engagement party', false)]),
  EventType('birthday', 'Birthday', "Aarav's 5th birthday", Icons.cake_outlined, [('Birthday party', true), ('Cake cutting', false)]),
  EventType('anniversary', 'Anniversary', "Mom and Dad's 25th anniversary", Icons.favorite_border, [('Anniversary celebration', true)]),
  EventType('babyshower', 'Baby shower', "Divya's baby shower", Icons.child_friendly_outlined, [('Baby shower', true), ('Naming ceremony', false)]),
  EventType('housewarming', 'Housewarming', 'New home housewarming', Icons.cottage_outlined, [('Puja', true), ('Lunch', true)]),
  EventType('corporate', 'Corporate event', 'Annual team offsite', Icons.flag_outlined, [('Main event', true), ('Dinner', false)]),
  EventType('other', 'Other', 'Family get-together', Icons.auto_awesome_outlined, [('Main event', true)]),
];
EventType typeOf(String? id) => eventTypes.firstWhere((t) => t.id == id, orElse: () => eventTypes.last);

const cities = ['Hyderabad', 'Bengaluru', 'Chennai', 'Mumbai', 'Delhi', 'Pune', 'Kolkata', 'Vijayawada', 'Visakhapatnam'];
const units = ['per event', 'per day', 'per plate', 'per shoot', 'per hour', 'per card', 'per person', 'package'];

// What a customer and a vendor work out together, by service.
class BriefField {
  final String key, label, hint;
  const BriefField(this.key, this.label, this.hint);
}

class BriefSpec {
  final List<BriefField> fields;
  final String list, listHint, refs;
  const BriefSpec(this.fields, this.list, this.listHint, this.refs);
}

const briefs = <String, BriefSpec>{
  'photography': BriefSpec(
    [
      BriefField('style', 'Photography style', 'Candid, traditional, cinematic, or a mix'),
      BriefField('poses', 'Pose and shot ideas', 'Couple entry, family groups, ring close-up, dance floor'),
      BriefField('costumes', 'Outfits and costumes', 'Who wears what, and colours to plan around'),
      BriefField('locations', 'Location spots', 'Garden arch at sunset, terrace, stage backdrop'),
      BriefField('timeline', 'Timings and must-capture moments', 'When to arrive, rituals that cannot be missed'),
    ],
    'Shot list',
    'e.g. Haldi splash close-ups',
    'Reference photos: poses, outfits, location spots',
  ),
  'catering': BriefSpec(
    [
      BriefField('people', 'Number of people', 'e.g. 250 adults and 30 children'),
      BriefField('style', 'Serving style', 'Buffet, banana leaf, live counters'),
      BriefField('area', 'Catering area arrangement', 'Dining layout, counters, seating, water and wash area'),
      BriefField('dietary', 'Dietary needs', 'Jain, no onion or garlic, allergies'),
      BriefField('timeline', 'Serving times', 'e.g. dinner from 8 PM to 11 PM'),
    ],
    'Menu items',
    'e.g. Gongura pachadi',
    'Reference photos: dishes, counters, area layout',
  ),
  'decor': BriefSpec(
    [
      BriefField('theme', 'Theme and colours', 'e.g. yellow and green with marigold'),
      BriefField('areas', 'Areas to decorate', 'Entrance, stage, seating, photo corner'),
      BriefField('flowers', 'Flowers and materials', 'Fresh or artificial, any you want to avoid'),
      BriefField('setup', 'Set-up and clearing times', 'When the venue is free for set-up'),
    ],
    'Decor items',
    'e.g. Swing for the bride',
    'Reference photos: themes, stage, entrance',
  ),
  'venue': BriefSpec(
    [
      BriefField('guests', 'Guests expected', ''),
      BriefField('layout', 'Layout and seating', 'Stage, dining, rooms for families'),
      BriefField('timings', 'Booking times', 'Check-in, event, check-out'),
      BriefField('rules', 'Venue rules', 'Music cut-off, outside caterers, decor limits'),
      BriefField('parking', 'Parking and access', ''),
    ],
    'Requirements',
    'e.g. Generator backup',
    'Reference photos: halls, lawns, layouts',
  ),
  'makeup': BriefSpec(
    [
      BriefField('looks', 'Looks wanted', 'Natural, glam, traditional'),
      BriefField('outfits', 'Outfits and jewellery', ''),
      BriefField('people', 'Who needs to get ready', 'Bride, mother, sisters'),
      BriefField('timing', 'Start time and place', ''),
    ],
    'People to get ready',
    'e.g. Bride, 6 AM',
    'Reference photos: looks, mehendi designs',
  ),
  'music': BriefSpec(
    [
      BriefField('performances', 'Performances', 'Family dances, couple dance, solo songs'),
      BriefField('songs', 'Song requests', ''),
      BriefField('equipment', 'Sound and equipment', 'Mics, screens, lights'),
      BriefField('timing', 'Programme timings', ''),
    ],
    'Song list',
    'e.g. Couple dance song',
    'Reference photos and videos: stage, lighting',
  ),
  'invites': BriefSpec(
    [
      BriefField('wording', 'Wording and languages', 'Telugu and English'),
      BriefField('quantity', 'Quantity', ''),
      BriefField('design', 'Design ideas', 'Colours, motifs, photos'),
      BriefField('delivery', 'Delivery', 'Printed, digital, both'),
    ],
    'Proofs to check',
    "e.g. Spelling of grandparents' names",
    'Reference photos: designs you like',
  ),
  'other': BriefSpec(
    [BriefField('needs', 'What you need', ''), BriefField('timing', 'Timings', ''), BriefField('place', 'Where', '')],
    'Items',
    'Add an item',
    'Reference photos',
  ),
};
BriefSpec briefOf(String? cat) => briefs[cat] ?? briefs['other']!;

// ---------- pictures ----------
// The 12 photo-style images made for the website ship inside the app. Free Unsplash photos
// (Unsplash License) fill out galleries when the phone is online, as they do on the website.
const _local = {
  'mandap': 'assets/img/mandap.jpg',
  'haldiP': 'assets/img/haldi.jpg',
  'mehendi': 'assets/img/mehendi.jpg',
  'sangeeth': 'assets/img/sangeeth.jpg',
  'reception': 'assets/img/reception.jpg',
  'feast': 'assets/img/feast.jpg',
  'decorP': 'assets/img/decor.jpg',
  'stageP': 'assets/img/stage.jpg',
  'venue': 'assets/img/venue.jpg',
  'cards': 'assets/img/invitations.jpg',
  'party': 'assets/img/birthday.jpg',
  'photog': 'assets/img/photographer.jpg',
};
const _unsplash = {
  'canopy': '1727430256509-0f897d6f4765',
  'ceremony': '1587271636175-90d58cdad458',
  'ritual': '1587271407850-8d438ca9fdf2',
  'couple': '1599462616558-2b75fd26a283',
  'river': '1630526720753-aa4e71acf67d',
  'couple2': '1665960213508-48f07086d49c',
  'bride': '1610173827043-9db50e0d8ef9',
  'bride2': '1610047614301-13c63f00c032',
  'henna': '1621801306185-8c0ccf9c8eb8',
  'henna2': '1505932794465-147d1f1b2c97',
  'henna3': '1771992226177-759e116e72f4',
  'haldi': '1780227102903-956ab5da42d0',
  'haldi2': '1670774837214-21b88943a6bb',
  'haldi3': '1681717166573-f71589207785',
  'dance': '1724847665609-c648e04dda32',
  'dance2': '1587012521796-6359d3678f2a',
  'thali': '1742281257687-092746ad6021',
  'thali2': '1742281258189-3b933879867a',
  'thali3': '1742281257707-0c7f7e5ca9c6',
  'thali4': '1794468507547-1c193172d3c2',
  'stage': '1745573673583-a51f665ae48e',
  'stage2': '1591203281954-23fa2ff8ef18',
  'stage3': '1745573674206-1d4805fcc427',
  'garland': '1789971649652-ae5dfeeaa7b4',
  'marigold': '1796374515459-c50496ff2456',
  'arch': '1772127822552-ce9ef537bdcf',
  'lawn': '1772127822562-a898d9f5733c',
  'lawn2': '1772127822525-7eda37383b9f',
  'lawn3': '1772127822514-682aeffcc0d3',
  'dj': '1470225620780-dba8ba36b745',
  'mixer': '1594623930572-300a3011d9ae',
  'invite': '1721176487015-5408ae0e9bc2',
  'invite2': '1632610992723-82d7c212f6d7',
  'bday': '1741969494307-55394e3e4071',
  'bday2': '1643175816971-a463dee6ae61',
  'rings': '1697217866029-2aef7068ecee',
  'diya': '1605292356183-a77d0a9c9d1d',
  'diya2': '1577083753695-e010191bacb5',
  'shooter': '1623783356340-95375aac85ce',
  'camera': '1488684430052-f2d92fb178c2',
};

// An image source: an asset path, or an https address.
String photo(String key, {int w = 900}) {
  final l = _local[key];
  if (l != null) return l;
  final u = _unsplash[key];
  return u == null ? '' : 'https://images.unsplash.com/photo-$u?auto=format&fit=crop&w=$w&q=70';
}

const pfPhotoKeys = <String, List<String>>{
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
  'Custom wedding invitations': ['cards', 'invite', 'invite2'],
};
const catPhotoKeys = <String, List<String>>{
  'photography': ['photog', 'shooter', 'camera'],
  'catering': ['feast', 'thali'],
  'decor': ['decorP', 'stage'],
  'venue': ['venue', 'lawn'],
  'makeup': ['mehendi', 'bride'],
  'music': ['sangeeth', 'dj'],
  'invites': ['cards', 'invite'],
  'other': ['stageP', 'diya'],
};
String catPhoto(String? cat) => photo((catPhotoKeys[cat] ?? catPhotoKeys['other']!).first);

// A photo for a ceremony or event, matched on its name as the website does.
String scenePhoto(String name) {
  final k = name.toLowerCase();
  String key = '';
  if (RegExp('haldi').hasMatch(k)) {
    key = 'haldiP';
  } else if (RegExp(r'mehe?n?d|henna').hasMatch(k)) {
    key = 'mehendi';
  } else if (RegExp('sang|dance|music').hasMatch(k)) {
    key = 'sangeeth';
  } else if (RegExp('recep').hasMatch(k)) {
    key = 'reception';
  } else if (RegExp('engage|ring').hasMatch(k)) {
    key = 'rings';
  } else if (RegExp('birthday|cake').hasMatch(k)) {
    key = 'party';
  } else if (RegExp('anniv').hasMatch(k)) {
    key = 'couple2';
  } else if (RegExp('baby|naming').hasMatch(k)) {
    key = 'diya2';
  } else if (RegExp('house|puja').hasMatch(k)) {
    key = 'diya';
  } else if (RegExp('pre-wedding').hasMatch(k)) {
    key = 'river';
  } else if (RegExp('wedding|muhurt|mandap|shaadi').hasMatch(k)) {
    key = 'mandap';
  } else if (RegExp('corporate|office').hasMatch(k)) {
    key = 'stageP';
  }
  return key.isEmpty ? '' : photo(key);
}

// Bundled images only, for places that must look right offline (the welcome screen, empty states).
String localScene(String name) {
  final s = scenePhoto(name);
  return s.startsWith('assets/') ? s : '';
}
