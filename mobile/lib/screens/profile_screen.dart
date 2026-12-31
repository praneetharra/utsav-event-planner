import 'package:material_ui/material_ui.dart';

import '../config.dart';
import '../data/catalog.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/logo.dart';
import 'parts.dart';
import 'vendor_forms.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final me = s.me!;
    final v = me.isVendor ? s.myVendor : null;
    return Scaffold(
      appBar: AppBar(
        title: Text('You', style: display(26, color: u.ink)),
        actions: const [SavingDot()],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 40),
        children: [
          UCard(
            child: Row(
              children: [
                UAvatar(me.name, size: 56),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(me.name.isEmpty ? 'Your name' : me.name, style: display(21, color: u.ink)),
                      Text(me.email, style: TextStyle(color: u.muted, fontSize: 13)),
                      const SizedBox(height: 6),
                      Pill(
                        me.isVendor ? 'Vendor account' : 'Customer account',
                        icon: me.isVendor ? Icons.storefront_outlined : Icons.celebration_outlined,
                        color: u.rani,
                        bg: u.rani50,
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          UCard(
            padding: EdgeInsets.zero,
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.person_outline),
                  title: const Text('Name and city'),
                  subtitle: Text([me.name, me.city].where((x) => x.isNotEmpty).join(' · ')),
                  trailing: const Icon(Icons.chevron_right_rounded),
                  onTap: () => showModalBottomSheet(context: context, isScrollControlled: true, builder: (_) => const _ProfileSheet()),
                ),
                if (v != null) ...[
                  Divider(color: u.line, height: 1),
                  ListTile(
                    leading: const Icon(Icons.storefront_outlined),
                    title: const Text('Business profile'),
                    subtitle: Text(v.business),
                    trailing: const Icon(Icons.chevron_right_rounded),
                    onTap: () => push(context, BusinessForm(v: v)),
                  ),
                ],
                Divider(color: u.line, height: 1),
                ListTile(
                  leading: const Icon(Icons.sync_rounded),
                  title: const Text('Refresh'),
                  subtitle: const Text('Get the latest changes from everyone'),
                  onTap: () async {
                    await s.refresh();
                    if (context.mounted) notice(context, 'Up to date.');
                  },
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          UCard(
            child: Row(
              children: [
                const Logo(size: 40),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        Brand.name,
                        style: TextStyle(fontWeight: FontWeight.w800, color: u.ink),
                      ),
                      Text(
                        'Your plans are the same here and on the website: log in with the same email on either.',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),
          OutlinedButton.icon(
            onPressed: () async {
              if (await confirm(context, title: 'Log out?', text: 'Your plans stay saved. Log in again any time.', yes: 'Log out')) {
                await s.signOut();
              }
            },
            icon: const Icon(Icons.logout_rounded),
            label: const Text('Log out'),
          ),
          const SizedBox(height: 18),
          Text(
            'Sample vendors and demo accounts are made up for the demo. Photos are generated images and free Unsplash photos.',
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.bodySmall,
          ),
        ],
      ),
    );
  }
}

class _ProfileSheet extends StatefulWidget {
  const _ProfileSheet();
  @override
  State<_ProfileSheet> createState() => _ProfileSheetState();
}

class _ProfileSheetState extends State<_ProfileSheet> {
  late final name = TextEditingController(text: context.storeRead.me!.name);
  late String? city = cities.contains(context.storeRead.me!.city) ? context.storeRead.me!.city : null;
  @override
  void dispose() {
    name.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Padding(
    padding: EdgeInsets.fromLTRB(20, 0, 20, MediaQuery.viewInsetsOf(context).bottom + 24),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text('Name and city', style: display(22, color: context.u.ink)),
        const SizedBox(height: 12),
        TextField(
          controller: name,
          textCapitalization: TextCapitalization.words,
          decoration: const InputDecoration(labelText: 'Name'),
        ),
        const SizedBox(height: 12),
        DropdownButtonFormField<String>(
          isExpanded: true,
          initialValue: city,
          decoration: const InputDecoration(labelText: 'City'),
          items: [for (final c in cities) DropdownMenuItem(value: c, child: Text(c))],
          onChanged: (v) => setState(() => city = v),
        ),
        const SizedBox(height: 14),
        FilledButton(
          onPressed: () {
            if (name.text.trim().isEmpty) return;
            context.storeRead.saveProfile(name.text, city ?? '');
            Navigator.pop(context);
          },
          child: const Text('Save'),
        ),
      ],
    ),
  );
}
