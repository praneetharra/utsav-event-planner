import 'dart:convert';

import 'package:material_ui/material_ui.dart';

import '../data/catalog.dart';
import '../data/store.dart';
import '../theme.dart';

// ---------- the store, available to every screen ----------
class StoreScope extends InheritedNotifier<AppStore> {
  const StoreScope({super.key, required AppStore store, required super.child}) : super(notifier: store);
  static AppStore of(BuildContext context, {bool listen = true}) {
    final s = listen ? context.dependOnInheritedWidgetOfExactType<StoreScope>() : context.getInheritedWidgetOfExactType<StoreScope>();
    return s!.notifier!;
  }
}

extension StoreX on BuildContext {
  AppStore get store => StoreScope.of(this);
  AppStore get storeRead => StoreScope.of(this, listen: false);
}

void notice(BuildContext context, String message) {
  ScaffoldMessenger.maybeOf(context)
    ?..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(message), duration: const Duration(seconds: 3)));
}

// ---------- pictures ----------
// Shows a photo from the app's bundled images, the web or the photo bucket, with a soft
// coloured panel and an icon underneath while it loads or if it can't load.
class Pic extends StatelessWidget {
  const Pic(this.src, {super.key, this.icon = Icons.auto_awesome_outlined, this.tint, this.radius = 0, this.fit = BoxFit.cover, this.label});
  final String src;
  final IconData icon;
  final Color? tint;
  final double radius;
  final BoxFit fit;
  final String? label;

  @override
  Widget build(BuildContext context) {
    final c = tint ?? context.u.rani;
    final under = DecoratedBox(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color.lerp(c, Colors.white, .55)!, Color.lerp(c, UC.gold, .35)!],
        ),
      ),
      child: Center(child: Icon(icon, color: Colors.white.withValues(alpha: .85), size: 34)),
    );
    Widget img;
    Widget fade(BuildContext _, Widget child, int? frame, bool sync) =>
        sync ? child : AnimatedOpacity(opacity: frame == null ? 0 : 1, duration: const Duration(milliseconds: 350), child: child);
    Widget err(BuildContext _, Object _, StackTrace? _) => const SizedBox.shrink();
    if (src.isEmpty) {
      img = const SizedBox.shrink();
    } else if (src.startsWith('assets/')) {
      img = Image.asset(src, fit: fit, frameBuilder: fade, errorBuilder: err, semanticLabel: label);
    } else if (src.startsWith('data:image/')) {
      try {
        img = Image.memory(base64Decode(src.split(',').last), fit: fit, errorBuilder: err, semanticLabel: label);
      } catch (_) {
        img = const SizedBox.shrink();
      }
    } else if (src.startsWith('https://')) {
      img = Image.network(src, fit: fit, frameBuilder: fade, errorBuilder: err, semanticLabel: label);
    } else {
      img = const SizedBox.shrink();
    }
    return ClipRRect(
      borderRadius: BorderRadius.circular(radius),
      child: Stack(fit: StackFit.expand, children: [under, img]),
    );
  }
}

// A gradient over the lower part of a photo, so white text on it stays readable.
class Scrim extends StatelessWidget {
  const Scrim({super.key, this.strength = .72});
  final double strength;
  @override
  Widget build(BuildContext context) => DecoratedBox(
    decoration: BoxDecoration(
      gradient: LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        stops: const [.25, 1],
        colors: [
          Colors.transparent,
          const Color(0xFF1A0610).withValues(alpha: strength),
        ],
      ),
    ),
  );
}

// ---------- small pieces ----------
class UCard extends StatelessWidget {
  const UCard({super.key, required this.child, this.padding = const EdgeInsets.all(16), this.onTap, this.color});
  final Widget child;
  final EdgeInsets padding;
  final VoidCallback? onTap;
  final Color? color;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    return Material(
      color: color ?? u.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(20),
        side: BorderSide(color: u.line),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(padding: padding, child: child),
      ),
    );
  }
}

class Pill extends StatelessWidget {
  const Pill(this.text, {super.key, this.color, this.bg, this.icon});
  final String text;
  final Color? color, bg;
  final IconData? icon;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    final fg = color ?? u.ink2;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(color: bg ?? u.surface3, borderRadius: BorderRadius.circular(99)),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[Icon(icon, size: 14, color: fg), const SizedBox(width: 4)],
          Text(
            text,
            style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: fg),
          ),
        ],
      ),
    );
  }
}

Pill statusPill(BuildContext context, String status) {
  final u = context.u;
  return switch (status) {
    'done' => Pill('Done', color: u.ok, bg: u.ok50, icon: Icons.check_rounded),
    'doing' => Pill('In progress', color: u.goldInk, bg: u.gold50, icon: Icons.schedule_rounded),
    _ => Pill('Not started', color: u.muted, bg: u.surface3),
  };
}

