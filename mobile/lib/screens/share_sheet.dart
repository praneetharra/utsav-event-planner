import 'package:material_ui/material_ui.dart';
import 'package:share_plus/share_plus.dart';

import '../config.dart';
import '../data/models.dart';
import '../theme.dart';
import '../widgets/common.dart';

// Share a whole event (view or manage) or one vendor's details (view or edit) with someone by email.
// They see it when they log in with that email, on the app or the website.
Future<void> showShareSheet(BuildContext context, {required EventM e, String? sub, String? sec, String? pid, required String what, required String copyText}) {
  return showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (_) => _ShareSheet(e: e, sub: sub, sec: sec, pid: pid, what: what, copyText: copyText),
  );
}

class _ShareSheet extends StatefulWidget {
  const _ShareSheet({required this.e, this.sub, this.sec, this.pid, required this.what, required this.copyText});
  final EventM e;
  final String? sub, sec, pid;
  final String what, copyText;
  @override
  State<_ShareSheet> createState() => _ShareSheetState();
}

class _ShareSheetState extends State<_ShareSheet> {
  final name = TextEditingController(), email = TextEditingController();
  String role = 'view';
  String? err;
  bool busy = false;

  bool get isArr => widget.pid != null;
  List<(String, String, String)> get roles => isArr
      ? const [
          ('view', 'Can view', 'Sees the brief, photos, agreement and messages'),
          ('manage', 'Can edit', 'Can also fill in the brief and message the vendor'),
        ]
      : const [('view', 'Can view', 'Sees every ceremony, vendor and guest list'), ('manage', 'Can manage', 'Can change anything except deleting the event')];

  @override
  void dispose() {
    name.dispose();
    email.dispose();
    super.dispose();
  }

  Future<void> _add() async {
    setState(() {
      busy = true;
      err = null;
    });
    final r = await context.storeRead.addShare(widget.e, email: email.text, name: name.text, role: role, sub: widget.sub, sec: widget.sec, pid: widget.pid);
    if (!mounted) return;
    setState(() {
      busy = false;
      err = r;
    });
    if (r == null) {
      notice(context, 'Shared with ${email.text.trim()}.');
      name.clear();
      email.clear();
    }
  }

  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final list = s.sharesFor(widget.e, sub: widget.sub, sec: widget.sec, pid: widget.pid);
    final owner = s.nameOf(widget.e.customerId);
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: ListView(
        shrinkWrap: true,
        padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
        children: [
          Text('Share ${widget.what}', style: display(22, color: u.ink)),
          const SizedBox(height: 6),
          Text(
            isArr
                ? 'For the person handling this on the day, like a cousin looking after photography. They see only this vendor\'s details, not the rest of your event.'
                : 'Give family or a planner access to the whole event.',
            style: Theme.of(context).textTheme.bodyMedium,
          ),
          const SizedBox(height: 14),
          ListTile(contentPadding: EdgeInsets.zero, leading: UAvatar(owner), title: Text(owner), subtitle: const Text('Owner')),
          for (final x in list)
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: UAvatar(x.name),
              title: Text(x.name, maxLines: 1, overflow: TextOverflow.ellipsis),
              subtitle: Text(x.email, maxLines: 1, overflow: TextOverflow.ellipsis),
              trailing: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  DropdownButton<String>(
                    value: x.role,
                    underline: const SizedBox.shrink(),
                    borderRadius: BorderRadius.circular(14),
                    items: [
                      for (final r in roles)
                        DropdownMenuItem(
                          value: r.$1,
                          child: Text(r.$2, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700)),
                        ),
                    ],
                    onChanged: (v) => v == null ? null : s.setShareRole(x, v),
                  ),
                  IconButton(
                    tooltip: 'Stop sharing with ${x.name}',
                    icon: const Icon(Icons.close_rounded),
                    onPressed: () async {
                      if (await confirm(
                        context,
                        title: 'Stop sharing?',
                        text: '${x.name} will no longer see ${widget.what}.',
                        yes: 'Stop sharing',
                        danger: true,
                      )) {
                        s.removeShare(x);
                      }
                    },
                  ),
                ],
              ),
            ),
          const SizedBox(height: 10),
          Material(
            color: u.surface2,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(18),
              side: BorderSide(color: u.line),
            ),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text('Invite someone', style: Theme.of(context).textTheme.titleMedium),
                  const SizedBox(height: 10),
                  TextField(
                    controller: name,
                    textCapitalization: TextCapitalization.words,
                    decoration: const InputDecoration(labelText: 'Name', hintText: 'e.g. Kiran'),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: email,
                    keyboardType: TextInputType.emailAddress,
                    autocorrect: false,
                    decoration: const InputDecoration(labelText: 'Email', hintText: 'name@example.com'),
                  ),
                  const SizedBox(height: 8),
                  RadioGroup<String>(
                    groupValue: role,
                    onChanged: (v) => setState(() => role = v ?? role),
                    child: Column(
                      children: [
                        for (final r in roles)
                          RadioListTile<String>(
                            value: r.$1,
                            contentPadding: EdgeInsets.zero,
                            title: Text(r.$2, style: const TextStyle(fontWeight: FontWeight.w800)),
                            subtitle: Text(r.$3),
                          ),
                      ],
                    ),
                  ),
                  if (err != null) ...[InfoNote(err!, icon: Icons.error_outline, color: u.danger), const SizedBox(height: 10)],
                  FilledButton.icon(onPressed: busy ? null : _add, icon: const Icon(Icons.person_add_alt_1_outlined), label: const Text('Give access')),
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),
          InfoNote(
            'They see it when they log in to ${Brand.name} with that email, in the app or on the website. If they are new, ask them to create a customer account with that email.',
          ),
          const SizedBox(height: 10),
          OutlinedButton.icon(
            onPressed: () => SharePlus.instance.share(ShareParams(text: widget.copyText, subject: widget.what)),
            icon: const Icon(Icons.ios_share_rounded),
            label: const Text('Send the details as text'),
          ),
        ],
      ),
    );
  }
}
