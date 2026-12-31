import 'package:material_ui/material_ui.dart';

import '../data/catalog.dart';
import '../data/store.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'parts.dart';
import 'portfolio_screen.dart';

// Where "Add" puts a vendor: a section of a ceremony.
class Target {
  final String ev, sub, sec;
  const Target(this.ev, this.sub, this.sec);
}

class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key, this.initialCat, this.target, this.embedded = false});
  final String? initialCat;
  final Target? target;
  final bool embedded;
  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  late String? cat = widget.initialCat;
  String? city;
  num? maxPrice;
  final q = TextEditingController();

  @override
  void dispose() {
    q.dispose();
    super.dispose();
  }

  Future<void> _pickCity() async {
    final r = await showModalBottomSheet<String>(
      context: context,
      builder: (c) => SafeArea(
        child: ListView(
          shrinkWrap: true,
          children: [
            ListTile(title: const Text('Any city'), leading: const Icon(Icons.public), onTap: () => Navigator.pop(c, '')),
            for (final x in cities)
              ListTile(title: Text(x), leading: Icon(x == city ? Icons.radio_button_checked : Icons.radio_button_off), onTap: () => Navigator.pop(c, x)),
          ],
        ),
      ),
    );
    if (r != null) setState(() => city = r.isEmpty ? null : r);
  }

  Future<void> _pickPrice() async {
    const opts = [0, 1000, 25000, 50000, 100000, 200000];
    final r = await showModalBottomSheet<int>(
      context: context,
      builder: (c) => SafeArea(
        child: ListView(
          shrinkWrap: true,
          children: [
            for (final x in opts)
              ListTile(
                title: Text(x == 0 ? 'Any price' : 'Starting under ${moneyShort(x)}'),
                leading: Icon((maxPrice ?? 0) == x ? Icons.radio_button_checked : Icons.radio_button_off),
                onTap: () => Navigator.pop(c, x),
              ),
          ],
        ),
      ),
    );
    if (r != null) setState(() => maxPrice = r == 0 ? null : r);
  }

  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    final list = s.search(text: q.text, cat: cat, city: city, maxPrice: maxPrice);
    final t = widget.target;
    final te = t == null ? null : s.eventById(t.ev);
    final tsub = te?.sub(t!.sub);
    final tsec = tsub?.section(t!.sec);
    return Scaffold(
      appBar: AppBar(
        automaticallyImplyLeading: !widget.embedded,
        title: Text(widget.embedded ? 'Find vendors' : 'Find vendors', style: display(widget.embedded ? 26 : 20, color: u.ink)),
      ),
      body: CustomScrollView(
        slivers: [
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if (tsec != null) ...[
                    InfoNote('Tap a vendor, then "Add" to put them in ${tsub!.name}, ${tsec.title}.', icon: Icons.playlist_add_rounded, color: u.rani),
                    const SizedBox(height: 12),
                  ],
                  TextField(
                    controller: q,
                    textInputAction: TextInputAction.search,
                    decoration: InputDecoration(
                      hintText: 'Try "candid", "banana leaf" or "Jubilee Hills"',
                      prefixIcon: const Icon(Icons.search_rounded),
                      suffixIcon: q.text.isEmpty
                          ? null
                          : IconButton(icon: const Icon(Icons.close_rounded), tooltip: 'Clear', onPressed: () => setState(q.clear)),
                    ),
                    onChanged: (_) => setState(() {}),
                  ),
                  const SizedBox(height: 10),
                ],
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: SizedBox(
              height: 44,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 20),
                children: [
                  ActionChip(
                    avatar: Icon(Icons.location_on_outlined, size: 18, color: city == null ? u.muted : u.rani),
                    label: Text(city ?? 'Any city'),
                    onPressed: _pickCity,
                    backgroundColor: city == null ? null : u.rani50,
                  ),
                  const SizedBox(width: 8),
                  ActionChip(
                    avatar: Icon(Icons.currency_rupee_rounded, size: 18, color: maxPrice == null ? u.muted : u.rani),
                    label: Text(maxPrice == null ? 'Any price' : 'Under ${moneyShort(maxPrice!)}'),
                    onPressed: _pickPrice,
                    backgroundColor: maxPrice == null ? null : u.rani50,
                  ),
                  const SizedBox(width: 8),
                  ChoiceChip(label: const Text('All services'), selected: cat == null, onSelected: (_) => setState(() => cat = null)),
                  for (final c in cats) ...[
                    const SizedBox(width: 8),
                    ChoiceChip(
                      avatar: Icon(c.icon, size: 18, color: cat == c.id ? u.rani : u.muted),
                      label: Text(c.name),
                      selected: cat == c.id,
                      onSelected: (v) => setState(() => cat = v ? c.id : null),
                    ),
                  ],
                ],
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 12, 20, 10),
              child: Text(
                list.isEmpty ? 'No vendors match' : plural(list.length, 'vendor', 'vendors'),
                style: TextStyle(color: u.muted, fontWeight: FontWeight.w700),
              ),
            ),
          ),
          if (list.isEmpty)
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 20),
                child: EmptyState(
                  icon: Icons.search_off_rounded,
                  title: 'Nothing matches yet',
                  text: 'Try fewer words, another city or any price.',
                  action: 'Clear filters',
                  onAction: () => setState(() {
                    q.clear();
                    cat = null;
                    city = null;
                    maxPrice = null;
                  }),
                ),
              ),
            ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 30),
            sliver: SliverGrid(
              gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
                maxCrossAxisExtent: 260,
                mainAxisSpacing: 12,
                crossAxisSpacing: 12,
                mainAxisExtent: 250,
              ),
              delegate: SliverChildBuilderDelegate(
                (_, i) => PortfolioCard(
                  p: list[i],
                  compact: true,
                  onTap: () => push(context, PortfolioScreen(pid: list[i].id, target: widget.target)),
                ),
                childCount: list.length,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
