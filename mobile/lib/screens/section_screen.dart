import 'package:material_ui/material_ui.dart';

import '../data/catalog.dart';
import '../data/models.dart';
import '../data/store.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'arrangement_screen.dart';
import 'parts.dart';
import 'portfolio_screen.dart';
import 'search_screen.dart';

class SectionScreen extends StatelessWidget {
  const SectionScreen({super.key, required this.eventId, required this.subId, required this.secId});
  final String eventId, subId, secId;

  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final e = s.eventById(eventId);
    final sub = e?.sub(subId);
    final c = sub?.section(secId);
    if (e == null || sub == null || c == null || s.eventRole(e) == null) {
      return Scaffold(
        appBar: AppBar(),
        body: const Center(child: Text('This section was removed.')),
      );
    }
    final edit = s.canEditEvent(e);
    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(c.title),
            Text(
              sub.name,
              style: TextStyle(fontSize: 12.5, color: context.u.muted, fontWeight: FontWeight.w600, fontFamily: kSans),
            ),
          ],
        ),
        actions: [
          const SavingDot(),
          if (edit)
            PopupMenuButton<String>(
              onSelected: (v) async {
                if (v == 'rename') {
                  final n = await askText(context, title: 'Rename section', initial: c.title);
                  if (n != null && n.isNotEmpty) {
                    c.title = n;
                    s.touchEvent(e, now: true);
                  }
                }
                if (v == 'delete' &&
                    context.mounted &&
                    await confirm(
                      context,
                      title: 'Remove ${c.title}?',
                      text: c.isGuests ? 'This removes the guest list.' : 'This removes its vendors, their details and messages, and the to-dos.',
                      yes: 'Remove',
                      danger: true,
                    )) {
                  s.removeSection(e, sub, c);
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
                  child: ListTile(leading: Icon(Icons.delete_outline), title: Text('Remove section')),
                ),
              ],
            ),
        ],
      ),
      body: c.isGuests ? _Guests(e: e, c: c, edit: edit) : _Plan(e: e, sub: sub, c: c, edit: edit),
    );
  }
}

// ---------- a plan section: status, budget, vendors, notes, to-dos ----------
class _Plan extends StatelessWidget {
  const _Plan({required this.e, required this.sub, required this.c, required this.edit});
  final EventM e;
  final Sub sub;
  final Section c;
  final bool edit;

  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 4, 20, 40),
      children: [
        if (!edit) ...[const InfoNote('View only', icon: Icons.visibility_outlined), const SizedBox(height: 12)],
        SegmentedButton<String>(
          segments: const [
            ButtonSegment(value: 'todo', label: Text('Not started')),
            ButtonSegment(value: 'doing', label: Text('In progress')),
            ButtonSegment(value: 'done', label: Text('Done')),
          ],
          selected: {c.status},
          showSelectedIcon: false,
          onSelectionChanged: edit
              ? (v) {
                  c.status = v.first;
                  s.touchEvent(e, now: true);
                }
              : null,
        ),
        const SizedBox(height: 14),
        LiveField(
          value: c.budget > 0 ? '${c.budget.round()}' : '',
          label: 'Budget for this section',
          prefix: '₹ ',
          enabled: edit,
          keyboard: TextInputType.number,
          onChanged: (v) {
            c.budget = num.tryParse(v.replaceAll(',', '')) ?? 0;
            s.touchEvent(e);
          },
        ),
        const SizedBox(height: 8),
        SectionTitle('Vendors', padding: const EdgeInsets.fromLTRB(0, 16, 0, 8), action: edit ? 'Find vendors' : null, onAction: () => _find(context)),
        if (c.vendors.isEmpty)
          EmptyState(
            image: c.cat == null ? '' : catPhoto(c.cat),
            icon: catOf(c.cat).icon,
            title: 'No vendors yet',
            text: 'Search vendors and add your favourites here. You can shortlist a few and mark one as booked.',
            action: edit ? 'Find vendors' : null,
            onAction: () => _find(context),
          ),
        for (final v in c.vendors) ...[_VendorCard(e: e, sub: sub, c: c, v: v, edit: edit), const SizedBox(height: 10)],
        const SectionTitle('Notes', padding: EdgeInsets.fromLTRB(0, 16, 0, 8)),
        LiveField(
          value: c.notes,
          hint: 'Anything to remember, like the tasting date',
          maxLines: 6,
          minLines: 3,
          enabled: edit,
          onChanged: (v) {
            c.notes = v;
            s.touchEvent(e);
          },
        ),
        const SectionTitle('To-dos', padding: EdgeInsets.fromLTRB(0, 16, 0, 4)),
        ChecklistEditor(items: c.rawItems, edit: edit, hint: 'Add a to-do', onChanged: () => s.touchEvent(e, now: true)),
        if (c.vendors.isEmpty && !edit) Text('No vendors yet.', style: TextStyle(color: u.muted)),
      ],
    );
  }

  void _find(BuildContext context) => push(context, SearchScreen(initialCat: c.cat, target: Target(e.id, sub.id, c.id)));
}

