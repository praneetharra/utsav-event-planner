import 'dart:async';

import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';

import '../data/catalog.dart';
import '../data/models.dart';
import '../data/store.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'parts.dart';
import 'portfolio_screen.dart';
import 'section_screen.dart';
import 'share_sheet.dart';

// Details and messages for one vendor in one section: the brief, a list, reference photos,
// a message thread and an agreement each side ticks. Customers, helpers and the vendor all open this page.
class ArrangementScreen extends StatefulWidget {
  const ArrangementScreen({super.key, required this.ev, required this.sub, required this.sec, required this.pid, this.startTab = 0});
  final String ev, sub, sec, pid;
  final int startTab;
  @override
  State<ArrangementScreen> createState() => _ArrangementScreenState();
}

class _ArrangementScreenState extends State<ArrangementScreen> with SingleTickerProviderStateMixin {
  late final tabs = TabController(length: 5, vsync: this, initialIndex: widget.startTab);
  Timer? poll;

  @override
  void initState() {
    super.initState();
    // Pick up the other side's messages and ticks while the page is open.
    poll = Timer.periodic(const Duration(seconds: 12), (_) {
      final a = context.storeRead.arr(widget.ev, widget.sub, widget.sec, widget.pid);
      if (a != null) context.storeRead.pollArr(a);
    });
    tabs.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    poll?.cancel();
    tabs.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final a = s.arr(widget.ev, widget.sub, widget.sec, widget.pid);
    final role = s.arrRole(widget.ev, widget.sub, widget.sec, widget.pid);
    final p = s.pfById(widget.pid);
    if (a == null || role == null || p == null) {
      return Scaffold(
        appBar: AppBar(),
        body: const Center(child: Text('These details are no longer shared with you.')),
      );
    }
    final v = s.vendorOf(p);
    final cust = role == 'owner' || role == 'manage';
    final e = s.eventById(a.eventId);
    final n = s.messagesFor(a).length;
    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(role == 'vendor' ? (a.ownerName.isEmpty ? 'Customer' : a.ownerName) : (v?.business ?? p.title), maxLines: 1, overflow: TextOverflow.ellipsis),
            Text(
              '${a.subName} · ${a.secTitle}',
              style: TextStyle(fontSize: 12.5, color: u.muted, fontWeight: FontWeight.w600, fontFamily: kSans),
            ),
          ],
        ),
        actions: [
          const SavingDot(),
          PopupMenuButton<String>(
            onSelected: (x) {
              if (x == 'share' && e != null) {
                showShareSheet(
                  context,
                  e: e,
                  sub: a.sub,
                  sec: a.sec,
                  pid: a.pid,
                  what: '${a.subName}: ${a.secTitle} with ${v?.business ?? p.title}',
                  copyText: s.arrText(a),
                );
              }
              if (x == 'text') SharePlus.instance.share(ShareParams(text: s.arrText(a), subject: '${a.subName}: ${a.secTitle}'));
              if (x == 'pf') push(context, PortfolioScreen(pid: p.id));
              if (x == 'call' && v != null) launchUrl(Uri(scheme: 'tel', path: v.phone.replaceAll(' ', '')));
            },
            itemBuilder: (_) => [
              if (cust && e != null)
                const PopupMenuItem(
                  value: 'share',
                  child: ListTile(leading: Icon(Icons.person_add_alt_1_outlined), title: Text('Share these details')),
                ),
              const PopupMenuItem(
                value: 'text',
                child: ListTile(leading: Icon(Icons.ios_share_rounded), title: Text('Send as text')),
              ),
              const PopupMenuItem(
                value: 'pf',
                child: ListTile(leading: Icon(Icons.storefront_outlined), title: Text('See the portfolio')),
              ),
              if (role != 'vendor' && v != null && v.phone.isNotEmpty)
                PopupMenuItem(
                  value: 'call',
                  child: ListTile(leading: const Icon(Icons.call_outlined), title: Text('Call ${v.business}')),
                ),
            ],
          ),
        ],
        bottom: TabBar(
          controller: tabs,
          isScrollable: true,
          tabAlignment: TabAlignment.start,
          labelColor: u.rani,
          unselectedLabelColor: u.muted,
          indicatorColor: u.rani,
          labelStyle: const TextStyle(fontFamily: kSans, fontWeight: FontWeight.w800, fontSize: 14),
          tabs: [
            const Tab(text: 'Brief'),
            Tab(text: briefOf(p.cat).list),
            Tab(text: 'Photos${a.refs.isEmpty ? '' : ' (${a.refs.length})'}'),
            Tab(
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Text('Messages'),
                  if (n > 0) ...[const SizedBox(width: 6), Pill('$n', color: Colors.white, bg: u.rani)],
                ],
              ),
            ),
            Tab(
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Text('Agreement'),
                  if (a.deal.both) ...[const SizedBox(width: 6), Icon(Icons.check_circle_rounded, size: 16, color: u.ok)],
                ],
              ),
            ),
          ],
        ),
      ),
      body: TabBarView(
        controller: tabs,
        children: [
          _BriefTab(a: a, p: p, role: role),
          _ListTab(a: a, p: p, edit: cust),
          _PhotosTab(a: a, p: p, role: role),
          _MessagesTab(a: a, role: role),
          _DealTab(a: a, p: p, role: role),
        ],
      ),
    );
  }
}

