import 'package:material_ui/material_ui.dart';

import '../config.dart';
import '../data/catalog.dart';
import '../data/models.dart';
import '../data/store.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'arrangement_screen.dart';
import 'event_screen.dart';
import 'new_event_screen.dart';
import 'parts.dart';
import 'profile_screen.dart';
import 'search_screen.dart';
import 'sub_screen.dart';

class CustomerShell extends StatefulWidget {
  const CustomerShell({super.key});
  @override
  State<CustomerShell> createState() => _CustomerShellState();
}

class _CustomerShellState extends State<CustomerShell> {
  int tab = 0;
  String? searchCat;
  void goSearch([String? cat]) => setState(() {
    searchCat = cat;
    tab = 2;
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(
        index: tab,
        children: [
          HomeTab(onSearch: goSearch, onEvents: () => setState(() => tab = 1)),
          const EventsTab(),
          SearchScreen(key: ValueKey(searchCat), initialCat: searchCat, embedded: true),
          const ProfileScreen(),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: tab,
        onDestinationSelected: (i) => setState(() => tab = i),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home_rounded), label: 'Home'),
          NavigationDestination(icon: Icon(Icons.event_note_outlined), selectedIcon: Icon(Icons.event_note), label: 'Events'),
          NavigationDestination(icon: Icon(Icons.search_rounded), selectedIcon: Icon(Icons.manage_search_rounded), label: 'Vendors'),
          NavigationDestination(icon: Icon(Icons.person_outline), selectedIcon: Icon(Icons.person), label: 'You'),
        ],
      ),
    );
  }
}

String greeting() {
  final h = DateTime.now().hour;
  return h < 12
      ? 'Good morning'
      : h < 17
      ? 'Good afternoon'
      : 'Good evening';
}

