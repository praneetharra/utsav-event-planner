import 'package:material_ui/material_ui.dart';
import 'package:share_plus/share_plus.dart';

import '../data/catalog.dart';
import '../data/models.dart';
import '../data/store.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'parts.dart';
import 'pickers.dart';
import 'share_sheet.dart';
import 'sub_screen.dart';

class EventScreen extends StatelessWidget {
  const EventScreen({super.key, required this.eventId});
  final String eventId;

  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final e = s.eventById(eventId);
    final role = e == null ? null : s.eventRole(e);
    if (e == null || role == null) {
      return Scaffold(
        appBar: AppBar(),
        body: const Center(child: Text('This event is no longer shared with you.')),
      );
    }
    final edit = role == 'owner' || role == 'manage';
    final st = statsOf(e);
    final t = typeOf(e.type);
    final subs = [...e.subs]..sort((a, b) => (a.date.isEmpty ? '9' : a.date).compareTo(b.date.isEmpty ? '9' : b.date));
    return Scaffold(
      floatingActionButton: edit
          ? FloatingActionButton.extended(
              heroTag: 'add-sub',
              backgroundColor: u.rani,
              foregroundColor: Colors.white,
              onPressed: () => _addSub(context, e),
              icon: const Icon(Icons.add_rounded),
              label: const Text('Ceremony', style: TextStyle(fontWeight: FontWeight.w800)),
            )
          : null,
      body: RefreshIndicator(
        color: u.rani,
        onRefresh: s.refresh,
        edgeOffset: 120,
        child: CustomScrollView(
          slivers: [
            SliverAppBar(
              pinned: true,
              expandedHeight: 260,
              backgroundColor: UC.rani900,
              foregroundColor: Colors.white,
              iconTheme: const IconThemeData(color: Colors.white),
              actions: [
                if (edit)
                  IconButton(
                    tooltip: 'Share',
                    icon: const Icon(Icons.person_add_alt_1_outlined),
                    onPressed: () => showShareSheet(context, e: e, what: e.name, copyText: s.eventText(e)),
                  ),
                PopupMenuButton<String>(
                  tooltip: 'More',
                  onSelected: (v) async {
                    if (v == 'edit') _editDetails(context, e);
                    if (v == 'text') SharePlus.instance.share(ShareParams(text: s.eventText(e), subject: e.name));
                    if (v == 'delete' &&
                        await confirm(
                          context,
                          title: 'Delete ${e.name}?',
                          text: 'This removes every ceremony, vendor, guest list and message in it, for everyone it is shared with.',
                          yes: 'Delete',
                          danger: true,
                        )) {
                      await s.deleteEvent(e);
                      if (context.mounted) Navigator.of(context).pop();
                    }
                  },
                  itemBuilder: (_) => [
                    if (edit)
                      const PopupMenuItem(
                        value: 'edit',
                        child: ListTile(leading: Icon(Icons.edit_outlined), title: Text('Edit details')),
                      ),
                    const PopupMenuItem(
                      value: 'text',
                      child: ListTile(leading: Icon(Icons.ios_share_rounded), title: Text('Send as text')),
                    ),
                    if (role == 'owner')
                      const PopupMenuItem(
                        value: 'delete',
                        child: ListTile(leading: Icon(Icons.delete_outline), title: Text('Delete event')),
                      ),
                  ],
                ),
              ],
              flexibleSpace: FlexibleSpaceBar(
                collapseMode: CollapseMode.parallax,
                titlePadding: const EdgeInsetsDirectional.only(start: 56, bottom: 14, end: 24),
                title: Text(
                  e.name,
                  style: display(18, color: Colors.white),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                background: Stack(
                  fit: StackFit.expand,
                  children: [
                    Pic(eventPhoto(e.type), icon: t.icon),
                    const Scrim(strength: .85),
                    Positioned(
                      left: 20,
                      right: 20,
                      bottom: 46,
                      child: Wrap(
                        spacing: 6,
                        runSpacing: 6,
                        children: [
                          Pill(t.name, color: Colors.white, bg: Colors.black.withValues(alpha: .35), icon: t.icon),
                          if (e.firstDate.isNotEmpty)
                            Pill(untilText(e.firstDate), color: const Color(0xFF2A1A00), bg: UC.gold, icon: Icons.hourglass_bottom_rounded),
                          if (role != 'owner') Pill(role == 'manage' ? 'You can manage' : 'View only', color: Colors.white, bg: UC.peacock),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 16, 20, 0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      [
                        if (e.date.isNotEmpty) fmtDateLong(e.date),
                        if (e.city.isNotEmpty) e.city,
                        if (role != 'owner') 'Planned by ${s.nameOf(e.customerId)}',
                      ].join(' · '),
                      style: TextStyle(color: u.ink2, fontWeight: FontWeight.w600),
                    ),
                    if (!edit) ...[
                      const SizedBox(height: 12),
                      const InfoNote('You can view this event. Ask the owner for manage access to make changes.', icon: Icons.visibility_outlined),
                    ],
                    const SizedBox(height: 16),
                    TileGrid(
                      children: [
                        StatTile(icon: Icons.donut_large_rounded, value: '${st.pct}%', label: '${st.secsDone} of ${st.secs} sections done'),
                        StatTile(
                          icon: Icons.account_balance_wallet_outlined,
                          value: st.planned > 0 ? moneyShort(st.planned) : '₹0',
                          label: e.budget > 0 ? 'planned of ${moneyShort(e.budget)}' : 'planned spend',
                          color: u.goldInk,
                        ),
                        StatTile(icon: Icons.storefront_outlined, value: '${st.booked}/${st.vendors}', label: 'vendors booked', color: u.peacock),
                        StatTile(
                          icon: Icons.groups_outlined,
                          value: '${st.coming}',
                          label: st.invited > 0 ? 'coming of ${st.invited} invited' : 'guests coming',
                          color: const Color(0xFF6D28D9),
                        ),
                      ],
                    ),
                    if (e.budget > 0) ...[const SizedBox(height: 14), _BudgetCard(e: e, planned: st.planned)],
                  ],
                ),
              ),
            ),
            SliverToBoxAdapter(
              child: SectionTitle('Ceremonies', action: edit ? 'Add' : null, onAction: () => _addSub(context, e)),
            ),
            if (subs.isEmpty)
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                  child: EmptyState(
                    title: 'No ceremonies yet',
                    text: 'Add the functions you are planning, like Haldi or the Reception.',
                    action: edit ? 'Add a ceremony' : null,
                    onAction: () => _addSub(context, e),
                  ),
                ),
              ),
            SliverList.separated(
              itemCount: subs.length,
              separatorBuilder: (_, _) => const SizedBox(height: 10),
              itemBuilder: (_, i) => Padding(
                padding: const EdgeInsets.symmetric(horizontal: 20),
                child: SubTile(
                  e: e,
                  s: subs[i],
                  onTap: () => push(context, SubScreen(eventId: e.id, subId: subs[i].id)),
                ),
              ),
            ),
            const SliverToBoxAdapter(child: SizedBox(height: 96)),
          ],
        ),
      ),
    );
  }

