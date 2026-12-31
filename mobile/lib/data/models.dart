import 'dart:math';

// The app keeps each row as the JSON map it came in, and these classes are views over the maps.
// That way any field the website adds later comes back unchanged when the phone saves.

typedef Json = Map<String, dynamic>;

final _rnd = Random.secure();
// Random UUID (version 4), the same kind of id the website makes with crypto.randomUUID().
String newId() {
  final b = List<int>.generate(16, (_) => _rnd.nextInt(256));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  final h = b.map((x) => x.toRadixString(16).padLeft(2, '0')).join();
  return '${h.substring(0, 8)}-${h.substring(8, 12)}-${h.substring(12, 16)}-${h.substring(16, 20)}-${h.substring(20)}';
}

num toNum(dynamic v) => v is num ? v : num.tryParse('${v ?? ''}') ?? 0;
String str(dynamic v) => v == null ? '' : '$v';
Json asMap(dynamic v) => v is Map ? Map<String, dynamic>.from(v) : <String, dynamic>{};
List<dynamic> asList(dynamic v) => v is List ? v : <dynamic>[];
// A deep copy through JSON-safe types, so later edits don't change a saved snapshot.
dynamic deepCopy(dynamic v) {
  if (v is Map) return {for (final e in v.entries) '${e.key}': deepCopy(e.value)};
  if (v is List) return [for (final x in v) deepCopy(x)];
  return v;
}

class Profile {
  final String id, role, email;
  String name, city;
  Profile({required this.id, required this.role, required this.email, required this.name, required this.city});
  bool get isVendor => role == 'vendor';
}

class Vendor {
  final Json m;
  Vendor(this.m);
  String get id => str(m['id']);
  String get userId => str(m['user_id']);
  String get business => str(m['business']);
  set business(String v) => m['business'] = v;
  String get phone => str(m['phone']);
  set phone(String v) => m['phone'] = v;
  String get email => str(m['email']);
  set email(String v) => m['email'] = v;
  String get city => str(m['city']);
  set city(String v) => m['city'] = v;
  String get area => str(m['area']);
  set area(String v) => m['area'] = v;
  String get about => str(m['about']);
  set about(String v) => m['about'] = v;
}

class Portfolio {
  final Json m;
  Portfolio(this.m);
  String get id => str(m['id']);
  String get vendorId => str(m['vendor_id']);
  String get title => str(m['title']);
  set title(String v) => m['title'] = v;
  String get cat => str(m['cat']).isEmpty ? 'other' : str(m['cat']);
  set cat(String v) => m['cat'] = v;
  String get city => str(m['city']);
  set city(String v) => m['city'] = v;
  String get area => str(m['area']);
  set area(String v) => m['area'] = v;
  num get price => toNum(m['price']);
  set price(num v) => m['price'] = v;
  String get unit => str(m['unit']).isEmpty ? 'per event' : str(m['unit']);
  set unit(String v) => m['unit'] = v;
  String get desc => str(m['descr']);
  set desc(String v) => m['descr'] = v;
  List<String> get highlights => asList(m['highlights']).map(str).where((s) => s.isNotEmpty).toList();
  set highlights(List<String> v) => m['highlights'] = v;
  // Photos the vendor uploaded: addresses in the photo bucket (or data: images from the browser-only demo).
  List<String> get images => asList(m['images']).map(str).where((s) => s.startsWith('http') || s.startsWith('data:image/')).toList();
  set images(List<String> v) => m['images'] = v;
  DateTime? get created => DateTime.tryParse(str(m['created_at']));
}

class Item {
  final Json m;
  Item(this.m);
  String get text => str(m['text']);
  set text(String v) => m['text'] = v;
  bool get done => m['done'] == true;
  set done(bool v) => m['done'] = v;
}