class HomeTab extends StatelessWidget {
  const HomeTab({super.key, required this.onSearch, required this.onEvents});
  final void Function([String? cat]) onSearch;
  final VoidCallback onEvents;

  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final mine = s.myEvents, shared = s.sharedEvents, sharedArrs = s.arrsSharedWithMe;
    // The next ceremony, across every event this person can see.
    (EventM, Sub)? next;
    for (final e in [...mine, ...shared]) {
      for (final sub in e.subs) {
        final n = daysTo(sub.date);
        if (n == null || n < 0) continue;
        if (next == null || sub.date.compareTo(next.$2.date) < 0) next = (e, sub);
      }
    }
    return RefreshIndicator(
      color: u.rani,
      onRefresh: s.refresh,
      child: CustomScrollView(
        slivers: [
          SliverToBoxAdapter(
            child: SafeArea(
              bottom: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 16, 20, 4),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            greeting(),
                            style: TextStyle(color: u.muted, fontWeight: FontWeight.w700, fontSize: 13.5),
                          ),
                          const SizedBox(height: 2),
                          Text(s.me!.name.isEmpty ? Brand.name : s.me!.name, style: display(30, color: u.ink)),
                        ],
                      ),
                    ),
                    const SavingDot(),
                    UAvatar(s.me!.name, size: 44),
                  ],
                ),
              ),
            ),
          ),
          if (s.loading && s.events.isEmpty)
            const SliverToBoxAdapter(
              child: Padding(
                padding: EdgeInsets.all(40),
                child: Center(child: CircularProgressIndicator()),
              ),
            )
          else ...[
            if (s.lastError != null && s.events.isEmpty)
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
                  child: InfoNote(s.lastError!, icon: Icons.wifi_off_rounded, color: u.warn),
                ),
              ),
            if (next != null)
              SliverToBoxAdapter(
                child: _NextUp(e: next.$1, sub: next.$2),
              ),
            if (mine.isEmpty && shared.isEmpty && sharedArrs.isEmpty)
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 16, 20, 0),
                  child: EmptyState(
                    image: 'assets/img/mandap.jpg',
                    title: 'Start your first event',
                    text: 'Pick a wedding, birthday or any celebration. We suggest the ceremonies, and you can change them.',
                    action: 'Plan an event',
                    onAction: () => push(context, const NewEventScreen()),
                  ),
                ),
              ),
            if (mine.isNotEmpty) ...[
              SliverToBoxAdapter(
                child: SectionTitle('Your events', action: 'See all', onAction: onEvents),
              ),
              SliverToBoxAdapter(
                child: SizedBox(
                  height: 262,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    itemCount: mine.length + 1,
                    separatorBuilder: (_, _) => const SizedBox(width: 12),
                    itemBuilder: (_, i) => SizedBox(
                      width: 300,
                      child: i == mine.length
                          ? _NewEventTile(onTap: () => push(context, const NewEventScreen()))
                          : EventCard(
                              e: mine[i],
                              fill: true,
                              onTap: () => push(context, EventScreen(eventId: mine[i].id)),
                            ),
                    ),
                  ),
                ),
              ),
            ],
            if (shared.isNotEmpty || sharedArrs.isNotEmpty) ...[
              const SliverToBoxAdapter(child: SectionTitle('Shared with you')),
              SliverList.separated(
                itemCount: shared.length + sharedArrs.length,
                separatorBuilder: (_, _) => const SizedBox(height: 10),
                itemBuilder: (_, i) => Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                  child: i < shared.length
                      ? _SharedEventRow(e: shared[i])
                      : ArrTile(
                          a: sharedArrs[i - shared.length],
                          onTap: () {
                            final a = sharedArrs[i - shared.length];
                            push(context, ArrangementScreen(ev: a.eventId, sub: a.sub, sec: a.sec, pid: a.pid));
                          },
                        ),
                ),
              ),
            ],
            SliverToBoxAdapter(
              child: SectionTitle('Find vendors', action: 'Search', onAction: () => onSearch()),
            ),
            SliverPadding(
              padding: const EdgeInsets.symmetric(horizontal: 20),
              sliver: SliverGrid.count(
                crossAxisCount: 2,
                mainAxisSpacing: 10,
                crossAxisSpacing: 10,
                childAspectRatio: 1.45,
                children: [for (final c in cats.where((c) => c.id != 'other')) CatTile(c: c, onTap: () => onSearch(c.id))],
              ),
            ),
            const SliverToBoxAdapter(child: SizedBox(height: 28)),
          ],
        ],
      ),
    );
  }
}