Pill vendorPill(BuildContext context, String status) {
  final u = context.u;
  return status == 'booked'
      ? Pill('Booked', color: u.ok, bg: u.ok50, icon: Icons.check_circle_outline)
      : Pill('Shortlisted', color: u.rani, bg: u.rani50, icon: Icons.bookmark_outline);
}

const _avatarColors = [
  Color(0xFFC2185B),
  Color(0xFF0E6B5C),
  Color(0xFFB45309),
  Color(0xFF6D28D9),
  Color(0xFF0369A1),
  Color(0xFFBE123C),
  Color(0xFF047857),
  Color(0xFF9D174D),
];
int _hash(String s) {
  var h = 0;
  for (final c in s.codeUnits) {
    h = (h * 31 + c) & 0x7fffffff;
  }
  return h;
}

String initials(String name) {
  final w = name.replaceAll(RegExp(r'[^\p{L}\p{N} ]', unicode: true), ' ').trim().split(RegExp(r'\s+')).where((x) => x.isNotEmpty).take(2);
  final s = w.map((x) => x.characters.first).join().toUpperCase();
  return s.isEmpty ? '?' : s;
}

class UAvatar extends StatelessWidget {
  const UAvatar(this.name, {super.key, this.size = 40});
  final String name;
  final double size;
  @override
  Widget build(BuildContext context) => Container(
    width: size,
    height: size,
    alignment: Alignment.center,
    decoration: BoxDecoration(color: _avatarColors[_hash(name) % _avatarColors.length], shape: BoxShape.circle),
    child: Text(
      initials(name),
      style: TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: size * .38),
    ),
  );
}

class Bar extends StatelessWidget {
  const Bar(this.pct, {super.key, this.color, this.height = 8});
  final int pct;
  final Color? color;
  final double height;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    return ClipRRect(
      borderRadius: BorderRadius.circular(99),
      child: SizedBox(
        height: height,
        child: Stack(
          children: [
            Positioned.fill(child: ColoredBox(color: u.surface3)),
            Positioned.fill(
              child: Align(
                alignment: AlignmentDirectional.centerStart,
                child: FractionallySizedBox(
                  widthFactor: (pct.clamp(0, 100)) / 100,
                  heightFactor: 1,
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(99),
                      gradient: LinearGradient(colors: [color ?? u.rani, Color.lerp(color ?? u.rani, UC.gold, .45)!]),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class SectionTitle extends StatelessWidget {
  const SectionTitle(this.title, {super.key, this.action, this.onAction, this.padding = const EdgeInsets.fromLTRB(20, 24, 12, 10)});
  final String title;
  final String? action;
  final VoidCallback? onAction;
  final EdgeInsets padding;
  @override
  Widget build(BuildContext context) => Padding(
    padding: padding,
    child: Row(
      children: [
        Expanded(
          child: Text(title, style: display(20, color: context.u.ink)),
        ),
        if (action != null) TextButton(onPressed: onAction, child: Text(action!)),
      ],
    ),
  );
}

class StatTile extends StatelessWidget {
  const StatTile({super.key, required this.icon, required this.value, required this.label, this.color});
  final IconData icon;
  final String value, label;
  final Color? color;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    final c = color ?? u.rani;
    return Container(
      padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
      decoration: BoxDecoration(
        color: u.surface,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: u.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(color: c.withValues(alpha: .12), borderRadius: BorderRadius.circular(10)),
            child: Icon(icon, size: 19, color: c),
          ),
          const SizedBox(height: 8),
          Text(
            value,
            style: display(21, color: u.ink),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
          const SizedBox(height: 2),
          Text(
            label,
            style: TextStyle(fontSize: 12.5, color: u.muted, fontWeight: FontWeight.w600),
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
          ),
        ],
      ),
    );
  }
}

// Tiles two to a row, each row as tall as its tallest tile, so large text never gets cut off.
class TileGrid extends StatelessWidget {
  const TileGrid({super.key, required this.children, this.gap = 10});
  final List<Widget> children;
  final double gap;
  @override
  Widget build(BuildContext context) => Column(
    children: [
      for (var i = 0; i < children.length; i += 2) ...[
        if (i > 0) SizedBox(height: gap),
        IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(child: children[i]),
              SizedBox(width: gap),
              Expanded(child: i + 1 < children.length ? children[i + 1] : const SizedBox.shrink()),
            ],
          ),
        ),
      ],
    ],
  );
}

class EmptyState extends StatelessWidget {
  const EmptyState({super.key, required this.title, required this.text, this.image = '', this.icon = Icons.celebration_outlined, this.action, this.onAction});
  final String title, text, image;
  final IconData icon;
  final String? action;
  final VoidCallback? onAction;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    return UCard(
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          if (image.isNotEmpty) SizedBox(height: 140, child: Pic(image, icon: icon)),
          Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (image.isEmpty) ...[Icon(icon, color: u.rani, size: 28), const SizedBox(height: 10)],
                Text(title, style: display(19, color: u.ink)),
                const SizedBox(height: 6),
                Text(text, style: Theme.of(context).textTheme.bodyMedium),
                if (action != null) ...[const SizedBox(height: 14), FilledButton(onPressed: onAction, child: Text(action!))],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// A read-only note, for example "You can view this event".
class InfoNote extends StatelessWidget {
  const InfoNote(this.text, {super.key, this.icon = Icons.info_outline, this.color});
  final String text;
  final IconData icon;
  final Color? color;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    final c = color ?? u.peacock;
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: c.withValues(alpha: .09),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: c.withValues(alpha: .25)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 18, color: c),
          const SizedBox(width: 10),
          Expanded(
            child: Text(text, style: TextStyle(fontSize: 13.5, color: u.ink2, height: 1.4)),
          ),
        ],
      ),
    );
  }
}

