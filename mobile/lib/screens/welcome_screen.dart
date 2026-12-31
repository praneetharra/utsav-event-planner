import 'package:material_ui/material_ui.dart';

import '../config.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/logo.dart';
import 'auth_screen.dart';

class WelcomeScreen extends StatefulWidget {
  const WelcomeScreen({super.key});
  @override
  State<WelcomeScreen> createState() => _WelcomeScreenState();
}

class _WelcomeScreenState extends State<WelcomeScreen> {
  final _pages = PageController();
  int _page = 0;
  static const _slides = [
    (
      'assets/img/mandap.jpg',
      'Every ceremony in one plan',
      'Mehendi, Sangeeth, Haldi, the wedding day and the reception, each with its own date, venue and to-dos.',
    ),
    (
      'assets/img/photographer.jpg',
      'Find and brief your vendors',
      'Search photographers, caterers and decorators, then share poses, menus and reference photos with each one.',
    ),
    ('assets/img/sangeeth.jpg', 'Plan it together', 'Give family view or edit access, message vendors and agree the terms, from any phone.'),
  ];

  void _open(String mode, {bool demo = false}) => Navigator.of(context).push(
    MaterialPageRoute(
      builder: (_) => AuthScreen(mode: mode, showDemo: demo),
    ),
  );

  @override
  void dispose() {
    _pages.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final u = context.u;
    final pad = MediaQuery.paddingOf(context);
    return Scaffold(
      backgroundColor: const Color(0xFF1A0610),
      body: Stack(
        children: [
          Positioned.fill(
            child: PageView.builder(
              controller: _pages,
              itemCount: _slides.length,
              onPageChanged: (i) => setState(() => _page = i),
              itemBuilder: (_, i) => Pic(_slides[i].$1, label: _slides[i].$2),
            ),
          ),
          const Positioned.fill(child: IgnorePointer(child: Scrim(strength: .92))),
          Positioned(
            top: pad.top + 16,
            left: 20,
            child: Row(
              children: [
                const Logo(size: 38),
                const SizedBox(width: 10),
                Text(Brand.name, style: display(22, color: Colors.white)),
              ],
            ),
          ),
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: Padding(
              padding: EdgeInsets.fromLTRB(22, 0, 22, pad.bottom + 18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  AnimatedSwitcher(
                    duration: const Duration(milliseconds: 250),
                    child: Column(
                      key: ValueKey(_page),
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(_slides[_page].$2, style: display(32, color: Colors.white, height: 1.08)),
                        const SizedBox(height: 10),
                        Text(_slides[_page].$3, style: const TextStyle(color: Color(0xFFF3DDE7), fontSize: 15.5, height: 1.45)),
                      ],
                    ),
                  ),
                  const SizedBox(height: 18),
                  Row(
                    children: [
                      for (var i = 0; i < _slides.length; i++)
                        AnimatedContainer(
                          duration: const Duration(milliseconds: 250),
                          margin: const EdgeInsets.only(right: 6),
                          width: i == _page ? 22 : 7,
                          height: 7,
                          decoration: BoxDecoration(color: i == _page ? UC.gold : Colors.white38, borderRadius: BorderRadius.circular(9)),
                        ),
                    ],
                  ),
                  const SizedBox(height: 22),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton(onPressed: () => _open('signup'), child: const Text('Create a free account')),
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton(
                          style: OutlinedButton.styleFrom(
                            foregroundColor: Colors.white,
                            side: const BorderSide(color: Colors.white54, width: 1.4),
                          ),
                          onPressed: () => _open('login'),
                          child: const Text('Log in'),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: FilledButton(
                          style: FilledButton.styleFrom(backgroundColor: UC.gold, foregroundColor: const Color(0xFF2A1A00)),
                          onPressed: () => _open('login', demo: true),
                          child: const Text('Try the demo'),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Center(
                    child: Text(
                      Brand.tagline,
                      style: TextStyle(color: u.faint, fontSize: 12.5, fontWeight: FontWeight.w600),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
