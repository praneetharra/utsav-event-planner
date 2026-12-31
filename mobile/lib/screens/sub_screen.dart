import 'package:material_ui/material_ui.dart';

import '../data/catalog.dart';
import '../data/models.dart';
import '../data/store.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'parts.dart';
import 'pickers.dart';
import 'section_screen.dart';

class SubScreen extends StatelessWidget {
  const SubScreen({super.key, required this.eventId, required this.subId});
  final String eventId, subId;

  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final e = s.eventById(eventId);
    final sub = e?.sub(subId);
    if (e == null || sub == null || s.eventRole(e) == null) {
      return Scaffold(
        appBar: AppBar(),
        body: const Center(child: Text('This ceremony was removed.')),
      );
    }
    final edit = s.canEditEvent(e);
    return Scaffold(
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            pinned: true,
            expandedHeight: 220,
            backgroundColor: UC.rani900,
            iconTheme: const IconThemeData(color: Colors.white),
            actions: [
              if (edit)
                PopupMenuButton<String>(
                  onSelected: (v) async {
                    if (v == 'rename') {
                      final n = await askText(context, title: 'Rename ceremony', initial: sub.name);
                      if (n != null && n.isNotEmpty) {
                        sub.name = n;
                        s.touchEvent(e, now: true);
                      }
                    }
                    if (v == 'delete' &&
                        context.mounted &&
                        await confirm(
                          context,
                          title: 'Remove ${sub.name}?',
                          text: 'This removes its sections, vendors, guest list and messages.',
                          yes: 'Remove',
                          danger: true,
                        )) {
                      s.removeSub(e, sub);
                      if (context.mounted) Navigator.pop(context);
                    }
                  },
                  itemBuilder: (_) => const [
                    PopupMenuItem(
                      value: 'rename',
                      child: ListTile(leading: Icon(Icons.edit_outlined), title: Text('Rename')),
                    ),
                    PopupMenuItem(
                      value: 'delete',
                      child: ListTile(leading: Icon(Icons.delete_outline), title: Text('Remove ceremony')),
                    ),
                  ],
                ),
            ],
            flexibleSpace: FlexibleSpaceBar(
              titlePadding: const EdgeInsetsDirectional.only(start: 56, bottom: 14, end: 56),
              title: Text(sub.name, style: display(19, color: Colors.white)),
              background: Stack(
                fit: StackFit.expand,
                children: [
                  Pic(scene(sub.name, e.type), icon: typeOf(e.type).icon),
                  const Scrim(strength: .85),
                  Positioned(
                    left: 20,
                    bottom: 48,
                    child: Text(
                      e.name.toUpperCase(),
                      style: const TextStyle(color: UC.gold, fontWeight: FontWeight.w800, fontSize: 11.5, letterSpacing: 1.2),
                    ),
                  ),
                ],
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 0),
              child: UCard(
                child: Column(
                  children: [
                    DateField(
                      value: sub.date,
                      enabled: edit,
                      onChanged: (v) {
                        sub.date = v;
                        s.touchEvent(e, now: true);
                      },
                    ),
                    const SizedBox(height: 10),
                    TimeField(
                      value: sub.time,
                      enabled: edit,
                      onChanged: (v) {
                        sub.time = v;
                        s.touchEvent(e, now: true);
                      },
                    ),
                    const SizedBox(height: 10),
                    LiveField(
                      value: sub.venue,
                      enabled: edit,
                      label: 'Venue',
                      hint: 'e.g. Lotus Lawns, Shamshabad',
                      onChanged: (v) {
                        sub.venue = v;
                        s.touchEvent(e);
                      },
                    ),
                    if (sub.date.isNotEmpty) ...[
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          Icon(Icons.hourglass_bottom_rounded, size: 16, color: u.rani),
                          const SizedBox(width: 6),
                          Text(
                            untilText(sub.date),
                            style: TextStyle(color: u.rani, fontWeight: FontWeight.w800),
                          ),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: SectionTitle('Sections', action: edit ? 'Add' : null, onAction: () => _addSection(context, e, sub)),
          ),
          SliverList.separated(
            itemCount: sub.sections.length,
            separatorBuilder: (_, _) => const SizedBox(height: 10),
            itemBuilder: (_, i) {
              final c = sub.sections[i];
              return Padding(
                padding: const EdgeInsets.symmetric(horizontal: 20),
                child: _SectionRow(e: e, sub: sub, c: c),
              );
            },
          ),
          if (edit)
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 14, 20, 0),
                child: OutlinedButton.icon(
                  onPressed: () => _addSection(context, e, sub),
                  icon: const Icon(Icons.add_rounded),
                  label: const Text('Add a section'),
                ),
              ),
            ),
          const SliverToBoxAdapter(child: SizedBox(height: 40)),
        ],
      ),
    );
  }

  Future<void> _addSection(BuildContext context, EventM e, Sub sub) async {
    final s = context.storeRead;
    final pick = await showModalBottomSheet<(String, String?, String)>(
      context: context,
      isScrollControlled: true,
      builder: (c) {
        final u = c.u;
        return SafeArea(
          child: ListView(
            shrinkWrap: true,
            padding: const EdgeInsets.fromLTRB(12, 0, 12, 16),
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(8, 0, 8, 8),
                child: Text('Add a section', style: display(22, color: u.ink)),
              ),
              for (final cat in cats)
                ListTile(
                  leading: CircleAvatar(
                    backgroundColor: cat.color.withValues(alpha: .12),
                    child: Icon(cat.icon, color: cat.color),
                  ),
                  title: Text(cat.name),
                  onTap: () => Navigator.pop(c, (cat.name, cat.id, 'plan')),
                ),
              ListTile(
                leading: CircleAvatar(
                  backgroundColor: u.peacock50,
                  child: Icon(Icons.groups_outlined, color: u.peacock),
                ),
                title: const Text('Guest list'),
                onTap: () => Navigator.pop(c, ('Guest list', null, 'guests')),
              ),
              ListTile(
                leading: CircleAvatar(
                  backgroundColor: u.rani50,
                  child: Icon(Icons.edit_note_rounded, color: u.rani),
                ),
                title: const Text('Something else'),
                subtitle: const Text('Like Return gifts or Travel'),
                onTap: () async {
                  final n = await askText(c, title: 'Name the section', hint: 'e.g. Return gifts', yes: 'Add');
                  if (n != null && n.isNotEmpty && c.mounted) Navigator.pop(c, (n, null, 'plan'));
                },
              ),
            ],
          ),
        );
      },
    );
    if (pick == null || !context.mounted) return;
    final c = s.addSection(e, sub, pick.$1, cat: pick.$2, kind: pick.$3);
    push(context, SectionScreen(eventId: e.id, subId: sub.id, secId: c.id));
  }
}