class _VendorCard extends StatelessWidget {
  const _VendorCard({required this.e, required this.sub, required this.c, required this.v, required this.edit});
  final EventM e;
  final Sub sub;
  final Section c;
  final SecVendor v;
  final bool edit;
  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final p = s.pfById(v.pid);
    if (p == null) {
      return UCard(
        child: Text('A vendor that is no longer listed', style: TextStyle(color: u.muted)),
      );
    }
    final vd = s.vendorOf(p);
    final a = s.arrs[arrKey(e.id, sub.id, c.id, p.id)];
    final n = a == null ? 0 : s.messagesFor(a).length;
    final cat = catOf(p.cat);
    void open() => push(context, ArrangementScreen(ev: e.id, sub: sub.id, sec: c.id, pid: p.id));
    return UCard(
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          InkWell(
            onTap: () => push(context, PortfolioScreen(pid: p.id)),
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Row(
                children: [
                  SizedBox(
                    width: 72,
                    height: 72,
                    child: Pic(pfCover(s, p), icon: cat.icon, tint: cat.color, radius: 14),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          vd?.business ?? p.title,
                          style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15.5, color: u.ink),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        Text(
                          p.title,
                          style: TextStyle(fontSize: 12.5, color: u.muted),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        const SizedBox(height: 4),
                        Text(
                          priceText(p),
                          style: TextStyle(fontSize: 12.5, color: u.rani, fontWeight: FontWeight.w800),
                        ),
                      ],
                    ),
                  ),
                  if (edit)
                    IconButton(
                      tooltip: 'Remove ${vd?.business ?? 'vendor'}',
                      icon: Icon(Icons.close_rounded, color: u.muted),
                      onPressed: () async {
                        if (await confirm(
                          context,
                          title: 'Remove ${vd?.business ?? 'this vendor'}?',
                          text: 'Their brief, photos, agreement and messages for ${sub.name} are removed too.',
                          yes: 'Remove',
                          danger: true,
                        )) {
                          s.removeVendor(e, c, p.id);
                        }
                      },
                    ),
                ],
              ),
            ),
          ),
          Divider(height: 1, color: u.line),
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 8, 8, 8),
            child: Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: 6,
              runSpacing: 4,
              children: [
                if (edit)
                  ChoiceChip(
                    selected: v.booked,
                    avatar: Icon(v.booked ? Icons.check_circle_rounded : Icons.bookmark_outline, size: 18, color: v.booked ? u.ok : u.rani),
                    label: Text(v.booked ? 'Booked' : 'Shortlisted'),
                    selectedColor: u.ok50,
                    onSelected: (_) {
                      v.status = v.booked ? 'shortlisted' : 'booked';
                      s.touchEvent(e, now: true);
                    },
                  )
                else
                  vendorPill(context, v.status),
                if (a != null && a.deal.both) ...[Pill('Agreed', color: u.ok, bg: u.ok50, icon: Icons.handshake_outlined)],
                TextButton.icon(
                  onPressed: open,
                  icon: Badge(isLabelVisible: n > 0, label: Text('$n'), backgroundColor: u.rani, child: const Icon(Icons.forum_outlined, size: 20)),
                  label: const Text('Details & messages'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// A list of things to tick off, stored as {text, done} maps (to-dos, shot lists, menus).
class ChecklistEditor extends StatefulWidget {
  const ChecklistEditor({super.key, required this.items, required this.edit, required this.hint, required this.onChanged});
  final List<dynamic> items;
  final bool edit;
  final String hint;
  final VoidCallback onChanged;
  @override
  State<ChecklistEditor> createState() => _ChecklistState();
}

class _ChecklistState extends State<ChecklistEditor> {
  final c = TextEditingController();
  @override
  void dispose() {
    c.dispose();
    super.dispose();
  }

  void _add() {
    final t = c.text.trim();
    if (t.isEmpty) return;
    widget.items.add(<String, dynamic>{'text': t, 'done': false});
    c.clear();
    widget.onChanged();
  }

  @override
  Widget build(BuildContext context) =>
      Checklist(items: widget.items, edit: widget.edit, hint: widget.hint, onChanged: widget.onChanged, controller: c, onAdd: _add);
}

class Checklist extends StatelessWidget {
  const Checklist({
    super.key,
    required this.items,
    required this.edit,
    required this.hint,
    required this.onChanged,
    required this.controller,
    required this.onAdd,
  });
  final List<dynamic> items;
  final bool edit;
  final String hint;
  final VoidCallback onChanged, onAdd;
  final TextEditingController controller;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    final list = items.map((x) => Item(asMapRef(x))).toList();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (var i = 0; i < list.length; i++)
          Dismissible(
            key: ValueKey('${list[i].text}-$i-${items.length}'),
            direction: edit ? DismissDirection.endToStart : DismissDirection.none,
            background: Container(
              alignment: Alignment.centerRight,
              padding: const EdgeInsets.only(right: 18),
              decoration: BoxDecoration(color: u.danger50, borderRadius: BorderRadius.circular(14)),
              child: Icon(Icons.delete_outline, color: u.danger),
            ),
            onDismissed: (_) {
              items.removeAt(i);
              onChanged();
            },
            child: CheckboxListTile(
              value: list[i].done,
              controlAffinity: ListTileControlAffinity.leading,
              contentPadding: const EdgeInsets.symmetric(horizontal: 4),
              activeColor: u.rani,
              title: Text(
                list[i].text,
                style: TextStyle(
                  fontWeight: FontWeight.w600,
                  fontSize: 14.5,
                  color: list[i].done ? u.muted : u.ink,
                  decoration: list[i].done ? TextDecoration.lineThrough : null,
                ),
              ),
              onChanged: edit
                  ? (v) {
                      list[i].done = v == true;
                      onChanged();
                    }
                  : null,
            ),
          ),
        if (list.isEmpty && !edit)
          Padding(
            padding: const EdgeInsets.all(8),
            child: Text('Nothing here yet.', style: TextStyle(color: u.muted)),
          ),
        if (edit) ...[
          const SizedBox(height: 6),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: controller,
                  textCapitalization: TextCapitalization.sentences,
                  decoration: InputDecoration(hintText: hint),
                  onSubmitted: (_) => onAdd(),
                ),
              ),
              const SizedBox(width: 8),
              IconButton.filled(
                onPressed: onAdd,
                style: IconButton.styleFrom(backgroundColor: u.rani),
                tooltip: 'Add',
                icon: const Icon(Icons.add_rounded, color: Colors.white),
              ),
            ],
          ),
          if (list.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(top: 6),
              child: Text('Swipe left on an item to remove it.', style: Theme.of(context).textTheme.bodySmall),
            ),
        ],
      ],
    );
  }
}