class Guest {
  final Json m;
  Guest(this.m);
  String get name => str(m['name']);
  set name(String v) => m['name'] = v;
  String get phone => str(m['phone']);
  set phone(String v) => m['phone'] = v;
  String get side => str(m['side']);
  set side(String v) => m['side'] = v;
  int get count => max(1, toNum(m['count']).toInt());
  set count(int v) => m['count'] = v;
  String get rsvp => str(m['rsvp']).isEmpty ? 'pending' : str(m['rsvp']);
  set rsvp(String v) => m['rsvp'] = v;
}

// A vendor added to a section: just the portfolio and whether it's shortlisted or booked.
// The working details live in the arrangement row.
class SecVendor {
  final Json m;
  SecVendor(this.m);
  String get pid => str(m['pid']);
  String get status => str(m['status']).isEmpty ? 'shortlisted' : str(m['status']);
  set status(String v) => m['status'] = v;
  bool get booked => status == 'booked';
}

class Section {
  final Json m;
  Section(this.m);
  static Json make(String title, {String? cat, String kind = 'plan'}) => {
    'id': newId(),
    'title': title,
    'cat': cat,
    'kind': kind,
    'status': 'todo',
    'budget': 0,
    'notes': '',
    'items': [],
    'vendors': [],
    'guests': [],
    'expected': 0,
  };
  String get id => str(m['id']);
  String get title => str(m['title']);
  set title(String v) => m['title'] = v;
  String? get cat => m['cat'] == null || str(m['cat']).isEmpty ? null : str(m['cat']);
  set cat(String? v) => m['cat'] = v;
  String get kind => str(m['kind']).isEmpty ? 'plan' : str(m['kind']);
  bool get isGuests => kind == 'guests';
  String get status => str(m['status']).isEmpty ? 'todo' : str(m['status']);
  set status(String v) => m['status'] = v;
  num get budget => toNum(m['budget']);
  set budget(num v) => m['budget'] = v;
  String get notes => str(m['notes']);
  set notes(String v) => m['notes'] = v;
  int get expected => toNum(m['expected']).toInt();
  set expected(int v) => m['expected'] = v;
  List<dynamic> _list(String k) => (m[k] is List) ? m[k] as List : (m[k] = <dynamic>[]);
  List<Item> get items => _list('items').map((x) => Item(asMapRef(x))).toList();
  List<SecVendor> get vendors => _list('vendors').map((x) => SecVendor(asMapRef(x))).toList();
  List<Guest> get guests => _list('guests').map((x) => Guest(asMapRef(x))).toList();
  List<dynamic> get rawItems => _list('items');
  List<dynamic> get rawVendors => _list('vendors');
  List<dynamic> get rawGuests => _list('guests');
  int get invited => guests.fold(0, (a, g) => a + g.count);
  int get coming => guests.where((g) => g.rsvp == 'yes').fold(0, (a, g) => a + g.count);
  int get notReplied => guests.where((g) => g.rsvp == 'pending').fold(0, (a, g) => a + g.count);
}

// Returns the same map object when it already is one, so edits land in the parent list.
Json asMapRef(dynamic x) => x is Map<String, dynamic> ? x : (x is Map ? Map<String, dynamic>.from(x) : <String, dynamic>{});

class Sub {
  final Json m;
  Sub(this.m);
  static Json make(String name, {String date = ''}) => {
    'id': newId(),
    'name': name,
    'date': date,
    'time': '',
    'venue': '',
    'sections': [
      Section.make('Photography', cat: 'photography'),
      Section.make('Catering', cat: 'catering'),
      Section.make('Decor', cat: 'decor'),
      Section.make('Guest list', kind: 'guests'),
    ],
  };
  String get id => str(m['id']);
  String get name => str(m['name']);
  set name(String v) => m['name'] = v;
  String get date => str(m['date']);
  set date(String v) => m['date'] = v;
  String get time => str(m['time']);
  set time(String v) => m['time'] = v;
  String get venue => str(m['venue']);
  set venue(String v) => m['venue'] = v;
  List<dynamic> get rawSections => (m['sections'] is List) ? m['sections'] as List : (m['sections'] = <dynamic>[]);
  List<Section> get sections => rawSections.map((x) => Section(asMapRef(x))).toList();
  Section? section(String id) => sections.where((s) => s.id == id).firstOrNull;
}

