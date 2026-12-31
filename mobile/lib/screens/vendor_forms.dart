import 'package:image_picker/image_picker.dart';
import 'package:material_ui/material_ui.dart';

import '../data/catalog.dart';
import '../data/models.dart';
import '../theme.dart';
import '../widgets/common.dart';

class PortfolioForm extends StatefulWidget {
  const PortfolioForm({super.key, this.p});
  final Portfolio? p;
  @override
  State<PortfolioForm> createState() => _PortfolioFormState();
}

class _PortfolioFormState extends State<PortfolioForm> {
  late final v = context.storeRead.myVendor;
  late final title = TextEditingController(text: widget.p?.title ?? '');
  late final area = TextEditingController(text: widget.p?.area ?? v?.area ?? '');
  late final price = TextEditingController(text: widget.p == null || widget.p!.price == 0 ? '' : '${widget.p!.price.round()}');
  late final desc = TextEditingController(text: widget.p?.desc ?? '');
  final hl = TextEditingController();
  late String cat = widget.p?.cat ?? 'photography';
  late String unit = units.contains(widget.p?.unit) ? widget.p!.unit : 'per event';
  late String? city = cities.contains(widget.p?.city ?? v?.city) ? (widget.p?.city ?? v?.city) : null;
  late List<String> highlights = [...?widget.p?.highlights];
  late List<String> images = [...?widget.p?.images];
  bool busy = false;
  final form = GlobalKey<FormState>();

  @override
  void dispose() {
    for (final c in [title, area, price, desc, hl]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _addPhotos() async {
    final room = 4 - images.length;
    if (room <= 0) return;
    final files = await ImagePicker().pickMultiImage(maxWidth: 1600, maxHeight: 1600, imageQuality: 82, limit: room);
    if (files.isEmpty || !mounted) return;
    setState(() => busy = true);
    final store = context.storeRead;
    for (final f in files.take(room)) {
      final url = await store.uploadPhoto(await f.readAsBytes());
      if (url != null) images.add(url);
    }
    if (mounted) setState(() => busy = false);
  }

  Future<void> _save() async {
    if (!form.currentState!.validate()) return;
    final s = context.storeRead;
    final isNew = widget.p == null;
    final p = widget.p ?? Portfolio(<String, dynamic>{});
    p.title = title.text.trim();
    p.cat = cat;
    p.city = city ?? '';
    p.area = area.text.trim();
    p.price = num.tryParse(price.text.replaceAll(',', '')) ?? 0;
    p.unit = unit;
    p.desc = desc.text.trim();
    p.highlights = highlights;
    p.images = images;
    setState(() => busy = true);
    await s.savePortfolio(p, isNew: isNew);
    if (mounted) {
      notice(context, isNew ? 'Portfolio created. Customers can find it now.' : 'Portfolio saved.');
      Navigator.pop(context);
    }
  }

  @override
  Widget build(BuildContext context) {
    final u = context.u;
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.p == null ? 'New portfolio' : 'Edit portfolio'),
        actions: [
          if (widget.p != null)
            IconButton(
              tooltip: 'Delete portfolio',
              icon: const Icon(Icons.delete_outline),
              onPressed: () async {
                final store = context.storeRead;
                if (await confirm(
                  context,
                  title: 'Delete this portfolio?',
                  text: 'It is removed from search, and from every customer plan it was added to, with its details and messages.',
                  yes: 'Delete',
                  danger: true,
                )) {
                  await store.deletePortfolio(widget.p!);
                  if (context.mounted) Navigator.pop(context);
                }
              },
            ),
        ],
      ),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 12),
          child: FilledButton(onPressed: busy ? null : _save, child: Text(widget.p == null ? 'Create portfolio' : 'Save changes')),
        ),
      ),
      body: Form(
        key: form,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 30),
          children: [
            TextFormField(
              controller: title,
              textCapitalization: TextCapitalization.sentences,
              decoration: const InputDecoration(labelText: 'Title', hintText: 'e.g. Candid wedding photography'),
              validator: (x) => (x ?? '').trim().isEmpty ? 'Please give it a title.' : null,
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              isExpanded: true,
              initialValue: cat,
              decoration: const InputDecoration(labelText: 'Service'),
              items: [
                for (final c in cats)
                  DropdownMenuItem(
                    value: c.id,
                    child: Row(
                      children: [
                        Icon(c.icon, size: 18, color: c.color),
                        const SizedBox(width: 8),
                        Text(c.name),
                      ],
                    ),
                  ),
              ],
              onChanged: (x) => setState(() => cat = x ?? cat),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: DropdownButtonFormField<String>(
                    isExpanded: true,
                    initialValue: city,
                    decoration: const InputDecoration(labelText: 'City'),
                    items: [for (final c in cities) DropdownMenuItem(value: c, child: Text(c))],
                    onChanged: (x) => setState(() => city = x),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: TextField(
                    controller: area,
                    textCapitalization: TextCapitalization.words,
                    decoration: const InputDecoration(labelText: 'Area'),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: price,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(labelText: 'Starting price', prefixText: '₹ '),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: DropdownButtonFormField<String>(
                    isExpanded: true,
                    initialValue: unit,
                    decoration: const InputDecoration(labelText: 'Per'),
                    items: [for (final x in units) DropdownMenuItem(value: x, child: Text(x))],
                    onChanged: (x) => setState(() => unit = x ?? unit),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            TextField(
              controller: desc,
              maxLines: 5,
              minLines: 3,
              textCapitalization: TextCapitalization.sentences,
              decoration: const InputDecoration(labelText: 'Description', alignLabelWithHint: true),
            ),
            const SizedBox(height: 18),
            Text('Highlights', style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [for (final h in highlights) InputChip(label: Text(h), onDeleted: () => setState(() => highlights.remove(h)))],
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: hl,
                    textCapitalization: TextCapitalization.sentences,
                    decoration: const InputDecoration(hintText: 'e.g. Two photographers'),
                    onSubmitted: (_) => setState(() {
                      if (hl.text.trim().isNotEmpty) highlights.add(hl.text.trim());
                      hl.clear();
                    }),
                  ),
                ),
                const SizedBox(width: 8),
                IconButton.filled(
                  style: IconButton.styleFrom(backgroundColor: u.rani),
                  tooltip: 'Add highlight',
                  icon: const Icon(Icons.add_rounded, color: Colors.white),
                  onPressed: () => setState(() {
                    if (hl.text.trim().isNotEmpty) highlights.add(hl.text.trim());
                    hl.clear();
                  }),
                ),
              ],
            ),
            const SizedBox(height: 18),
            Row(
              children: [
                Expanded(child: Text('Photos', style: Theme.of(context).textTheme.titleMedium)),
                Text('${images.length} of 4', style: Theme.of(context).textTheme.bodySmall),
              ],
            ),
            const SizedBox(height: 8),
            GridView.count(
              crossAxisCount: 2,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              mainAxisSpacing: 10,
              crossAxisSpacing: 10,
              childAspectRatio: 4 / 3,
              children: [
                for (final img in images)
                  Stack(
                    fit: StackFit.expand,
                    children: [
                      Pic(img, radius: 14),
                      Positioned(
                        right: 4,
                        top: 4,
                        child: IconButton.filled(
                          style: IconButton.styleFrom(backgroundColor: Colors.black54),
                          tooltip: 'Remove photo',
                          icon: const Icon(Icons.close_rounded, color: Colors.white, size: 18),
                          onPressed: () => setState(() => images.remove(img)),
                        ),
                      ),
                    ],
                  ),
                if (images.length < 4)
                  Material(
                    color: u.surface2,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                      side: BorderSide(color: u.line, width: 1.4),
                    ),
                    child: InkWell(
                      borderRadius: BorderRadius.circular(14),
                      onTap: busy ? null : _addPhotos,
                      child: Center(
                        child: busy
                            ? const CircularProgressIndicator()
                            : Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(Icons.add_photo_alternate_outlined, color: u.rani, size: 30),
                                  const SizedBox(height: 6),
                                  Text(
                                    'Add photos',
                                    style: TextStyle(color: u.rani, fontWeight: FontWeight.w800),
                                  ),
                                ],
                              ),
                      ),
                    ),
                  ),
              ],
            ),
            if (images.isEmpty) ...[
              const SizedBox(height: 8),
              Text('Without photos, we show sample pictures for the service.', style: Theme.of(context).textTheme.bodySmall),
            ],
          ],
        ),
      ),
    );
  }
}