// ---------- the guest list ----------
class _Guests extends StatelessWidget {
  const _Guests({required this.e, required this.c, required this.edit});
  final EventM e;
  final Section c;
  final bool edit;

  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final gs = c.guests;
    return Scaffold(
      floatingActionButton: edit
          ? FloatingActionButton.extended(
              heroTag: 'add-guest',
              backgroundColor: u.rani,
              foregroundColor: Colors.white,
              onPressed: () => _addGuest(context),
              icon: const Icon(Icons.person_add_alt_1_outlined),
              label: const Text('Guest', style: TextStyle(fontWeight: FontWeight.w800)),
            )
          : null,
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 100),
        children: [
          if (!edit) ...[const InfoNote('View only', icon: Icons.visibility_outlined), const SizedBox(height: 12)],
          IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Expanded(
                  child: StatTile(icon: Icons.mail_outline, value: '${c.invited}', label: 'invited'),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: StatTile(icon: Icons.check_circle_outline, value: '${c.coming}', label: 'coming', color: u.ok),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: StatTile(icon: Icons.hourglass_empty_rounded, value: '${c.notReplied}', label: 'not replied', color: u.goldInk),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          LiveField(
            value: c.expected > 0 ? '${c.expected}' : '',
            label: 'Expected headcount',
            hint: 'For the caterer and the venue',
            enabled: edit,
            keyboard: TextInputType.number,
            onChanged: (v) {
              c.expected = int.tryParse(v) ?? 0;
              s.touchEvent(e);
            },
          ),
          SectionTitle('Guests', padding: const EdgeInsets.fromLTRB(0, 18, 0, 8), action: edit ? 'Paste a list' : null, onAction: () => _paste(context)),
          if (gs.isEmpty)
            EmptyState(
              icon: Icons.groups_outlined,
              title: 'No guests yet',
              text: 'Add families one by one, or paste a list from your notes or a spreadsheet: one per line, as name, phone, count.',
              action: edit ? 'Paste a list' : null,
              onAction: () => _paste(context),
            ),
          for (var i = 0; i < gs.length; i++) ...[
            _GuestRow(
              g: gs[i],
              edit: edit,
              onChanged: () => s.touchEvent(e, now: true),
              onRemove: () {
                c.rawGuests.removeAt(i);
                s.touchEvent(e, now: true);
              },
            ),
            const SizedBox(height: 8),
          ],
        ],
      ),
    );
  }

  Future<void> _addGuest(BuildContext context) async {
    final g = await showModalBottomSheet<Json>(context: context, isScrollControlled: true, builder: (_) => const _GuestForm());
    if (g == null || !context.mounted) return;
    c.rawGuests.add(g);
    context.storeRead.touchEvent(e, now: true);
  }

  Future<void> _paste(BuildContext context) async {
    final text = await showModalBottomSheet<String>(context: context, isScrollControlled: true, builder: (_) => const _PasteForm());
    if (text == null || !context.mounted) return;
    var n = 0;
    for (final line in text.split('\n')) {
      final parts = line.split(RegExp(r'\t|,')).map((x) => x.trim()).toList();
      if (parts.isEmpty || parts.first.isEmpty) continue;
      c.rawGuests.add(<String, dynamic>{
        'name': parts[0],
        'phone': parts.length > 1 ? parts[1] : '',
        'count': parts.length > 2 ? (int.tryParse(parts[2]) ?? 1).clamp(1, 999) : 1,
        'side': '',
        'rsvp': 'pending',
      });
      n++;
    }
    context.storeRead.touchEvent(e, now: true);
    notice(context, 'Added ${plural(n, 'guest', 'guests')}.');
  }
}