class EventM {
  final Json m;
  // True for a stand-in made from an arrangement's saved context, for vendors and helpers
  // who can see one vendor's details but not the event itself.
  final bool proxy;
  EventM(this.m, {this.proxy = false}) {
    // Make sure nested lists and maps are mutable maps of the right type.
    m['subs'] = [for (final s in asList(m['subs'])) _fixSub(s)];
  }
  static Json _fixSub(dynamic s) {
    final sub = Map<String, dynamic>.from(s as Map);
    sub['sections'] = [
      for (final c in asList(sub['sections']))
        () {
          final sec = Map<String, dynamic>.from(c as Map);
          for (final k in ['items', 'vendors', 'guests']) {
            sec[k] = [for (final x in asList(sec[k])) x is Map ? Map<String, dynamic>.from(x) : x];
          }
          return sec;
        }(),
    ];
    return sub;
  }

  String get id => str(m['id']);
  String get customerId => str(m['customer_id']);
  String get ownerName => str(m['owner_name']);
  String get type => str(m['type']).isEmpty ? 'other' : str(m['type']);
  set type(String v) => m['type'] = v;
  String get name => str(m['name']);
  set name(String v) => m['name'] = v;
  String get date => str(m['date']);
  set date(String v) => m['date'] = v;
  String get city => str(m['city']);
  set city(String v) => m['city'] = v;
  num get budget => toNum(m['budget']);
  set budget(num v) => m['budget'] = v;
  List<dynamic> get rawSubs => m['subs'] as List;
  List<Sub> get subs => rawSubs.map((x) => Sub(asMapRef(x))).toList();
  Sub? sub(String id) => subs.where((s) => s.id == id).firstOrNull;
  DateTime? get created => DateTime.tryParse(str(m['created_at']));

  // The first date among the event and its ceremonies, for sorting.
  String get firstDate {
    final ds = [date, ...subs.map((s) => s.date)].where((d) => d.isNotEmpty).toList()..sort();
    return ds.isEmpty ? '' : ds.first;
  }

  // The row as saved: section vendors carry only the portfolio and its status, like the website.
  Json toRow() {
    final subsOut = [
      for (final s in subs)
        {
          ...s.m,
          'sections': [
            for (final c in s.sections)
              {
                ...c.m,
                'vendors': [
                  for (final v in c.vendors) {'pid': v.pid, 'status': v.status},
                ],
              },
          ],
        },
    ];
    return {
      'id': id,
      'customer_id': customerId,
      'owner_name': ownerName,
      'type': type,
      'name': name,
      'date': date,
      'city': city,
      'budget': budget,
      'subs': deepCopy(subsOut),
    };
  }
}

class EventStats {
  num planned = 0;
  int vendors = 0, booked = 0, secs = 0, secsDone = 0, todos = 0, todosDone = 0, pct = 0;
  int invited = 0, coming = 0, expected = 0;
  String guestSub = '';
}

EventStats statsOf(EventM e) {
  final st = EventStats();
  double prog = 0;
  for (final s in e.subs) {
    int inv = 0, com = 0, exp = 0;
    for (final c in s.sections) {
      st.planned += c.budget;
      st.vendors += c.vendors.length;
      st.booked += c.vendors.where((v) => v.booked).length;
      st.secs++;
      prog += c.status == 'done'
          ? 1
          : c.status == 'doing'
          ? .5
          : 0;
      if (c.status == 'done') st.secsDone++;
      st.todos += c.items.length;
      st.todosDone += c.items.where((i) => i.done).length;
      if (c.isGuests) {
        exp = max(exp, c.expected);
        inv += c.invited;
        com += c.coming;
      }
    }
    if (inv > st.invited || (st.invited == 0 && exp > st.expected)) {
      st.invited = inv;
      st.coming = com;
      st.expected = exp;
      st.guestSub = s.name;
    }
  }
  st.pct = st.secs == 0 ? 0 : (prog / st.secs * 100).round();
  return st;
}

