# UtsavDost phone app (iOS and Android)

The UtsavDost event planner as a phone app, built with Flutter, so one codebase runs on iPhone and Android.
It uses the same Supabase project as the website (`stateless-apps`), so an account, an event or a message
made on the phone shows on the website and the other way round.

| | | | |
|---|---|---|---|
| ![Welcome](docs/screenshots/01-welcome.jpg) | ![Home](docs/screenshots/02-home.jpg) | ![Event](docs/screenshots/03-event.jpg) | ![Ceremony](docs/screenshots/04-ceremony.jpg) |
| ![Section](docs/screenshots/05-section.jpg) | ![Brief](docs/screenshots/06-brief.jpg) | ![Messages](docs/screenshots/07-messages.jpg) | ![Agreement](docs/screenshots/08-agreement.jpg) |
| ![Guests](docs/screenshots/09-guests.jpg) | ![Vendor search](docs/screenshots/10-search.jpg) | ![Portfolio](docs/screenshots/11-portfolio.jpg) | ![Vendor dashboard](docs/screenshots/12-vendor-dashboard.jpg) |

The screenshots are drawn from the demo data: `flutter test screenshots --update-goldens`, then `python3 tool/shrink_screenshots.py`.

## What's in it

- Separate customer and vendor accounts, with sign-up, log-in and one-tap demo accounts
- **Customers:** a home screen with the next ceremony and a countdown, events with progress and budget,
  ceremonies with date, time and venue, sections (photography, catering, decor, venue, makeup, music,
  invitations or your own) with status, budget, notes and to-dos, and guest lists with RSVP and paste-a-list
- **Vendors for each section:** search by words, service, city and price, portfolio pages with photos and
  call or email buttons, and "Add to a ceremony"
- **Details and messages for each vendor:** a brief made for the service, a list (shot list, menu…), up to 12
  reference photos from the camera or gallery, a message thread that refreshes while it's open, and an
  agreement each side ticks (changing a term clears both ticks; the database enforces this too)
- **Sharing:** a whole event (view or manage) or one vendor's details (view or edit) with anyone by email,
  plus "Send as text" for WhatsApp
- **Vendor side:** dashboard, customers working with you, create and edit portfolios with up to 4 photos,
  business profile
- Light and dark themes that follow the phone, the website's rani pink, marigold and peacock green colours,
  Fraunces and Plus Jakarta Sans fonts, and the 12 photo-style images from the website (bundled, so they
  show offline)

## Demo logins (password `demo123`)

- `priya@example.com`: a wedding with five ceremonies, and a birthday
- `kiran@example.com`: can edit the Sangeeth photography details only
- `meera@example.com`: can view the whole wedding
- `lens@example.com`: Lens & Light Studio, a vendor. Every sample vendor logs in with its email.

Demo accounts are shared by everyone who tries them.

## Run it

You need Flutter 3.50 or newer (`flutter --version`).

```sh
cd mobile
flutter pub get
flutter run            # on a connected phone or an emulator
flutter test           # data rules, tap-through flows and small-screen checks
```

## Get the Android app without installing anything

Every push that changes `mobile/` runs the **Mobile app** workflow on GitHub
(`.github/workflows/mobile.yml`): it runs the tests, builds `UtsavDost-<commit>.apk`, and checks that the
iPhone build compiles. Open the repository's **Actions** tab, pick the latest **Mobile app** run, and
download **UtsavDost-android-apk** under Artifacts. Unzip it, copy the APK to an Android phone and open it
(Android asks once to allow installs from that app).

This APK is signed with a debug key, which is fine for testing but not for the Play Store.

## Publishing

These steps need your own developer accounts, so they're yours to do.

**Google Play** (Google Play Console account, one-time fee):
1. Pick the app id in `android/app/build.gradle.kts` (`applicationId`, now `com.utsavdost.app`). It can't change after the first release.
2. Make an upload key (`keytool -genkey -v -keystore upload-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload`), keep it safe, and point the `release` signing config at it ([Flutter's guide](https://docs.flutter.dev/deployment/android)).
3. `flutter build appbundle --release`, then upload `build/app/outputs/bundle/release/app-release.aab` in the Play Console with a privacy policy, screenshots (in `docs/screenshots`) and the store listing.

**Apple App Store** (Apple Developer Program, yearly fee, and a Mac with Xcode):
1. Open `ios/Runner.xcworkspace` in Xcode, set your team under Signing & Capabilities, and check the bundle id (`com.utsavdost.app`).
2. `flutter build ipa --release`, then upload with Xcode's Organizer or Transporter and submit in App Store Connect ([Flutter's guide](https://docs.flutter.dev/deployment/ios)).

Before either store, turn on email confirmation and a real email sender in Supabase Auth, and decide
whether the shared demo accounts should stay.

## How it's built

- `lib/data/models.dart`: views over the same JSON rows the website saves. Each row is kept as it came in,
  so fields the website adds later survive a save from the phone.
- `lib/data/store.dart`: who is signed in, everything they can see, and every action. Writes go out one at a
  time, in order; text fields save a moment after typing stops; only changed columns are sent.
  Adding or removing a vendor in a section adds or removes its details row (`utsav_arrangements`), with
  the event details vendors and helpers read (`ctx`), exactly as the website does.
- `lib/data/supabase_backend.dart`: the Supabase calls. `test/support/memory_backend.dart` is an in-memory
  copy with the database's access rules and agreement trigger, loaded with the real demo data, for tests.
- `lib/screens/`: one file per screen. `lib/theme.dart`: colours, type and component styles.
- No database changes were needed: the app uses the website's tables, access rules and photo bucket as they are.

## Known gaps

- No push notifications yet: messages and agreement ticks refresh every 12 seconds while that page is open,
  and everything refreshes when you pull down or come back to the app.
- No invite emails for sharing (the person sees it when they log in with that email), no offline editing.
- Two people editing the same field at the same moment: the last save wins, as on the website.