class _GuestRow extends StatelessWidget {
  const _GuestRow({required this.g, required this.edit, required this.onChanged, required this.onRemove});
  final Guest g;
  final bool edit;
  final VoidCallback onChanged, onRemove;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    final (label, color, bg) = switch (g.rsvp) {
      'yes' => ('Coming', u.ok, u.ok50),
      'no' => ('Not coming', u.danger, u.danger50),
      _ => ('No reply', u.goldInk, u.gold50),
    };
    return UCard(
      padding: const EdgeInsets.fromLTRB(12, 10, 6, 10),
      child: Row(
        children: [
          UAvatar(g.name, size: 38),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  g.name,
                  style: TextStyle(fontWeight: FontWeight.w800, color: u.ink),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                Text(
                  [plural(g.count, 'person', 'people'), if (g.side.isNotEmpty) "${g.side}'s side", if (g.phone.isNotEmpty) g.phone].join(' · '),
                  style: TextStyle(fontSize: 12.5, color: u.muted),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
          PopupMenuButton<String>(
            enabled: edit,
            tooltip: 'Reply from ${g.name}',
            onSelected: (v) {
              if (v == 'remove') {
                onRemove();
              } else {
                g.rsvp = v;
                onChanged();
              }
            },
            itemBuilder: (_) => const [
              PopupMenuItem(value: 'yes', child: Text('Coming')),
              PopupMenuItem(value: 'pending', child: Text('No reply')),
              PopupMenuItem(value: 'no', child: Text('Not coming')),
              PopupMenuDivider(),
              PopupMenuItem(value: 'remove', child: Text('Remove guest')),
            ],
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 6),
              child: Pill(label, color: color, bg: bg),
            ),
          ),
        ],
      ),
    );
  }
}

