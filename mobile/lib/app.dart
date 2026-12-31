import 'package:material_ui/material_ui.dart';

import 'config.dart';
import 'data/store.dart';
import 'screens/customer_shell.dart';
import 'screens/vendor_shell.dart';
import 'screens/welcome_screen.dart';
import 'theme.dart';
import 'widgets/common.dart';
import 'widgets/logo.dart';

class UtsavApp extends StatefulWidget {
  const UtsavApp({super.key, required this.store, this.themeMode = ThemeMode.system});
  final AppStore store;
  final ThemeMode themeMode;
  @override
  State<UtsavApp> createState() => _UtsavAppState();
}

class _UtsavAppState extends State<UtsavApp> with WidgetsBindingObserver {
  final messenger = GlobalKey<ScaffoldMessengerState>();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    widget.store.onNotice = (m) => messenger.currentState
      ?..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(m)));
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    final s = widget.store;
    // Save on the way out, and pick up other people's changes on the way back in.
    if (state == AppLifecycleState.paused) s.flush();
    if (state == AppLifecycleState.resumed && s.me != null) s.refresh();
  }

  @override
  Widget build(BuildContext context) {
    return StoreScope(
      store: widget.store,
      child: MaterialApp(
        title: Brand.name,
        debugShowCheckedModeBanner: false,
        scaffoldMessengerKey: messenger,
        theme: buildTheme(Brightness.light),
        darkTheme: buildTheme(Brightness.dark),
        themeMode: widget.themeMode,
        home: const _Root(),
      ),
    );
  }
}

class _Root extends StatelessWidget {
  const _Root();
  @override
  Widget build(BuildContext context) {
    final s = context.store;
    final Widget page;
    if (s.booting) {
      page = const _Splash(key: ValueKey('splash'));
    } else if (s.me == null) {
      page = const WelcomeScreen(key: ValueKey('welcome'));
    } else if (s.me!.isVendor) {
      page = VendorShell(key: ValueKey('vendor-${s.me!.id}'));
    } else {
      page = CustomerShell(key: ValueKey('customer-${s.me!.id}'));
    }
    return AnimatedSwitcher(duration: const Duration(milliseconds: 300), child: page);
  }
}

class _Splash extends StatelessWidget {
  const _Splash({super.key});
  // Matches the phone's launch screen (rani pink with the marigold mark), so start-up looks like one step.
  @override
  Widget build(BuildContext context) => const Scaffold(
    backgroundColor: UC.rani600,
    body: Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Logo(size: 72, tile: false, scale: 1),
          SizedBox(height: 18),
          Text(
            Brand.name,
            style: TextStyle(fontFamily: kDisplay, fontSize: 28, fontWeight: FontWeight.w600, color: Colors.white),
          ),
          SizedBox(height: 22),
          SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white70)),
        ],
      ),
    ),
  );
}
