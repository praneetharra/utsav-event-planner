import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';

import '../data/catalog.dart';
import '../data/models.dart';
import '../data/store.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'arrangement_screen.dart';
import 'parts.dart';
import 'search_screen.dart';

class PortfolioScreen extends StatefulWidget {
  const PortfolioScreen({super.key, required this.pid, this.target});
  final String pid;
  final Target? target;
  @override
  State<PortfolioScreen> createState() => _PortfolioScreenState();
}

class _PortfolioScreenState extends State<PortfolioScreen> {
  int page = 0;

  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final p = s.pfById(widget.pid);
    if (p == null) {
      return Scaffold(
        appBar: AppBar(),
        body: const Center(child: Text('This portfolio was removed.')),
      );
    }
    final v = s.vendorOf(p);
    final c = catOf(p.cat);
    final photos = pfGallery(p);
    final others = v == null ? <Portfolio>[] : s.portfoliosOf(v).where((x) => x.id != p.id).toList();
    final customer = s.me != null && !s.me!.isVendor;
    final canAdd = customer && s.editableEvents.isNotEmpty;
    return Scaffold(
      bottomNavigationBar: canAdd
          ? SafeArea(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 12),
                child: FilledButton.icon(
                  onPressed: () => _add(context, p),
                  icon: const Icon(Icons.playlist_add_rounded),
                  label: Text(widget.target == null ? 'Add to a ceremony' : 'Add to this section'),
                ),
              ),
            )
          : null,
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            pinned: true,
            expandedHeight: 300,
            backgroundColor: UC.rani900,
            iconTheme: const IconThemeData(color: Colors.white),
            flexibleSpace: FlexibleSpaceBar(
              background: Stack(
                fit: StackFit.expand,
                children: [
                  PageView.builder(
                    itemCount: photos.length,
                    onPageChanged: (i) => setState(() => page = i),
                    itemBuilder: (_, i) => Pic(photos[i], icon: c.icon, tint: c.color),
                  ),
                  const IgnorePointer(child: Scrim(strength: .55)),
                  if (photos.length > 1)
                    Positioned(
                      bottom: 14,
                      left: 0,
                      right: 0,
                      child: IgnorePointer(
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            for (var i = 0; i < photos.length; i++)
                              AnimatedContainer(
                                duration: const Duration(milliseconds: 200),
                                margin: const EdgeInsets.symmetric(horizontal: 3),
                                width: i == page ? 18 : 7,
                                height: 7,
                                decoration: BoxDecoration(color: i == page ? Colors.white : Colors.white54, borderRadius: BorderRadius.circular(9)),
                              ),
                          ],
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 18, 20, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Pill(c.name, icon: c.icon, color: c.color, bg: c.color.withValues(alpha: .1)),
                  const SizedBox(height: 10),
                  Text(p.title, style: display(27, color: u.ink)),
                  const SizedBox(height: 6),
                  Text(
                    [
                      v?.business ?? '',
                      [p.area, p.city].where((x) => x.isNotEmpty).join(', '),
                    ].where((x) => x.isNotEmpty).join(' · '),
                    style: TextStyle(color: u.ink2, fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                    decoration: BoxDecoration(color: u.rani50, borderRadius: BorderRadius.circular(14)),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(Icons.sell_outlined, color: u.rani, size: 18),
                        const SizedBox(width: 8),
                        Text(
                          priceText(p),
                          style: TextStyle(color: u.rani, fontWeight: FontWeight.w800, fontSize: 15),
                        ),
                      ],
                    ),
                  ),
                  if (p.desc.isNotEmpty) ...[const SizedBox(height: 16), Text(p.desc, style: Theme.of(context).textTheme.bodyLarge)],
                  if (p.highlights.isNotEmpty) ...[
                    const SizedBox(height: 16),
                    for (final h in p.highlights)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 8),
                        child: Row(
                          children: [
                            Container(
                              width: 24,
                              height: 24,
                              decoration: BoxDecoration(color: u.ok50, shape: BoxShape.circle),
                              child: Icon(Icons.check_rounded, size: 16, color: u.ok),
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                h,
                                style: TextStyle(fontWeight: FontWeight.w600, color: u.ink),
                              ),
                            ),
                          ],
                        ),
                      ),
                  ],
                  if (v != null) ...[const SizedBox(height: 10), _Contact(v: v)],
                ],
              ),
            ),
          ),
          if (others.isNotEmpty) ...[
            SliverToBoxAdapter(child: SectionTitle('More from ${v!.business}')),
            SliverToBoxAdapter(
              child: SizedBox(
                height: 250,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                  itemCount: others.length,
                  separatorBuilder: (_, _) => const SizedBox(width: 12),
                  itemBuilder: (_, i) => SizedBox(
                    width: 220,
                    child: PortfolioCard(
                      p: others[i],
                      compact: true,
                      onTap: () => Navigator.of(context).pushReplacement(
                        MaterialPageRoute(
                          builder: (_) => PortfolioScreen(pid: others[i].id, target: widget.target),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
          const SliverToBoxAdapter(child: SizedBox(height: 30)),
        ],
      ),
    );
  }

  Future<void> _add(BuildContext context, Portfolio p) async {
    final s = context.storeRead;
    final t = widget.target;
    EventM? e;
    Sub? sub;
    String? secId;
    if (t != null) {
      e = s.eventById(t.ev);
      sub = e?.sub(t.sub);
      secId = t.sec;
    } else {
      final pick = await showModalBottomSheet<(EventM, Sub)>(
        context: context,
        isScrollControlled: true,
        useSafeArea: true,
        builder: (_) => _PickCeremony(p: p),
      );
      if (pick == null) return;
      e = pick.$1;
      sub = pick.$2;
    }
    if (e == null || sub == null || !context.mounted) return;
    final (sec, already) = s.addVendorTo(e, sub, secId, p);
    final who = s.vendorOf(p)?.business ?? p.title;
    final ev = e, sb = sub;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: Text(already ? '$who is already in ${sb.name}, ${sec.title}.' : 'Added $who to ${sb.name}, ${sec.title}.'),
          action: SnackBarAction(
            label: 'Open',
            textColor: UC.gold,
            onPressed: () => push(context, ArrangementScreen(ev: ev.id, sub: sb.id, sec: sec.id, pid: p.id)),
          ),
        ),
      );
    // After adding from a section's "Find vendors", go back to that section (past this page and the search).
    if (t != null && !already) {
      var n = 0;
      Navigator.of(context).popUntil((r) => n++ >= 2 || r.isFirst);
    }
  }
}

