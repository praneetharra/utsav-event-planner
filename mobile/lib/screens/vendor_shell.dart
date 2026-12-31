import 'package:material_ui/material_ui.dart';

import '../data/catalog.dart';
import '../data/models.dart';
import '../data/store.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'arrangement_screen.dart';
import 'parts.dart';
import 'portfolio_screen.dart';
import 'profile_screen.dart';
import 'vendor_forms.dart';

class VendorShell extends StatefulWidget {
  const VendorShell({super.key});
  @override
  State<VendorShell> createState() => _VendorShellState();
}

class _VendorShellState extends State<VendorShell> {
  int tab = 0;
  @override
  Widget build(BuildContext context) => Scaffold(
    body: IndexedStack(
      index: tab,
      children: [
        VendorHome(onTab: (i) => setState(() => tab = i)),
        const PortfoliosTab(),
        const CustomersTab(),
        const ProfileScreen(),
      ],
    ),
    bottomNavigationBar: NavigationBar(
      selectedIndex: tab,
      onDestinationSelected: (i) => setState(() => tab = i),
      destinations: const [
        NavigationDestination(icon: Icon(Icons.dashboard_outlined), selectedIcon: Icon(Icons.dashboard_rounded), label: 'Dashboard'),
        NavigationDestination(icon: Icon(Icons.photo_library_outlined), selectedIcon: Icon(Icons.photo_library), label: 'Portfolios'),
        NavigationDestination(icon: Icon(Icons.people_outline), selectedIcon: Icon(Icons.people), label: 'Customers'),
        NavigationDestination(icon: Icon(Icons.person_outline), selectedIcon: Icon(Icons.person), label: 'You'),
      ],
    ),
  );
}

void openLead(BuildContext context, Arrangement a, {int tab = 0}) =>
    push(context, ArrangementScreen(ev: a.eventId, sub: a.sub, sec: a.sec, pid: a.pid, startTab: tab));

class VendorHome extends StatelessWidget {
  const VendorHome({super.key, required this.onTab});
  final ValueChanged<int> onTab;
  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final v = s.myVendor;
    final leads = s.leads;
    final upcoming = leads.where((a) => (daysTo(a.subDate) ?? -1) >= 0).toList();
    final booked = leads.where((a) => a.status == 'booked').length;
    final waiting = leads.where((a) => a.deal.okCustomer && !a.deal.okVendor).toList();
    final pfs = s.myPortfolios;
    return RefreshIndicator(
      color: u.rani,
      onRefresh: s.refresh,
      child: ListView(
        padding: EdgeInsets.zero,
        children: [
          SizedBox(
            height: 230,
            child: Stack(
              fit: StackFit.expand,
              children: [
                Pic(pfs.isNotEmpty ? pfCover(s, pfs.first) : 'assets/img/photographer.jpg', icon: Icons.storefront_outlined),
                const Scrim(strength: .9),
                Positioned(
                  left: 20,
                  right: 20,
                  bottom: 18,
                  child: SafeArea(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${greetingWord()}, ${s.me!.name}'.toUpperCase(),
                          style: const TextStyle(color: UC.gold, fontWeight: FontWeight.w800, fontSize: 11.5, letterSpacing: 1.2),
                        ),
                        const SizedBox(height: 4),
                        Text(v?.business ?? 'Your business', style: display(30, color: Colors.white)),
                        const SizedBox(height: 4),
                        Text(
                          [v?.area ?? '', v?.city ?? ''].where((x) => x.isNotEmpty).join(', '),
                          style: const TextStyle(color: Color(0xFFF3DDE7), fontWeight: FontWeight.w600),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 16, 20, 0),
            child: IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Expanded(
                    child: StatTile(icon: Icons.event_available_outlined, value: '${upcoming.length}', label: 'upcoming ceremonies'),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: StatTile(icon: Icons.check_circle_outline, value: '$booked', label: 'booked', color: u.ok),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: StatTile(icon: Icons.photo_library_outlined, value: '${pfs.length}', label: 'portfolios', color: u.goldInk),
                  ),
                ],
              ),
            ),
          ),
          if (waiting.isNotEmpty) ...[
            const SectionTitle('Waiting for your tick'),
            for (final a in waiting)
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 0, 20, 10),
                child: ArrTile(a: a, showVendor: false, onTap: () => openLead(context, a, tab: 4)),
              ),
          ],
          SectionTitle('Customers working with you', action: leads.isEmpty ? null : 'See all', onAction: () => onTab(2)),
          if (leads.isEmpty)
            const Padding(
              padding: EdgeInsets.symmetric(horizontal: 20),
              child: EmptyState(
                image: 'assets/img/stage.jpg',
                title: 'No customers yet',
                text: 'When a customer adds one of your portfolios to their plan, it shows here with their brief and messages.',
              ),
            ),
          for (final a in leads.take(5))
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 10),
              child: ArrTile(a: a, showVendor: false, onTap: () => openLead(context, a)),
            ),
          if (pfs.isEmpty)
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 14, 20, 0),
              child: EmptyState(
                icon: Icons.add_photo_alternate_outlined,
                title: 'Add your first portfolio',
                text: 'Customers find you through portfolios: a service, a starting price and up to 4 photos.',
                action: 'Create a portfolio',
                onAction: () => push(context, const PortfolioForm()),
              ),
            ),
          const SizedBox(height: 30),
        ],
      ),
    );
  }
}

