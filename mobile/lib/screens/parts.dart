import 'package:material_ui/material_ui.dart';

import '../data/catalog.dart';
import '../data/models.dart';
import '../data/store.dart';
import '../theme.dart';
import '../widgets/common.dart';

void push(BuildContext context, Widget page) => Navigator.of(context).push(MaterialPageRoute(builder: (_) => page));

String pfCover(AppStore s, Portfolio p) => pfGallery(p).first;

// A portfolio's photos: the vendor's own uploads, or the sample photos for its title or service.
List<String> pfGallery(Portfolio p) {
  if (p.images.isNotEmpty) return p.images;
  final keys = pfPhotoKeys[p.title];
  if (keys != null) return keys.map((k) => photo(k)).where((x) => x.isNotEmpty).toList();
  final pool = catPhotoKeys[p.cat] ?? catPhotoKeys['other']!;
  return [photo(pool[p.title.length % pool.length])];
}

String priceText(Portfolio p) => p.price > 0 ? 'From ${money(p.price)} ${p.unit}' : 'Price on request';

class EventCard extends StatelessWidget {
  const EventCard({super.key, required this.e, required this.onTap, this.badge, this.fill = false});
  final EventM e;
  final VoidCallback onTap;
  final String? badge;
  // True inside a box of fixed height (the home screen's row of events): the photo takes the spare room.
  final bool fill;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    final st = statsOf(e);
    final t = typeOf(e.type);
    final when = e.firstDate;
    final corner = badge ?? (when.isNotEmpty ? untilText(when) : null);
    final photo = Stack(
      fit: StackFit.expand,
      children: [
        Pic(eventPhoto(e.type), icon: t.icon),
        const Scrim(strength: .6),
        Positioned(
          left: 14,
          top: 12,
          child: Pill(t.name, color: Colors.white, bg: Colors.black.withValues(alpha: .35), icon: t.icon),
        ),
        if (corner != null)
          Positioned(
            right: 12,
            top: 12,
            child: Pill(corner, color: const Color(0xFF2A1A00), bg: UC.gold),
          ),
        Positioned(
          left: 14,
          right: 14,
          bottom: 12,
          child: Text(
            e.name,
            style: display(23, color: Colors.white),
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
          ),
        ),
      ],
    );
    return UCard(
      padding: EdgeInsets.zero,
      onTap: onTap,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          if (fill) Expanded(child: photo) else SizedBox(height: 150, child: photo),
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 12, 14, 14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  children: [
                    Icon(Icons.event_outlined, size: 16, color: u.muted),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        [if (when.isNotEmpty) fmtDateLong(when) else 'Date not set', if (e.city.isNotEmpty) e.city].join(' · '),
                        style: TextStyle(fontSize: 13, color: u.ink2, fontWeight: FontWeight.w600),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(child: Bar(st.pct)),
                    const SizedBox(width: 10),
                    Text(
                      '${st.pct}% planned',
                      style: TextStyle(fontSize: 12.5, color: u.muted, fontWeight: FontWeight.w700),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(
                  '${plural(e.subs.length, 'ceremony', 'ceremonies')} · ${plural(st.booked, 'vendor booked', 'vendors booked')}${e.budget > 0 ? ' · ${moneyShort(e.budget)} budget' : ''}',
                  style: TextStyle(fontSize: 12.5, color: u.muted),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// A ceremony as a row: photo, name, date and how far along it is.
class SubTile extends StatelessWidget {
  const SubTile({super.key, required this.e, required this.s, required this.onTap});
  final EventM e;
  final Sub s;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    final secs = s.sections;
    final done = secs.where((c) => c.status == 'done').length;
    final vend = secs.fold<int>(0, (a, c) => a + c.vendors.length);
    final d = parseDate(s.date);
    return UCard(
      padding: EdgeInsets.zero,
      onTap: onTap,
      child: SizedBox(
        height: 116,
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SizedBox(
              width: 108,
              child: Stack(
                fit: StackFit.expand,
                children: [
                  Pic(scene(s.name, e.type), icon: typeOf(e.type).icon),
                  if (d != null)
                    Positioned(
                      left: 8,
                      top: 8,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(10)),
                        child: Column(
                          children: [
                            Text('${d.day}', style: display(17, color: UC.rani, height: 1)),
                            Text(
                              monShort(d).toUpperCase(),
                              style: const TextStyle(fontSize: 9.5, fontWeight: FontWeight.w800, color: UC.rani700, letterSpacing: .6),
                            ),
                          ],
                        ),
                      ),
                    ),
                ],
              ),
            ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(14, 12, 10, 12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      s.name,
                      style: display(18, color: u.ink),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 3),
                    Text(
                      [
                        if (s.date.isNotEmpty) '${weekday(d!)}${s.time.isNotEmpty ? ', ${fmtTime(s.time)}' : ''}' else 'Date not set',
                        if (s.venue.isNotEmpty) s.venue,
                      ].join(' · '),
                      style: TextStyle(fontSize: 12.5, color: u.muted, fontWeight: FontWeight.w600),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        Expanded(child: Bar(secs.isEmpty ? 0 : (done * 100 ~/ secs.length), height: 6)),
                        const SizedBox(width: 8),
                        Text(
                          '$done/${secs.length} · ${plural(vend, 'vendor', 'vendors')}',
                          style: TextStyle(fontSize: 11.5, color: u.muted, fontWeight: FontWeight.w700),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: Icon(Icons.chevron_right_rounded, color: u.faint),
            ),
          ],
        ),
      ),
    );
  }
}

class PortfolioCard extends StatelessWidget {
  const PortfolioCard({super.key, required this.p, required this.onTap, this.compact = false});
  final Portfolio p;
  final VoidCallback onTap;
  final bool compact;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    final s = context.store;
    final v = s.vendorOf(p);
    final c = catOf(p.cat);
    return UCard(
      padding: EdgeInsets.zero,
      onTap: onTap,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (compact) Expanded(child: _cover(s, p, c)) else AspectRatio(aspectRatio: 16 / 9, child: _cover(s, p, c)),
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 10, 12, 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  p.title,
                  style: TextStyle(fontSize: compact ? 14 : 15.5, fontWeight: FontWeight.w800, color: u.ink),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 2),
                Text(
                  [
                    v?.business ?? '',
                    [p.area, p.city].where((x) => x.isNotEmpty).join(', '),
                  ].where((x) => x.isNotEmpty).join(' · '),
                  style: TextStyle(fontSize: 12.5, color: u.muted),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 6),
                Text(
                  priceText(p),
                  style: TextStyle(fontSize: 13, color: u.rani, fontWeight: FontWeight.w800),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

Widget _cover(AppStore s, Portfolio p, Cat c) => Stack(
  fit: StackFit.expand,
  children: [
    Pic(pfCover(s, p), icon: c.icon, tint: c.color),
    Positioned(
      left: 10,
      top: 10,
      child: Pill(c.name, color: Colors.white, bg: Colors.black.withValues(alpha: .4), icon: c.icon),
    ),
  ],
);

// One vendor's details in someone's plan, as a row (vendor dashboard, shared-with-me lists).
class ArrTile extends StatelessWidget {
  const ArrTile({super.key, required this.a, required this.onTap, this.showVendor = true});
  final Arrangement a;
  final VoidCallback onTap;
  final bool showVendor;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    final s = context.store;
    final p = s.pfById(a.pid);
    final v = s.vendorOf(p);
    final n = s.messagesFor(a).length;
    final c = catOf(p?.cat);
    return UCard(
      padding: const EdgeInsets.all(12),
      onTap: onTap,
      child: Row(
        children: [
          SizedBox(
            width: 64,
            height: 64,
            child: Pic(scene(a.subName, a.type), icon: c.icon, tint: c.color, radius: 14),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${a.subName}: ${a.secTitle}',
                  style: TextStyle(fontWeight: FontWeight.w800, color: u.ink, fontSize: 15),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 2),
                Text(
                  showVendor ? '${v?.business ?? p?.title ?? 'Vendor'} · ${a.eventName}' : '${a.ownerName.isEmpty ? 'Customer' : a.ownerName} · ${a.eventName}',
                  style: TextStyle(fontSize: 12.5, color: u.muted),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  children: [
                    vendorPill(context, a.status),
                    if (a.subDate.isNotEmpty) Pill(fmtDate(a.subDate), icon: Icons.event_outlined),
                    if (a.deal.both) Pill('Agreed', color: u.ok, bg: u.ok50, icon: Icons.handshake_outlined),
                    if (n > 0) Pill('$n', icon: Icons.chat_bubble_outline),
                  ],
                ),
              ],
            ),
          ),
          Icon(Icons.chevron_right_rounded, color: u.faint),
        ],
      ),
    );
  }
}

class CatTile extends StatelessWidget {
  const CatTile({super.key, required this.c, required this.onTap});
  final Cat c;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => ClipRRect(
    borderRadius: BorderRadius.circular(18),
    child: Material(
      child: InkWell(
        onTap: onTap,
        child: Stack(
          fit: StackFit.expand,
          children: [
            Pic(catPhoto(c.id), icon: c.icon, tint: c.color),
            const Scrim(strength: .75),
            Positioned(
              left: 12,
              right: 12,
              bottom: 10,
              child: Row(
                children: [
                  Icon(c.icon, color: Colors.white, size: 18),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      c.name,
                      style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 14),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    ),
  );
}