class _Contact extends StatelessWidget {
  const _Contact({required this.v});
  final Vendor v;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    return UCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              UAvatar(v.business, size: 44),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      v.business,
                      style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16, color: u.ink),
                    ),
                    if (v.area.isNotEmpty || v.city.isNotEmpty)
                      Text([v.area, v.city].where((x) => x.isNotEmpty).join(', '), style: TextStyle(color: u.muted, fontSize: 13)),
                  ],
                ),
              ),
            ],
          ),
          if (v.about.isNotEmpty) ...[const SizedBox(height: 10), Text(v.about, style: Theme.of(context).textTheme.bodyMedium)],
          const SizedBox(height: 12),
          Row(
            children: [
              if (v.phone.isNotEmpty)
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => launchUrl(Uri(scheme: 'tel', path: v.phone.replaceAll(' ', ''))),
                    icon: const Icon(Icons.call_outlined, size: 18),
                    label: const Text('Call'),
                  ),
                ),
              if (v.phone.isNotEmpty && v.email.isNotEmpty) const SizedBox(width: 10),
              if (v.email.isNotEmpty)
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => launchUrl(Uri(scheme: 'mailto', path: v.email)),
                    icon: const Icon(Icons.mail_outline, size: 18),
                    label: const Text('Email'),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _PickCeremony extends StatelessWidget {
  const _PickCeremony({required this.p});
  final Portfolio p;
  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final evs = s.editableEvents;
    return ListView(
      shrinkWrap: true,
      padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
      children: [
        Text('Add to which ceremony?', style: display(22, color: u.ink)),
        const SizedBox(height: 4),
        Text('It goes into the ${catOf(p.cat).name} section, which is added if the ceremony has none.', style: Theme.of(context).textTheme.bodySmall),
        for (final e in evs) ...[
          Padding(
            padding: const EdgeInsets.fromLTRB(0, 16, 0, 6),
            child: Text(
              e.name,
              style: TextStyle(fontWeight: FontWeight.w800, color: u.muted, fontSize: 13),
            ),
          ),
          for (final sub in e.subs)
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: SizedBox(width: 48, height: 48, child: Pic(scene(sub.name, e.type), radius: 12)),
              title: Text(sub.name),
              subtitle: Text(sub.date.isEmpty ? 'Date not set' : fmtDateLong(sub.date)),
              trailing: sub.sections.any((c) => c.vendors.any((v) => v.pid == p.id))
                  ? Pill('Added', color: u.ok, bg: u.ok50)
                  : const Icon(Icons.add_circle_outline),
              onTap: () => Navigator.pop(context, (e, sub)),
            ),
        ],
      ],
    );
  }
}