class _NextUp extends StatelessWidget {
  const _NextUp({required this.e, required this.sub});
  final EventM e;
  final Sub sub;
  @override
  Widget build(BuildContext context) {
    final n = daysTo(sub.date) ?? 0;
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 0),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(24),
        child: Material(
          child: InkWell(
            onTap: () => push(context, SubScreen(eventId: e.id, subId: sub.id)),
            child: SizedBox(
              height: 210,
              child: Stack(
                fit: StackFit.expand,
                children: [
                  Pic(scene(sub.name, e.type), icon: typeOf(e.type).icon),
                  const Scrim(strength: .85),
                  Positioned(
                    right: 14,
                    top: 14,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                      decoration: BoxDecoration(color: UC.gold, borderRadius: BorderRadius.circular(14)),
                      child: Column(
                        children: [
                          Text(n == 0 ? 'Today' : '$n', style: display(n == 0 ? 16 : 24, color: const Color(0xFF2A1A00), height: 1)),
                          if (n > 0)
                            Text(
                              n == 1 ? 'DAY' : 'DAYS',
                              style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w800, color: Color(0xFF2A1A00), letterSpacing: .8),
                            ),
                        ],
                      ),
                    ),
                  ),
                  Positioned(
                    left: 18,
                    right: 18,
                    bottom: 16,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'NEXT UP',
                          style: TextStyle(color: UC.gold, fontWeight: FontWeight.w800, fontSize: 11.5, letterSpacing: 1.4),
                        ),
                        const SizedBox(height: 4),
                        Text(sub.name, style: display(28, color: Colors.white)),
                        const SizedBox(height: 4),
                        Text(
                          [e.name, fmtDateLong(sub.date), if (sub.time.isNotEmpty) fmtTime(sub.time), if (sub.venue.isNotEmpty) sub.venue].join(' · '),
                          style: const TextStyle(color: Color(0xFFF3DDE7), fontSize: 13, fontWeight: FontWeight.w600),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _NewEventTile extends StatelessWidget {
  const _NewEventTile({required this.onTap});
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    return UCard(
      onTap: onTap,
      color: u.rani50,
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            width: 56,
            height: 56,
            decoration: BoxDecoration(color: u.rani, shape: BoxShape.circle),
            child: const Icon(Icons.add_rounded, color: Colors.white, size: 30),
          ),
          const SizedBox(height: 12),
          Text('Plan another event', style: display(18, color: u.ink)),
          const SizedBox(height: 4),
          Text('Wedding, birthday, housewarming…', style: TextStyle(color: u.muted, fontSize: 13)),
        ],
      ),
    );
  }
}

class _SharedEventRow extends StatelessWidget {
  const _SharedEventRow({required this.e});
  final EventM e;
  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final role = s.eventRole(e);
    return UCard(
      padding: const EdgeInsets.all(12),
      onTap: () => push(context, EventScreen(eventId: e.id)),
      child: Row(
        children: [
          SizedBox(width: 64, height: 64, child: Pic(eventPhoto(e.type), icon: typeOf(e.type).icon, radius: 14)),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  e.name,
                  style: TextStyle(fontWeight: FontWeight.w800, color: u.ink, fontSize: 15),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 2),
                Text(
                  '${s.nameOf(e.customerId)}\'s event${e.firstDate.isNotEmpty ? ' · ${fmtDate(e.firstDate)}' : ''}',
                  style: TextStyle(fontSize: 12.5, color: u.muted),
                ),
                const SizedBox(height: 6),
                Pill(
                  role == 'manage' ? 'You can manage' : 'You can view',
                  icon: role == 'manage' ? Icons.edit_outlined : Icons.visibility_outlined,
                  color: u.peacock,
                  bg: u.peacock50,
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

class EventsTab extends StatelessWidget {
  const EventsTab({super.key});
  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final mine = s.myEvents, shared = s.sharedEvents;
    return Scaffold(
      appBar: AppBar(
        title: Text('Events', style: display(26, color: u.ink)),
        actions: const [SavingDot()],
      ),
      floatingActionButton: FloatingActionButton.extended(
        heroTag: 'new-event',
        backgroundColor: u.rani,
        foregroundColor: Colors.white,
        onPressed: () => push(context, const NewEventScreen()),
        icon: const Icon(Icons.add_rounded),
        label: const Text('New event', style: TextStyle(fontWeight: FontWeight.w800)),
      ),
      body: RefreshIndicator(
        color: u.rani,
        onRefresh: s.refresh,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 4, 20, 100),
          children: [
            if (mine.isEmpty)
              EmptyState(
                image: 'assets/img/birthday.jpg',
                title: 'No events yet',
                text: 'Plan a wedding, a birthday or any celebration, and invite family to help.',
                action: 'Plan an event',
                onAction: () => push(context, const NewEventScreen()),
              ),
            for (final e in mine) ...[
              EventCard(
                e: e,
                onTap: () => push(context, EventScreen(eventId: e.id)),
              ),
              const SizedBox(height: 14),
            ],
            if (shared.isNotEmpty) ...[
              const SectionTitle('Shared with you', padding: EdgeInsets.fromLTRB(0, 10, 0, 10)),
              for (final e in shared) ...[
                EventCard(
                  e: e,
                  badge: s.eventRole(e) == 'manage' ? 'Can manage' : 'View only',
                  onTap: () => push(context, EventScreen(eventId: e.id)),
                ),
                const SizedBox(height: 14),
              ],
            ],
          ],
        ),
      ),
    );
  }
}