  Future<void> _addSub(BuildContext context, EventM e) async {
    final t = typeOf(e.type);
    final have = e.subs.map((x) => x.name.toLowerCase()).toSet();
    final ideas = t.subs.map((x) => x.$1).where((n) => !have.contains(n.toLowerCase())).toList();
    final name = await showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      builder: (c) => _AddSubSheet(ideas: ideas),
    );
    if (name == null || name.trim().isEmpty || !context.mounted) return;
    final sub = context.storeRead.addSub(e, name.trim());
    push(context, SubScreen(eventId: e.id, subId: sub.id));
  }

  void _editDetails(BuildContext context, EventM e) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (_) => EventDetailsSheet(e: e),
    );
  }
}

class _BudgetCard extends StatelessWidget {
  const _BudgetCard({required this.e, required this.planned});
  final EventM e;
  final num planned;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    final pct = e.budget > 0 ? (planned / e.budget * 100).round() : 0;
    final over = planned > e.budget;
    return UCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(child: Text('Budget', style: Theme.of(context).textTheme.titleMedium)),
              Text(
                over ? '${money(planned - e.budget)} over' : '${money(e.budget - planned).isEmpty ? '₹0' : money(e.budget - planned)} left',
                style: TextStyle(fontWeight: FontWeight.w800, color: over ? u.danger : u.ok),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Bar(pct, color: over ? u.danger : u.peacock, height: 10),
          const SizedBox(height: 8),
          Text(
            '${money(planned).isEmpty ? '₹0' : money(planned)} planned across sections, of ${money(e.budget)}',
            style: Theme.of(context).textTheme.bodySmall,
          ),
        ],
      ),
    );
  }
}