class BusinessForm extends StatefulWidget {
  const BusinessForm({super.key, required this.v});
  final Vendor v;
  @override
  State<BusinessForm> createState() => _BusinessFormState();
}

class _BusinessFormState extends State<BusinessForm> {
  late final business = TextEditingController(text: widget.v.business);
  late final phone = TextEditingController(text: widget.v.phone);
  late final email = TextEditingController(text: widget.v.email);
  late final area = TextEditingController(text: widget.v.area);
  late final about = TextEditingController(text: widget.v.about);
  late String? city = cities.contains(widget.v.city) ? widget.v.city : null;

  @override
  void dispose() {
    for (final c in [business, phone, email, area, about]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _save() async {
    final v = widget.v;
    v.business = business.text.trim().isEmpty ? v.business : business.text.trim();
    v.phone = phone.text.trim();
    v.email = email.text.trim().toLowerCase();
    v.city = city ?? v.city;
    v.area = area.text.trim();
    v.about = about.text.trim();
    await context.storeRead.saveVendor(v);
    if (mounted) {
      notice(context, 'Business profile saved.');
      Navigator.pop(context);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Business profile')),
    bottomNavigationBar: SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 12),
        child: FilledButton(onPressed: _save, child: const Text('Save')),
      ),
    ),
    body: ListView(
      padding: const EdgeInsets.fromLTRB(20, 0, 20, 30),
      children: [
        Text('Customers see this on each of your portfolios.', style: Theme.of(context).textTheme.bodyMedium),
        const SizedBox(height: 14),
        TextField(
          controller: business,
          textCapitalization: TextCapitalization.words,
          decoration: const InputDecoration(labelText: 'Business name'),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: phone,
          keyboardType: TextInputType.phone,
          decoration: const InputDecoration(labelText: 'Phone'),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: email,
          keyboardType: TextInputType.emailAddress,
          decoration: const InputDecoration(labelText: 'Email for customers'),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: DropdownButtonFormField<String>(
                isExpanded: true,
                initialValue: city,
                decoration: const InputDecoration(labelText: 'City'),
                items: [for (final c in cities) DropdownMenuItem(value: c, child: Text(c))],
                onChanged: (x) => setState(() => city = x),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: TextField(
                controller: area,
                textCapitalization: TextCapitalization.words,
                decoration: const InputDecoration(labelText: 'Area'),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        TextField(
          controller: about,
          maxLines: 5,
          minLines: 3,
          textCapitalization: TextCapitalization.sentences,
          decoration: InputDecoration(
            labelText: 'About your business',
            alignLabelWithHint: true,
            hintStyle: TextStyle(color: context.u.faint),
          ),
        ),
      ],
    ),
  );
}
