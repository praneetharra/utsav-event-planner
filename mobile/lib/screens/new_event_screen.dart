import 'package:material_ui/material_ui.dart';

import '../data/catalog.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'event_screen.dart';
import 'pickers.dart';

class NewEventScreen extends StatefulWidget {
  const NewEventScreen({super.key});
  @override
  State<NewEventScreen> createState() => _NewEventScreenState();
}

class _NewEventScreenState extends State<NewEventScreen> {
  String type = 'wedding';
  final name = TextEditingController(), budget = TextEditingController();
  String date = '';
  String? city;
  late List<(String, bool)> subs = [...typeOf(type).subs];
  bool busy = false;

  @override
  void initState() {
    super.initState();
    city = context.storeRead.me?.city.isNotEmpty == true ? context.storeRead.me!.city : null;
  }

  @override
  void dispose() {
    name.dispose();
    budget.dispose();
    super.dispose();
  }

  void _pickType(String t) => setState(() {
    type = t;
    subs = [...typeOf(t).subs];
  });

  Future<void> _addSub() async {
    final n = await askText(context, title: 'Add a ceremony', label: 'Name', hint: 'e.g. Pelli koduku', yes: 'Add');
    if (n != null && n.isNotEmpty) setState(() => subs.add((n, true)));
  }

  Future<void> _create() async {
    final chosen = subs.where((x) => x.$2).map((x) => x.$1).toList();
    if (chosen.isEmpty) {
      notice(context, 'Pick at least one ceremony.');
      return;
    }
    setState(() => busy = true);
    final s = context.storeRead;
    final e = await s.createEvent(
      type: type,
      name: name.text.trim().isEmpty ? typeOf(type).example : name.text.trim(),
      date: date,
      city: city ?? '',
      budget: num.tryParse(budget.text.replaceAll(',', '')) ?? 0,
      subNames: chosen,
    );
    if (!mounted) return;
    Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => EventScreen(eventId: e.id)));
  }

  @override
  Widget build(BuildContext context) {
    final u = context.u;
    final t = typeOf(type);
    return Scaffold(
      appBar: AppBar(title: const Text('Plan an event')),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 12),
          child: FilledButton.icon(
            onPressed: busy ? null : _create,
            icon: const Icon(Icons.check_rounded),
            label: Text('Create with ${subs.where((x) => x.$2).length} ceremonies'),
          ),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
        children: [
          Text('What are you celebrating?', style: display(22, color: u.ink)),
          const SizedBox(height: 12),
          GridView.count(
            crossAxisCount: 4,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            mainAxisSpacing: 8,
            crossAxisSpacing: 8,
            childAspectRatio: .86,
            children: [
              for (final x in eventTypes)
                Material(
                  color: x.id == type ? u.rani50 : u.surface,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(16),
                    side: BorderSide(color: x.id == type ? u.rani : u.line, width: x.id == type ? 1.8 : 1),
                  ),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(16),
                    onTap: () => _pickType(x.id),
                    child: Padding(
                      padding: const EdgeInsets.all(6),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(x.icon, color: x.id == type ? u.rani : u.muted, size: 26),
                          const SizedBox(height: 6),
                          Text(
                            x.name,
                            textAlign: TextAlign.center,
                            maxLines: 2,
                            style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: u.ink, height: 1.15),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 22),
          TextField(
            controller: name,
            textCapitalization: TextCapitalization.words,
            decoration: InputDecoration(labelText: 'Name of the event', hintText: t.example),
          ),
          const SizedBox(height: 12),
          DateField(value: date, label: 'Main date (you can set each ceremony later)', onChanged: (v) => setState(() => date = v)),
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
          const SizedBox(height: 22),
          Text('Ceremonies', style: display(22, color: u.ink)),
          const SizedBox(height: 4),
          Text(
            'Each ceremony starts with Photography, Catering, Decor and a Guest list. You can add or rename sections later.',
            style: Theme.of(context).textTheme.bodySmall,
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (var i = 0; i < subs.length; i++)
                FilterChip(
                  selected: subs[i].$2,
                  label: Text(subs[i].$1),
                  avatar: Icon(subs[i].$2 ? Icons.check_circle_rounded : Icons.add_circle_outline, size: 18, color: subs[i].$2 ? u.rani : u.muted),
                  onSelected: (v) => setState(() => subs[i] = (subs[i].$1, v)),
                ),
              ActionChip(
                avatar: Icon(Icons.edit_outlined, size: 18, color: u.rani),
                label: const Text('Add your own'),
                onPressed: _addSub,
              ),
            ],
          ),
        ],
      ),
    );
  }
}