class SavingDot extends StatelessWidget {
  const SavingDot({super.key});
  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final u = context.u;
    // Only build the spinner while saving: a hidden spinner still animates every frame.
    if (!s.saving) return const SizedBox(width: 12);
    return Padding(
      padding: const EdgeInsets.only(right: 12),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          SizedBox(width: 12, height: 12, child: CircularProgressIndicator(strokeWidth: 2, color: u.muted)),
          const SizedBox(width: 6),
          Text(
            'Saving',
            style: TextStyle(fontSize: 12, color: u.muted, fontWeight: FontWeight.w600),
          ),
        ],
      ),
    );
  }
}

// ---------- dialogs ----------
Future<bool> confirm(BuildContext context, {required String title, required String text, required String yes, bool danger = false}) async {
  final u = context.u;
  final r = await showDialog<bool>(
    context: context,
    builder: (c) => AlertDialog(
      title: Text(title, style: display(20, color: u.ink)),
      content: Text(text),
      actions: [
        TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Cancel')),
        FilledButton(
          style: danger ? FilledButton.styleFrom(backgroundColor: u.danger) : null,
          onPressed: () => Navigator.pop(c, true),
          child: Text(yes),
        ),
      ],
    ),
  );
  return r == true;
}

Future<String?> askText(BuildContext context, {required String title, String label = 'Name', String initial = '', String yes = 'Save', String hint = ''}) {
  final ctl = TextEditingController(text: initial);
  return showDialog<String>(
    context: context,
    builder: (c) => AlertDialog(
      title: Text(title, style: display(20, color: context.u.ink)),
      content: TextField(
        controller: ctl,
        autofocus: true,
        textCapitalization: TextCapitalization.sentences,
        decoration: InputDecoration(labelText: label, hintText: hint.isEmpty ? null : hint),
        onSubmitted: (v) => Navigator.pop(c, v.trim()),
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(c), child: const Text('Cancel')),
        FilledButton(onPressed: () => Navigator.pop(c, ctl.text.trim()), child: Text(yes)),
      ],
    ),
  );
}

// Text field that keeps its own controller and reports every change.
class LiveField extends StatefulWidget {
  const LiveField({
    super.key,
    required this.value,
    required this.onChanged,
    this.label,
    this.hint,
    this.maxLines = 1,
    this.enabled = true,
    this.keyboard,
    this.prefix,
    this.minLines,
  });
  final String value;
  final ValueChanged<String> onChanged;
  final String? label, hint, prefix;
  final int? maxLines, minLines;
  final bool enabled;
  final TextInputType? keyboard;
  @override
  State<LiveField> createState() => _LiveFieldState();
}

class _LiveFieldState extends State<LiveField> {
  late final TextEditingController c = TextEditingController(text: widget.value);
  final f = FocusNode();
  @override
  void didUpdateWidget(LiveField old) {
    super.didUpdateWidget(old);
    // Take a newer value from the server, but never while the person is typing.
    if (!f.hasFocus && widget.value != c.text) c.text = widget.value;
  }

  @override
  void dispose() {
    c.dispose();
    f.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => TextField(
    controller: c,
    focusNode: f,
    enabled: widget.enabled,
    maxLines: widget.maxLines,
    minLines: widget.minLines,
    keyboardType: widget.keyboard ?? (widget.maxLines == 1 ? TextInputType.text : TextInputType.multiline),
    textCapitalization: TextCapitalization.sentences,
    decoration: InputDecoration(labelText: widget.label, hintText: widget.hint, prefixText: widget.prefix, alignLabelWithHint: widget.maxLines != 1),
    onChanged: widget.onChanged,
  );
}

String scene(String name, String fallbackType) {
  final s = scenePhoto(name);
  return s.isNotEmpty ? s : scenePhoto(typeOf(fallbackType).name);
}

String eventPhoto(String type) => scenePhoto(type == 'wedding' ? 'wedding' : typeOf(type).name);

String countdown(String date) => untilText(date);
