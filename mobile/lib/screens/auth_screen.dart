import 'package:material_ui/material_ui.dart';

import '../config.dart';
import '../data/backend.dart';
import '../data/catalog.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/logo.dart';

// Separate customer and vendor accounts, as on the website: a customer account can't log in
// on the vendor side, and the other way round.
class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key, this.mode = 'login', this.showDemo = false});
  final String mode;
  final bool showDemo;
  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _Demo {
  final String email, name, what, role;
  const _Demo(this.email, this.name, this.what, this.role);
}

const _demos = [
  _Demo('priya@example.com', 'Priya', 'Planning a wedding with five ceremonies and a birthday', 'customer'),
  _Demo('kiran@example.com', 'Kiran', 'Helping with the Sangeeth photography', 'customer'),
  _Demo('meera@example.com', 'Meera', 'Can view the whole wedding', 'customer'),
  _Demo('lens@example.com', 'Lens & Light Studio', 'A photographer working with Priya', 'vendor'),
];

class _AuthScreenState extends State<AuthScreen> {
  late String mode = widget.mode;
  String role = 'customer';
  bool busy = false, hide = true;
  String? err, info;
  final email = TextEditingController(),
      pass = TextEditingController(),
      name = TextEditingController(),
      business = TextEditingController(),
      phone = TextEditingController();
  String? city;
  final form = GlobalKey<FormState>();