class _AddSubSheet extends StatefulWidget {
  const _AddSubSheet({required this.ideas});
  final List<String> ideas;
  @override
  State<_AddSubSheet> createState() => _AddSubSheetState();
}

class _AddSubSheetState extends State<_AddSubSheet> {
  final c = TextEditingController();
  @override
  void dispose() {
    c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final u = context.u;
    return Padding(
      padding: EdgeInsets.fromLTRB(20, 0, 20, MediaQuery.viewInsetsOf(context).bottom + 24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text('Add a ceremony', style: display(22, color: u.ink)),
          const SizedBox(height: 12),
          if (widget.ideas.isNotEmpty) ...[
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [for (final n in widget.ideas) ActionChip(label: Text(n), onPressed: () => Navigator.pop(context, n))],
            ),
            const SizedBox(height: 14),
          ],
          TextField(
            controller: c,
            autofocus: widget.ideas.isEmpty,
            textCapitalization: TextCapitalization.words,
            decoration: const InputDecoration(labelText: 'Or type a name', hintText: 'e.g. Pellikuthuru'),
            onSubmitted: (v) => Navigator.pop(context, v),
          ),
          const SizedBox(height: 12),
          FilledButton(onPressed: () => Navigator.pop(context, c.text), child: const Text('Add ceremony')),
        ],
      ),
    );
  }
}

class EventDetailsSheet extends StatefulWidget {
  const EventDetailsSheet({super.key, required this.e});
  final EventM e;
  @override
  State<EventDetailsSheet> createState() => _EventDetailsSheetState();
}

class _EventDetailsSheetState extends State<EventDetailsSheet> {
  late final name = TextEditingController(text: widget.e.name);
  late final budget = TextEditingController(text: widget.e.budget > 0 ? '${widget.e.budget.round()}' : '');
  late String type = widget.e.type, date = widget.e.date;
  late String? city = cities.contains(widget.e.city) ? widget.e.city : null;

  @override
  void dispose() {
    name.dispose();
    budget.dispose();
    super.dispose();
  }

  void _save() {
    final e = widget.e;
    e.name = name.text.trim().isEmpty ? e.name : name.text.trim();
    e.type = type;
    e.date = date;
    e.city = city ?? e.city;
    e.budget = num.tryParse(budget.text.replaceAll(',', '')) ?? 0;
    context.storeRead.touchEvent(e, now: true);
    Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) {
    final u = context.u;
    return Padding(
      padding: EdgeInsets.fromLTRB(20, 0, 20, MediaQuery.viewInsetsOf(context).bottom + 24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text('Event details', style: display(22, color: u.ink)),
          const SizedBox(height: 14),
          TextField(
            controller: name,
            textCapitalization: TextCapitalization.words,
            decoration: const InputDecoration(labelText: 'Name'),
          ),
          const SizedBox(height: 12),
          DropdownButtonFormField<String>(
            isExpanded: true,
            initialValue: type,
            decoration: const InputDecoration(labelText: 'Type'),
            items: [for (final t in eventTypes) DropdownMenuItem(value: t.id, child: Text(t.name))],
            onChanged: (v) => setState(() => type = v ?? type),
          ),
          const SizedBox(height: 12),
          DateField(value: date, label: 'Main date', onChanged: (v) => setState(() => date = v)),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: DropdownButtonFormField<String>(
                  isExpanded: true,
                  initialValue: city,
                  decoration: const InputDecoration(labelText: 'City'),
                  items: [for (final c in cities) DropdownMenuItem(value: c, child: Text(c))],
                  onChanged: (v) => setState(() => city = v),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: TextField(
                  controller: budget,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(labelText: 'Total budget', prefixText: '₹ '),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          FilledButton(onPressed: _save, child: const Text('Save')),
        ],
      ),
    );
  }
}
