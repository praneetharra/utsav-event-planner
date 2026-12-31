# UtsavDost event planner

An event planning app for Indian celebrations, with separate customer and vendor logins.

## Brand
The product name, tagline and footer credit live in one file, `brand.js` (`window.BRAND`). Change `name` there to rename the whole site (UtsavPlanner, UtsavDost or anything else).

## Design
- Colours: rani pink `#c2185b` (main), marigold `#f4a81d` (accent), peacock green `#0e6b5c` (support), set as CSS variables at the top of `styles.css`, with a dark theme that follows the device setting.
- Type: Fraunces for headings and Plus Jakarta Sans for everything else, from Google Fonts.
- Pictures: 12 photo-style images made with ElevenLabs (Seedream 5 Pro) live in `img/` and show everywhere, the claude.ai preview included: mandap, haldi, mehendi, sangeeth, reception, feast, decor, stage, venue, invitations, birthday and photographer. They are generated, not photos of real events or people. Extra free Unsplash photos (Unsplash License, ids in `data.js` `PH`) fill galleries on the hosted site only. `art.js` draws an illustration under every picture, which shows if an image can't load.
- Layout: sidebar on desktop, top bar and bottom tabs on phones.

## Phone app
A Flutter app for iOS and Android lives in [`mobile/`](mobile/README.md). It uses the same Supabase project, accounts and demo logins as this site, and GitHub builds an installable Android APK on every change (Actions tab, **Mobile app** workflow).

## Stack
Plain HTML, CSS and JavaScript with no build step, so any later stage can pick it up as is.

The same code runs in two ways:
- **Hosted site (GitHub Pages) with Supabase:** `config.js` names the Supabase project, `index.html` then loads supabase-js 2.120.1 and `backend.js`, and all data is saved in the database. Sharing, messages and agreement ticks reach other people on any device; the page checks for their changes every 20 seconds.
- **Browser-only (claude.ai preview, tests):** without `config.js`, data is kept in localStorage under the key `utsav-store-v1`.

Supabase project: `stateless-apps` (tables prefixed `utsav_`, photos in the `utsav-photos` storage bucket). See `supabase/schema.sql`.

- `backend.js`: Supabase login, loading everything the person can see, and saving only the rows that changed

- `index.html`: page shell, fonts, city list
- `brand.js`: product name, tagline and photo credit
- `art.js`: illustrations for ceremonies, services and the logo
- `config.js`: Supabase URL and publishable key (public by design; row level security protects the data)
- `styles.css`: the design system and all styling (light and dark)
- `data.js`: service categories, event types with suggested sub-events, and the made-up sample vendors
- `app.js`: state, sample data seeding, views, actions and form handling

## Demo logins (password `demo123` for all)
- Customer: `priya@example.com` (has a sample wedding with Mehendi, Sangeeth, Haldi, Wedding day and Reception, plus a birthday)
- Shared with: `kiran@example.com` can edit the Sangeeth photography details only; `meera@example.com` can view the whole wedding
- Vendor: `lens@example.com` (Lens & Light Studio). Every sample vendor in `data.js` can log in with its email.

## Data model (stage 2)
- Each vendor added to a section (`section.vendors[]`) carries its own working details: `brief` (fields per service, see `BRIEFS` in data.js), `list` (shot list, menu items...), `refs` (reference photos), `msgs` (customer and vendor messages) and `deal` (price, advance, includes, terms, and a tick from each side).
- `db.shares[]`: `{ eventId, scope: 'event' | 'arr', sub, sec, pid, email, name, role: 'view' | 'manage', by }`. Access is matched by the logged-in customer's email.
- Store version 3. Older browser data is upgraded on load (same localStorage key); version 3 adds the richer sample wedding.

## What's in the app
- Separate customer and vendor sign-up and log-in (a customer account can't log in on the vendor tab, and the other way round)
- Customers: pick an event type, choose suggested sub-events or add their own, then manage each sub-event's date, time and venue
- Each sub-event starts with Photography, Catering, Decor and Guest list sections; customers can add custom sections, rename or remove any
- Sections hold vendors (shortlisted or booked), budget, progress, notes and to-dos; the guest list has expected headcount, guests with RSVP and paste-a-list
- Event budget summary: planned spend across sections against the total budget
- Vendor search by keyword, service, city or area and max starting price, with portfolio pages showing photos, highlights and contact details
- "Add to sub-event" from search or a portfolio, or "Find vendors" from a section to add straight into it
- Vendors: dashboard, business profile, create, edit, preview and delete portfolios with up to 4 photos, and a list of customer plans they were added to
- Details and messages for each vendor in a sub-event: a brief made for the service (photography: style, poses, outfits, location spots; catering: number of people, serving style, catering area arrangement, dietary needs; and so on), a list (shot list, menu items), up to 12 reference photos, a message thread with the vendor, and an agreement that each side ticks. Changing the terms clears both ticks.
- Vendors open the same page from their dashboard to read the brief, add photos, reply and tick their side of the agreement
- Sharing: one vendor's details with a helper (view or edit), or the whole event (view or manage). View-only people can't change anything. Copy as text gives a summary to paste into WhatsApp or email.

## Known gaps for the next stage
- Invite emails or links for shared access, and notifications for new messages
- Live updates (the hosted page checks every 20 seconds) and edits by two people on the same field at once (the last save wins)
- New sign-ups need email confirmation or "Confirm email" turned off in Supabase Auth; Supabase's built-in mailer only sends to the project team
- Demo accounts are shared by anyone who opens the site
- Messaging or enquiries between customer and vendor, quotes and bookings
- Map or distance-based "near me" search, reviews, availability calendars
- Guest invitations and RSVP links, payments and budget tracking per payment