  @override
  void dispose() {
    for (final c in [email, pass, name, business, phone]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _go(Future<void> Function() f) async {
    setState(() {
      busy = true;
      err = null;
      info = null;
    });
    try {
      await f();
      if (mounted && context.storeRead.me != null) Navigator.of(context).popUntil((r) => r.isFirst);
    } on AuthFailure catch (e) {
      setState(() => err = e.message);
    } catch (e) {
      setState(() => err = 'Something went wrong. Check your connection and try again.');
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  void _submit() {
    if (!form.currentState!.validate()) return;
    final s = context.storeRead;
    if (mode == 'login') {
      _go(() => s.signIn(email.text, pass.text, role));
    } else {
      _go(() async {
        final ok = await s.signUp(
          role: role,
          name: name.text,
          email: email.text,
          password: pass.text,
          city: city ?? '',
          business: business.text,
          phone: phone.text,
        );
        if (!ok) {
          setState(() {
            mode = 'login';
            info = 'Check your email for a link to confirm your account, then log in here.';
          });
        }
      });
    }
  }

  void _demo(_Demo d) {
    setState(() => role = d.role);
    _go(() => context.storeRead.signIn(d.email, Brand.demoPassword, d.role));
  }

  @override
  Widget build(BuildContext context) {
    final u = context.u;
    final signup = mode == 'signup';
    final vendor = role == 'vendor';
    return Scaffold(
      appBar: AppBar(),
      body: SafeArea(
        top: false,
        child: Form(
          key: form,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(22, 0, 22, 30),
            children: [
              Row(
                children: [
                  const Logo(size: 44),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(signup ? 'Create your account' : 'Welcome back', style: display(28, color: u.ink)),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                signup ? 'Free for families and for vendors.' : 'Log in to pick up where you left off, on any device.',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 20),
              SegmentedButton<String>(
                segments: const [
                  ButtonSegment(value: 'customer', label: Text("I'm planning an event"), icon: Icon(Icons.celebration_outlined)),
                  ButtonSegment(value: 'vendor', label: Text("I'm a vendor"), icon: Icon(Icons.storefront_outlined)),
                ],
                selected: {role},
                showSelectedIcon: false,
                onSelectionChanged: busy ? null : (v) => setState(() => role = v.first),
              ),
              const SizedBox(height: 18),
              if (widget.showDemo || mode == 'login') ...[_DemoBox(onPick: busy ? null : _demo, role: role), const SizedBox(height: 18)],
              if (signup) ...[
                TextFormField(
                  controller: name,
                  textCapitalization: TextCapitalization.words,
                  decoration: InputDecoration(labelText: vendor ? 'Your name' : 'Your name', prefixIcon: const Icon(Icons.person_outline)),
                  validator: (v) => (v ?? '').trim().isEmpty ? 'Please enter your name.' : null,
                ),
                const SizedBox(height: 12),
                if (vendor) ...[
                  TextFormField(
                    controller: business,
                    textCapitalization: TextCapitalization.words,
                    decoration: const InputDecoration(labelText: 'Business name', prefixIcon: Icon(Icons.storefront_outlined)),
                    validator: (v) => (v ?? '').trim().isEmpty ? 'Please enter your business name.' : null,
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: phone,
                    keyboardType: TextInputType.phone,
                    decoration: const InputDecoration(labelText: 'Phone (shown to customers)', prefixIcon: Icon(Icons.phone_outlined)),
                  ),
                  const SizedBox(height: 12),
                ],
                DropdownButtonFormField<String>(
                  isExpanded: true,
                  initialValue: city,
                  decoration: const InputDecoration(labelText: 'City', prefixIcon: Icon(Icons.location_on_outlined)),
                  items: [for (final c in cities) DropdownMenuItem(value: c, child: Text(c))],
                  onChanged: (v) => setState(() => city = v),
                ),
                const SizedBox(height: 12),
              ],
              TextFormField(
                controller: email,
                keyboardType: TextInputType.emailAddress,
                autofillHints: const [AutofillHints.email],
                autocorrect: false,
                decoration: const InputDecoration(labelText: 'Email', prefixIcon: Icon(Icons.mail_outline)),
                validator: (v) => RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch((v ?? '').trim()) ? null : 'Enter an email like name@example.com.',
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: pass,
                obscureText: hide,
                autofillHints: [signup ? AutofillHints.newPassword : AutofillHints.password],
                decoration: InputDecoration(
                  labelText: 'Password',
                  prefixIcon: const Icon(Icons.lock_outline),
                  suffixIcon: IconButton(
                    icon: Icon(hide ? Icons.visibility_outlined : Icons.visibility_off_outlined),
                    tooltip: hide ? 'Show password' : 'Hide password',
                    onPressed: () => setState(() => hide = !hide),
                  ),
                ),
                onFieldSubmitted: (_) => _submit(),
                validator: (v) => (v ?? '').length < 6 ? 'Use at least 6 characters.' : null,
              ),
              if (err != null) ...[const SizedBox(height: 14), InfoNote(err!, icon: Icons.error_outline, color: u.danger)],
              if (info != null) ...[const SizedBox(height: 14), InfoNote(info!, icon: Icons.mark_email_read_outlined)],
              const SizedBox(height: 18),
              FilledButton(
                onPressed: busy ? null : _submit,
                child: busy
                    ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white))
                    : Text(signup ? (vendor ? 'Create vendor account' : 'Create account') : 'Log in'),
              ),
              const SizedBox(height: 8),
              TextButton(
                onPressed: busy
                    ? null
                    : () => setState(() {
                        mode = signup ? 'login' : 'signup';
                        err = null;
                        info = null;
                      }),
                child: Text(signup ? 'I already have an account' : 'New here? Create an account'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _DemoBox extends StatelessWidget {
  const _DemoBox({required this.onPick, required this.role});
  final void Function(_Demo)? onPick;
  final String role;
  @override
  Widget build(BuildContext context) {
    final u = context.u;
    final list = _demos.where((d) => d.role == role).toList();
    return Container(
      padding: const EdgeInsets.fromLTRB(14, 12, 14, 8),
      decoration: BoxDecoration(
        color: u.gold50,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: u.gold.withValues(alpha: .45)),
      ),
      child: Material(
        type: MaterialType.transparency,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(Icons.auto_awesome, size: 18, color: u.goldInk),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Try a demo account',
                    style: TextStyle(fontWeight: FontWeight.w800, color: u.ink),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 4),
            Text('Sample data, shared by everyone who tries it. Password ${Brand.demoPassword}.', style: TextStyle(fontSize: 12.5, color: u.muted)),
            const SizedBox(height: 6),
            for (final d in list)
              ListTile(
                contentPadding: EdgeInsets.zero,
                dense: true,
                leading: UAvatar(d.name, size: 36),
                title: Text(d.name),
                subtitle: Text(d.what, style: TextStyle(fontSize: 12.5, color: u.muted)),
                trailing: Icon(Icons.arrow_forward_rounded, color: u.rani),
                onTap: onPick == null ? null : () => onPick!(d),
              ),
          ],
        ),
      ),
    );
  }
}