class Share {
  final Json m;
  Share(this.m);
  String get id => str(m['id']);
  String get eventId => str(m['event_id']);
  String get scope => str(m['scope']);
  String? get sub => m['sub'] == null ? null : str(m['sub']);
  String? get sec => m['sec'] == null ? null : str(m['sec']);
  String? get pid => m['pid'] == null ? null : str(m['pid']);
  String get email => str(m['email']).toLowerCase();
  String get name => str(m['name']).isEmpty ? email : str(m['name']);
  String get role => str(m['role']);
  set role(String v) => m['role'] = v;
  String get byName => str(m['by_name']);
  bool matchesArr(String ev, String sub, String sec, String pid) => scope == 'arr' && eventId == ev && this.sub == sub && this.sec == sec && this.pid == pid;
}

String arrKey(String ev, String sub, String sec, String pid) => '$ev|$sub|$sec|$pid';

class RefPhoto {
  final Json m;
  RefPhoto(this.m);
  String get src => str(m['src']);
  String get caption => str(m['caption']);
  set caption(String v) => m['caption'] = v;
  String get by => str(m['by']);
  String get side => str(m['side']);
}

class Deal {
  final Json m;
  Deal(this.m);
  String get price => str(m['price']);
  String get advance => str(m['advance']);
  String get includes => str(m['includes']);
  String get terms => str(m['terms']);
  bool get okCustomer => m['okCustomer'] == true;
  bool get okVendor => m['okVendor'] == true;
  bool get both => okCustomer && okVendor;
  static const termKeys = ['price', 'advance', 'includes', 'terms'];
}

// One vendor's working details in one section: the brief, list, photos and agreement.
class Arrangement {
  final Json m;
  Arrangement(this.m) {
    m['brief'] = asMap(m['brief']);
    m['list'] = [
      for (final x in asList(m['list'])) x is Map ? Map<String, dynamic>.from(x) : {'text': str(x), 'done': false},
    ];
    m['refs'] = [
      for (final x in asList(m['refs']))
        if (x is Map) Map<String, dynamic>.from(x),
    ];
    m['deal'] = asMap(m['deal']);
    m['ctx'] = asMap(m['ctx']);
  }
  String get eventId => str(m['event_id']);
  String get sub => str(m['sub']);
  String get sec => str(m['sec']);
  String get pid => str(m['pid']);
  String get key => arrKey(eventId, sub, sec, pid);
  Json get brief => m['brief'] as Json;
  List<dynamic> get rawList => m['list'] as List;
  List<Item> get list => rawList.map((x) => Item(asMapRef(x))).toList();
  List<dynamic> get rawRefs => m['refs'] as List;
  List<RefPhoto> get refs => rawRefs.map((x) => RefPhoto(asMapRef(x))).toList();
  Json get dealMap => m['deal'] as Json;
  Deal get deal => Deal(dealMap);
  Json get ctx => m['ctx'] as Json;
  String get eventName => str(ctx['event_name']);
  String get subName => str(ctx['sub_name']);
  String get subDate => str(ctx['sub_date']);
  String get subTime => str(ctx['sub_time']);
  String get venue => str(ctx['venue']);
  String get secTitle => str(ctx['sec_title']);
  String get ownerName => str(ctx['owner_name']);
  String get customerId => str(ctx['customer_id']);
  String get status => str(ctx['status']).isEmpty ? 'shortlisted' : str(ctx['status']);
  String get type => str(ctx['type']);
  DateTime? get updated => DateTime.tryParse(str(m['updated_at']));
}

class Message {
  final Json m;
  Message(this.m);
  String get id => str(m['id']);
  String get side => str(m['by_side']);
  String get name => str(m['name']);
  String get body => str(m['body']);
  DateTime get at => DateTime.tryParse(str(m['at']))?.toLocal() ?? DateTime.now();
  String get author => str(m['author']);
  bool get pending => m['_pending'] == true;
}
