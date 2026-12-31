import 'package:material_ui/material_ui.dart';

import '../data/store.dart';
import '../theme.dart';

// Date and time fields that open the phone's pickers. Values use the website's formats:
// dates as 2027-02-12 and times as 19:00.
class DateField extends StatelessWidget {
  const DateField({super.key, required this.value, required this.onChanged, this.label = 'Date', this.enabled = true});
  final String value, label;
  final ValueChanged<String> onChanged;
  final bool enabled;
  @override
  Widget build(BuildContext context) {
    final d = parseDate(value);
    return _PickBox(
      label: label,
      icon: Icons.event_outlined,
      text: d == null ? 'Pick a date' : fmtDateLong(value),
      empty: d == null,
      enabled: enabled,
      onClear: d == null ? null : () => onChanged(''),
      onTap: () async {
        final now = DateTime.now();
        final r = await showDatePicker(context: context, initialDate: d ?? now, firstDate: DateTime(now.year - 2), lastDate: DateTime(now.year + 6));
        if (r != null) onChanged(ymd(r));
      },
    );
  }
}

class TimeField extends StatelessWidget {
  const TimeField({super.key, required this.value, required this.onChanged, this.label = 'Time', this.enabled = true});
  final String value, label;
  final ValueChanged<String> onChanged;
  final bool enabled;
  @override
  Widget build(BuildContext context) {
    final t = fmtTime(value);
    return _PickBox(
      label: label,
      icon: Icons.schedule_outlined,
      text: t.isEmpty ? 'Pick a time' : t,
      empty: t.isEmpty,
      enabled: enabled,
      onClear: t.isEmpty ? null : () => onChanged(''),
      onTap: () async {
        final p = value.split(':').map(int.tryParse).toList();
        final init = p.length >= 2 && p[0] != null && p[1] != null ? TimeOfDay(hour: p[0]!, minute: p[1]!) : const TimeOfDay(hour: 18, minute: 0);
        final r = await showTimePicker(context: context, initialTime: init);
        if (r != null) onChanged('${r.hour.toString().padLeft(2, '0')}:${r.minute.toString().padLeft(2, '0')}');
      },
    );
  }
}

class _PickBox extends StatelessWidget {
  const _PickBox({required this.label, required this.icon, required this.text, required this.empty, required this.onTap, required this.enabled, this.onClear});
  final String label, text;
  final IconData icon;
  final bool empty, enabled;
  final VoidCallback onTap;
  final VoidCallback? onClear;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    return InkWell(
      borderRadius: BorderRadius.circular(14),
      onTap: enabled ? onTap : null,
      child: InputDecorator(
        decoration: InputDecoration(
          labelText: label,
          enabled: enabled,
          prefixIcon: Icon(icon),
          suffixIcon: onClear != null && enabled ? IconButton(icon: const Icon(Icons.close_rounded, size: 18), tooltip: 'Clear', onPressed: onClear) : null,
        ),
        child: Text(
          text,
          style: TextStyle(color: empty ? u.faint : u.ink, fontWeight: FontWeight.w600, fontSize: 15),
        ),
      ),
    );
  }
}