String _roleNote(String role, String vendorName) => switch (role) {
  'vendor' => 'The customer fills in the brief and the list. You can add photos, reply and tick your side of the agreement.',
  'view' => 'You can view these details. Ask the owner for edit access to make changes.',
  _ => 'Fill this in for $vendorName. They see it when they open your plan.',
};

class _BriefTab extends StatelessWidget {
  const _BriefTab({required this.a, required this.p, required this.role});
  final Arrangement a;
  final Portfolio p;
  final String role;
  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final spec = briefOf(p.cat);
    final cust = role == 'owner' || role == 'manage';
    final v = s.vendorOf(p);
    final c = catOf(p.cat);
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 40),
      children: [
        UCard(
          padding: const EdgeInsets.all(12),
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
                      a.eventName,
                      style: TextStyle(fontWeight: FontWeight.w800, color: u.ink),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 2),
                    Text(
                      [if (a.subDate.isNotEmpty) fmtDateLong(a.subDate) else 'Date not set', if (a.subTime.isNotEmpty) fmtTime(a.subTime)].join(', '),
                      style: TextStyle(fontSize: 13, color: u.ink2, fontWeight: FontWeight.w600),
                    ),
                    if (a.venue.isNotEmpty)
                      Text(
                        a.venue,
                        style: TextStyle(fontSize: 12.5, color: u.muted),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 6,
                      children: [
                        vendorPill(context, a.status),
                        if (role == 'vendor') Pill(p.title, icon: c.icon),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        InfoNote(_roleNote(role, v?.business ?? 'the vendor'), icon: role == 'view' ? Icons.visibility_outlined : Icons.info_outline),
        const SizedBox(height: 16),
        for (final f in spec.fields) ...[
          if (cust)
            LiveField(
              value: str(a.brief[f.key]),
              label: f.label,
              hint: f.hint.isEmpty ? null : f.hint,
              maxLines: 5,
              minLines: 2,
              onChanged: (val) {
                a.brief[f.key] = val;
                s.touchArr(a);
              },
            )
          else
            _ReadField(label: f.label, value: str(a.brief[f.key])),
          const SizedBox(height: 12),
        ],
      ],
    );
  }
}

class _ReadField extends StatelessWidget {
  const _ReadField({required this.label, required this.value});
  final String label, value;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    return UCard(
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label.toUpperCase(),
            style: TextStyle(fontSize: 11.5, letterSpacing: .8, fontWeight: FontWeight.w800, color: u.muted),
          ),
          const SizedBox(height: 6),
          Text(
            value.trim().isEmpty ? 'Not filled in yet' : value,
            style: TextStyle(fontSize: 14.5, height: 1.45, color: value.trim().isEmpty ? u.faint : u.ink),
          ),
        ],
      ),
    );
  }
}

class _ListTab extends StatelessWidget {
  const _ListTab({required this.a, required this.p, required this.edit});
  final Arrangement a;
  final Portfolio p;
  final bool edit;
  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final spec = briefOf(p.cat);
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 40),
      children: [ChecklistEditor(items: a.rawList, edit: edit, hint: spec.listHint, onChanged: () => s.touchArr(a, now: true))],
    );
  }
}

class _PhotosTab extends StatefulWidget {
  const _PhotosTab({required this.a, required this.p, required this.role});
  final Arrangement a;
  final Portfolio p;
  final String role;
  @override
  State<_PhotosTab> createState() => _PhotosTabState();
}

class _PhotosTabState extends State<_PhotosTab> {
  bool busy = false;