class _GuestForm extends StatefulWidget {
  const _GuestForm();
  @override
  State<_GuestForm> createState() => _GuestFormState();
}

class _GuestFormState extends State<_GuestForm> {
  final name = TextEditingController(), phone = TextEditingController(), count = TextEditingController(text: '1');
  String side = '';
  @override
  void dispose() {
    name.dispose();
    phone.dispose();
    count.dispose();
    super.dispose();
  }

  void _save() {
    if (name.text.trim().isEmpty) return;
    Navigator.pop(context, <String, dynamic>{
      'name': name.text.trim(),
      'phone': phone.text.trim(),
      'count': (int.tryParse(count.text) ?? 1).clamp(1, 999),
      'side': side,
      'rsvp': 'pending',
    });
  }

  @override
  Widget build(BuildContext context) => Padding(
    padding: EdgeInsets.fromLTRB(20, 0, 20, MediaQuery.viewInsetsOf(context).bottom + 24),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text('Add a guest', style: display(22, color: context.u.ink)),
        const SizedBox(height: 12),
        TextField(
          controller: name,
          autofocus: true,
          textCapitalization: TextCapitalization.words,
          decoration: const InputDecoration(labelText: 'Name or family', hintText: 'e.g. Ramesh uncle'),
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(
              flex: 3,
              child: TextField(
                controller: phone,
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(labelText: 'Phone'),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              flex: 2,
              child: TextField(
                controller: count,
                keyboardType: TextInputType.number,
                decoration: const InputDecoration(labelText: 'People'),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          children: [
            for (final x in const ['Bride', 'Groom', 'Family', 'Friends'])
              ChoiceChip(label: Text(x), selected: side == x, onSelected: (v) => setState(() => side = v ? x : '')),
          ],
        ),
        const SizedBox(height: 14),
        FilledButton(onPressed: _save, child: const Text('Add guest')),
      ],
    ),
  );
}

class _PasteForm extends StatefulWidget {
  const _PasteForm();
  @override
  State<_PasteForm> createState() => _PasteFormState();
}

class _PasteFormState extends State<_PasteForm> {
  final c = TextEditingController();
  @override
  void dispose() {
    c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Padding(
    padding: EdgeInsets.fromLTRB(20, 0, 20, MediaQuery.viewInsetsOf(context).bottom + 24),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text('Paste a list', style: display(22, color: context.u.ink)),
        const SizedBox(height: 6),
        Text('One guest per line: name, phone, number of people. Phone and number are optional.', style: Theme.of(context).textTheme.bodySmall),
        const SizedBox(height: 12),
        TextField(
          controller: c,
          autofocus: true,
          maxLines: 8,
          minLines: 5,
          decoration: const InputDecoration(hintText: 'Kavya and family, 98480 00000, 3\nSharma family, , 5'),
        ),
        const SizedBox(height: 12),
        FilledButton(onPressed: () => Navigator.pop(context, c.text), child: const Text('Add these guests')),
      ],
    ),
  );
}