class _SectionRow extends StatelessWidget {
  const _SectionRow({required this.e, required this.sub, required this.c});
  final EventM e;
  final Sub sub;
  final Section c;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    final s = context.store;
    final cat = c.isGuests ? null : catOf(c.cat);
    final icon = c.isGuests ? Icons.groups_outlined : cat!.icon;
    final color = c.isGuests ? u.peacock : cat!.color;
    final names = c.vendors.map((v) => s.vendorOf(s.pfById(v.pid))?.business).whereType<String>().toList();
    final sub2 = c.isGuests
        ? '${plural(c.invited, 'guest', 'guests')} invited · ${c.coming} coming${c.expected > 0 ? ' · ${c.expected} expected' : ''}'
        : [
            if (names.isNotEmpty) names.take(2).join(', ') + (names.length > 2 ? ' +${names.length - 2}' : '') else 'No vendors yet',
            if (c.budget > 0) moneyShort(c.budget),
            if (c.items.isNotEmpty) '${c.items.where((i) => i.done).length}/${c.items.length} to-dos',
          ].join(' · ');
    return UCard(
      padding: const EdgeInsets.all(14),
      onTap: () => push(context, SectionScreen(eventId: e.id, subId: sub.id, secId: c.id)),
      child: Row(
        children: [
          Container(
            width: 46,
            height: 46,
            decoration: BoxDecoration(color: color.withValues(alpha: .12), borderRadius: BorderRadius.circular(14)),
            child: Icon(icon, color: color),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        c.title,
                        style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15.5, color: u.ink),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    if (!c.isGuests) statusPill(context, c.status),
                  ],
                ),
                const SizedBox(height: 3),
                Text(
                  sub2,
                  style: TextStyle(fontSize: 12.5, color: u.muted),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
          const SizedBox(width: 4),
          Icon(Icons.chevron_right_rounded, color: u.faint),
        ],
      ),
    );
  }
}