  Future<void> _add(ImageSource src) async {
    final s = context.storeRead;
    final room = 12 - widget.a.refs.length;
    if (room <= 0) {
      notice(context, 'This holds up to 12 reference photos for each vendor.');
      return;
    }
    final picker = ImagePicker();
    final files = src == ImageSource.camera
        ? [await picker.pickImage(source: src, maxWidth: 1600, maxHeight: 1600, imageQuality: 80)].whereType<XFile>().toList()
        : await picker.pickMultiImage(maxWidth: 1600, maxHeight: 1600, imageQuality: 80, limit: room);
    if (files.isEmpty) return;
    setState(() => busy = true);
    var ok = 0;
    for (final f in files.take(room)) {
      if (await s.addRefPhoto(widget.a, await f.readAsBytes())) ok++;
    }
    if (mounted) {
      setState(() => busy = false);
      if (ok > 0) notice(context, 'Added ${plural(ok, 'photo', 'photos')}.');
    }
  }

  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final a = widget.a;
    final talk = widget.role != 'view';
    final spec = briefOf(widget.p.cat);
    final refs = a.refs;
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 40),
      children: [
        Text(spec.refs, style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 12),
        if (talk)
          Row(
            children: [
              Expanded(
                child: FilledButton.icon(
                  onPressed: busy ? null : () => _add(ImageSource.gallery),
                  icon: const Icon(Icons.add_photo_alternate_outlined),
                  label: const Text('Add photos'),
                ),
              ),
              const SizedBox(width: 10),
              IconButton.outlined(
                onPressed: busy ? null : () => _add(ImageSource.camera),
                tooltip: 'Take a photo',
                icon: const Icon(Icons.photo_camera_outlined),
              ),
            ],
          ),
        if (busy) const Padding(padding: EdgeInsets.only(top: 12), child: LinearProgressIndicator()),
        const SizedBox(height: 14),
        if (refs.isEmpty)
          EmptyState(
            icon: Icons.photo_library_outlined,
            title: 'No photos yet',
            text: talk ? 'Add poses, outfits, dishes or decor you like, so everyone works from the same picture.' : 'Nothing has been added yet.',
          ),
        GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: refs.length,
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 2, mainAxisSpacing: 10, crossAxisSpacing: 10, childAspectRatio: .82),
          itemBuilder: (_, i) {
            final r = refs[i];
            return UCard(
              padding: EdgeInsets.zero,
              onTap: () => _view(context, r, i, talk),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Expanded(child: Pic(r.src, icon: Icons.image_outlined)),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(10, 8, 10, 10),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          r.caption.isEmpty ? 'No caption' : r.caption,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(fontWeight: FontWeight.w700, fontSize: 13, color: r.caption.isEmpty ? u.faint : u.ink),
                        ),
                        Text(
                          '${r.by.isEmpty ? 'Someone' : r.by}${r.side == 'vendor' ? ' (vendor)' : ''}',
                          style: TextStyle(fontSize: 11.5, color: u.muted),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            );
          },
        ),
        if (refs.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 10),
            child: Text('${refs.length} of 12 photos', style: Theme.of(context).textTheme.bodySmall),
          ),
        if (s.saving) const SizedBox.shrink(),
      ],
    );
  }

  void _view(BuildContext context, RefPhoto r, int i, bool talk) {
    final s = context.storeRead;
    Navigator.of(context).push(
      MaterialPageRoute(
        fullscreenDialog: true,
        builder: (c) => Scaffold(
          backgroundColor: Colors.black,
          appBar: AppBar(
            backgroundColor: Colors.black,
            foregroundColor: Colors.white,
            iconTheme: const IconThemeData(color: Colors.white),
            actions: [
              if (talk)
                IconButton(
                  tooltip: 'Edit caption',
                  icon: const Icon(Icons.edit_outlined, color: Colors.white),
                  onPressed: () async {
                    final t = await askText(c, title: 'Caption', label: 'Caption', initial: r.caption, hint: 'e.g. Couple entry pose');
                    if (t != null) {
                      r.caption = t;
                      s.touchArr(widget.a, now: true);
                      if (c.mounted) Navigator.pop(c);
                    }
                  },
                ),
              if (talk)
                IconButton(
                  tooltip: 'Remove photo',
                  icon: const Icon(Icons.delete_outline, color: Colors.white),
                  onPressed: () async {
                    if (await confirm(
                      c,
                      title: 'Remove this photo?',
                      text: 'It is removed for everyone who sees these details.',
                      yes: 'Remove',
                      danger: true,
                    )) {
                      widget.a.rawRefs.removeAt(i);
                      s.touchArr(widget.a, now: true);
                      if (c.mounted) Navigator.pop(c);
                    }
                  },
                ),
            ],
          ),
          body: Column(
            children: [
              Expanded(
                child: InteractiveViewer(
                  child: Center(
                    child: Pic(r.src, fit: BoxFit.contain, icon: Icons.image_outlined),
                  ),
                ),
              ),
              if (r.caption.isNotEmpty)
                SafeArea(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Text(r.caption, style: const TextStyle(color: Colors.white, fontSize: 15)),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _MessagesTab extends StatefulWidget {
  const _MessagesTab({required this.a, required this.role});
  final Arrangement a;
  final String role;
  @override
  State<_MessagesTab> createState() => _MessagesTabState();
}

class _MessagesTabState extends State<_MessagesTab> {
  final c = TextEditingController();
  @override
  void dispose() {
    c.dispose();
    super.dispose();
  }

  void _send() {
    final t = c.text.trim();
    if (t.isEmpty) return;
    c.clear();
    context.storeRead.sendMessage(widget.a, t);
  }

  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final ms = s.messagesFor(widget.a).reversed.toList();
    final mySide = widget.role == 'vendor' ? 'vendor' : 'customer';
    final talk = widget.role != 'view';
    return Column(
      children: [
        Expanded(
          child: ms.isEmpty
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(30),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(Icons.forum_outlined, size: 40, color: u.faint),
                        const SizedBox(height: 10),
                        Text('No messages yet', style: display(19, color: u.ink)),
                        const SizedBox(height: 4),
                        Text(
                          talk
                              ? 'Ask a question or confirm a detail. Everyone who can see these details can read the thread.'
                              : 'Messages between the customer and the vendor show here.',
                          textAlign: TextAlign.center,
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                      ],
                    ),
                  ),
                )
              : ListView.builder(
                  reverse: true,
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 16),
                  itemCount: ms.length,
                  itemBuilder: (_, i) {
                    final m = ms[i];
                    final mine = m.side == mySide;
                    final showName = i == ms.length - 1 || ms[i + 1].name != m.name;
                    return Align(
                      alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
                      child: ConstrainedBox(
                        constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * .78),
                        child: Padding(
                          padding: const EdgeInsets.only(bottom: 8),
                          child: Column(
                            crossAxisAlignment: mine ? CrossAxisAlignment.end : CrossAxisAlignment.start,
                            children: [
                              if (showName)
                                Padding(
                                  padding: const EdgeInsets.only(bottom: 3, left: 4, right: 4),
                                  child: Text(
                                    '${m.name}${m.side == 'vendor' ? ' · vendor' : ''}',
                                    style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: u.muted),
                                  ),
                                ),
                              Container(
                                padding: const EdgeInsets.fromLTRB(14, 10, 14, 8),
                                decoration: BoxDecoration(
                                  color: mine ? u.rani : u.surface,
                                  border: mine ? null : Border.all(color: u.line),
                                  borderRadius: BorderRadius.only(
                                    topLeft: const Radius.circular(18),
                                    topRight: const Radius.circular(18),
                                    bottomLeft: Radius.circular(mine ? 18 : 6),
                                    bottomRight: Radius.circular(mine ? 6 : 18),
                                  ),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.end,
                                  children: [
                                    Text(m.body, style: TextStyle(color: mine ? Colors.white : u.ink, fontSize: 14.5, height: 1.4)),
                                    const SizedBox(height: 3),
                                    Text(
                                      m.pending ? 'Sending…' : _when(m.at),
                                      style: TextStyle(fontSize: 10.5, color: mine ? Colors.white70 : u.faint, fontWeight: FontWeight.w600),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),
        ),
        if (talk)
          SafeArea(
            top: false,
            child: Container(
              padding: const EdgeInsets.fromLTRB(12, 8, 8, 8),
              decoration: BoxDecoration(
                color: u.surface,
                border: Border(top: BorderSide(color: u.line)),
              ),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: c,
                      minLines: 1,
                      maxLines: 5,
                      textCapitalization: TextCapitalization.sentences,
                      decoration: InputDecoration(hintText: widget.role == 'vendor' ? 'Reply to the customer' : 'Message the vendor', fillColor: u.surface2),
                    ),
                  ),
                  const SizedBox(width: 6),
                  IconButton.filled(
                    onPressed: _send,
                    tooltip: 'Send',
                    style: IconButton.styleFrom(backgroundColor: u.rani),
                    icon: const Icon(Icons.send_rounded, color: Colors.white),
                  ),
                ],
              ),
            ),
          ),
      ],
    );
  }
}

String _when(DateTime t) {
  final now = DateTime.now();
  final time = fmtTime('${t.hour}:${t.minute}');
  if (now.year == t.year && now.month == t.month && now.day == t.day) return time;
  return '${fmtDate(ymd(t))}, $time';
}

class _DealTab extends StatelessWidget {
  const _DealTab({required this.a, required this.p, required this.role});
  final Arrangement a;
  final Portfolio p;
  final String role;

  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final d = a.deal;
    final talk = role != 'view';
    final cust = role == 'owner' || role == 'manage';
    final vName = s.vendorOf(p)?.business ?? 'The vendor';
    final cName = a.ownerName.isEmpty ? 'The customer' : a.ownerName;
    final String state;
    if (d.both) {
      state = 'Agreed by both';
    } else if (role == 'vendor') {
      state = d.okCustomer
          ? 'The customer agreed, waiting for you'
          : d.okVendor
          ? 'You agreed, waiting for the customer'
          : 'Not agreed yet';
    } else if (cust) {
      state = d.okVendor
          ? 'The vendor agreed, waiting for you'
          : d.okCustomer
          ? 'You agreed, waiting for the vendor'
          : 'Not agreed yet';
    } else {
      state = d.okVendor
          ? 'The vendor has agreed'
          : d.okCustomer
          ? 'The customer has agreed'
          : 'Not agreed yet';
    }
    void term(String k, String v) {
      if (s.setDealTerm(a, k, v)) notice(context, 'The terms changed, so both agreement ticks were cleared.');
    }

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 40),
      children: [
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: d.both
                ? u.ok50
                : (d.okCustomer || d.okVendor)
                ? u.gold50
                : u.surface3,
            borderRadius: BorderRadius.circular(16),
          ),
          child: Row(
            children: [
              Icon(
                d.both
                    ? Icons.verified_rounded
                    : (d.okCustomer || d.okVendor)
                    ? Icons.schedule_rounded
                    : Icons.handshake_outlined,
                color: d.both ? u.ok : u.goldInk,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  state,
                  style: TextStyle(fontWeight: FontWeight.w800, color: u.ink),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Row(
          children: [
            Expanded(
              child: LiveField(
                value: d.price,
                label: 'Agreed price',
                prefix: '₹ ',
                keyboard: TextInputType.number,
                enabled: talk,
                onChanged: (v) => term('price', v),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: LiveField(
                value: d.advance,
                label: 'Advance',
                prefix: '₹ ',
                keyboard: TextInputType.number,
                enabled: talk,
                onChanged: (v) => term('advance', v),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        LiveField(value: d.includes, label: "What's included", maxLines: 4, minLines: 2, enabled: talk, onChanged: (v) => term('includes', v)),
        const SizedBox(height: 12),
        LiveField(
          value: d.terms,
          label: 'Terms',
          hint: 'Payment dates, cancellation, travel',
          maxLines: 4,
          minLines: 2,
          enabled: talk,
          onChanged: (v) => term('terms', v),
        ),
        const SizedBox(height: 16),
        _Tick(on: d.okCustomer, label: '$cName agrees to these terms', enabled: cust, onChanged: (v) => s.setTick(a, v)),
        const SizedBox(height: 8),
        _Tick(on: d.okVendor, label: '$vName agrees to these terms', enabled: role == 'vendor', onChanged: (v) => s.setTick(a, v)),
        const SizedBox(height: 12),
        Text(
          'Each side ticks its own box. Changing any of the terms clears both ticks, so you both agree to the final version.',
          style: Theme.of(context).textTheme.bodySmall,
        ),
      ],
    );
  }
}

class _Tick extends StatelessWidget {
  const _Tick({required this.on, required this.label, required this.enabled, required this.onChanged});
  final bool on, enabled;
  final String label;
  final ValueChanged<bool> onChanged;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    return Material(
      color: on ? u.ok50 : u.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: on ? u.ok : u.line, width: on ? 1.6 : 1),
      ),
      child: CheckboxListTile(
        value: on,
        activeColor: u.ok,
        enabled: enabled,
        controlAffinity: ListTileControlAffinity.leading,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: Text(
          label,
          style: TextStyle(fontWeight: FontWeight.w700, color: u.ink, fontSize: 14.5),
        ),
        subtitle: enabled ? null : Text(on ? 'Ticked' : 'Only they can tick this', style: TextStyle(fontSize: 12, color: u.muted)),
        onChanged: enabled ? (v) => onChanged(v == true) : null,
      ),
    );
  }
}