String greetingWord() {
  final h = DateTime.now().hour;
  return h < 12
      ? 'Good morning'
      : h < 17
      ? 'Good afternoon'
      : 'Good evening';
}

class PortfoliosTab extends StatelessWidget {
  const PortfoliosTab({super.key});
  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final pfs = s.myPortfolios;
    return Scaffold(
      appBar: AppBar(
        title: Text('Portfolios', style: display(26, color: u.ink)),
        actions: const [SavingDot()],
      ),
      floatingActionButton: FloatingActionButton.extended(
        heroTag: 'new-pf',
        backgroundColor: u.rani,
        foregroundColor: Colors.white,
        onPressed: () => push(context, const PortfolioForm()),
        icon: const Icon(Icons.add_rounded),
        label: const Text('Portfolio', style: TextStyle(fontWeight: FontWeight.w800)),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 100),
        children: [
          if (pfs.isEmpty)
            EmptyState(
              image: 'assets/img/decor.jpg',
              title: 'No portfolios yet',
              text: 'Show a service you offer, with a starting price, highlights and photos.',
              action: 'Create a portfolio',
              onAction: () => push(context, const PortfolioForm()),
            ),
          for (final p in pfs) ...[_PfRow(p: p, uses: s.leads.where((a) => a.pid == p.id).length), const SizedBox(height: 12)],
        ],
      ),
    );
  }
}

class _PfRow extends StatelessWidget {
  const _PfRow({required this.p, required this.uses});
  final Portfolio p;
  final int uses;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    final c = catOf(p.cat);
    return UCard(
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          InkWell(
            onTap: () => push(context, PortfolioScreen(pid: p.id)),
            child: SizedBox(
              height: 150,
              child: Stack(
                fit: StackFit.expand,
                children: [
                  Pic(pfCover(context.store, p), icon: c.icon, tint: c.color),
                  const Scrim(strength: .7),
                  Positioned(
                    left: 12,
                    top: 12,
                    child: Pill(c.name, color: Colors.white, bg: Colors.black.withValues(alpha: .4), icon: c.icon),
                  ),
                  Positioned(
                    left: 14,
                    right: 14,
                    bottom: 12,
                    child: Text(
                      p.title,
                      style: display(20, color: Colors.white),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                ],
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 8, 6, 8),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        priceText(p),
                        style: TextStyle(color: u.rani, fontWeight: FontWeight.w800),
                      ),
                      Text(
                        uses == 0 ? 'Not in any plans yet' : 'In ${plural(uses, 'customer plan', 'customer plans')}',
                        style: TextStyle(fontSize: 12.5, color: u.muted),
                      ),
                    ],
                  ),
                ),
                TextButton.icon(
                  onPressed: () => push(context, PortfolioForm(p: p)),
                  icon: const Icon(Icons.edit_outlined, size: 18),
                  label: const Text('Edit'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class CustomersTab extends StatefulWidget {
  const CustomersTab({super.key});
  @override
  State<CustomersTab> createState() => _CustomersTabState();
}

class _CustomersTabState extends State<CustomersTab> {
  String filter = 'all';
  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final all = s.leads;
    final list = switch (filter) {
      'booked' => all.where((a) => a.status == 'booked').toList(),
      'short' => all.where((a) => a.status != 'booked').toList(),
      _ => all,
    };
    return Scaffold(
      appBar: AppBar(
        title: Text('Customers', style: display(26, color: u.ink)),
      ),
      body: RefreshIndicator(
        color: u.rani,
        onRefresh: s.refresh,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 4, 20, 40),
          children: [
            Wrap(
              spacing: 8,
              children: [
                ChoiceChip(label: Text('All ${all.length}'), selected: filter == 'all', onSelected: (_) => setState(() => filter = 'all')),
                ChoiceChip(label: const Text('Booked'), selected: filter == 'booked', onSelected: (_) => setState(() => filter = 'booked')),
                ChoiceChip(label: const Text('Shortlisted'), selected: filter == 'short', onSelected: (_) => setState(() => filter = 'short')),
              ],
            ),
            const SizedBox(height: 12),
            if (list.isEmpty)
              const EmptyState(icon: Icons.people_outline, title: 'Nobody here yet', text: 'Customer plans that include your portfolios show here.'),
            for (final a in list) ...[ArrTile(a: a, showVendor: false, onTap: () => openLead(context, a)), const SizedBox(height: 10)],
          ],
        ),
      ),
    );
  }
}
