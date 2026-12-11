# Civic Frontend

The two clients of the Civic issue platform, plus the packages they share. Citizens report local
problems, workers resolve them, and admins (state, district, taluka, ward) manage both. The API is
[civic-backend](https://github.com/manthan161203/civic-backend).

| Folder | What it is | Stack |
|---|---|---|
| [admin/](admin/README.md) | Web console for admins | Next.js 16.5, React 19.3, TanStack Query, zustand, Tailwind v4, Jest |
| [mobile/](mobile/README.md) | App for citizens and workers (Android, iOS and web) | Expo SDK 58, expo-router, React Native 0.88, zustand |
| `packages/api-client/` | `@civic/api-client`: the one HTTP client both apps build from | TypeScript, axios |
| `packages/domain/` | `@civic/domain`: labels, checks and location helpers (the admin tree, mobile's one-level-at-a-time picker) both apps share | TypeScript |
| `packages/ui-tokens/` | `@civic/ui-tokens`: the design tokens both apps draw with (colours light and dark, type, space, radius, elevation, motion) | TypeScript |
| `packages/api-types/` | `@civic/api-types`: types and a role map generated from the backend | openapi-typescript |

## Run it locally

You need Node.js 24 (see `.nvmrc`), `make`, and the backend running on
http://localhost:8000 (see its README). Use `npx expo`; never install a global `expo-cli`.

```bash
make install                         # npm ci for every workspace, from the one root lockfile
cp admin/.env.example admin/.env.local
cp mobile/.env.example mobile/.env
make run-admin                       # admin console on http://localhost:3000
make run-mobile-web                  # mobile app in the browser on http://localhost:8081
make run-mobile                      # Expo Go on a phone on the same Wi-Fi
```

`make help` lists every target. The ones used daily:

| Command | What it does |
|---|---|
| `make lint` / `make typecheck` / `make test` | ESLint, tsc, and the Jest suite |
| `make i18n-check` | Mobile translations: every key in English, Gujarati and Hindi with the same `{params}`; lists text still written in screens ([mobile/src/i18n/README.md](mobile/src/i18n/README.md)) |
| `make check` | Everything CI runs, one step at a time |
| `make api-types` | Regenerate `packages/api-types` after a backend API change |
| `make tokens` | Regenerate `admin/app/tokens.css` after changing `packages/ui-tokens` |

Dependencies live in one root `package-lock.json`. Both apps pin React to exactly the version the
Expo SDK needs (19.3.0 for SDK 58); upgrade React only together with Expo. If the Expo Go in the
app store does not match SDK 58 yet, install it from `npx expo start` on Android (press `a`), and
through TestFlight or `eas go` on iOS.

## How the code fits together

- Both apps talk to the backend only through `@civic/api-client`, configured in
  `admin/src/api/http.js` and `mobile/src/api/client.js` (base URL and where tokens are kept). It
  refreshes tokens, retries only requests that are safe to repeat (never an answer that names a
  reason in `errors[].code`, and a 503 only with `Retry-After`), unwraps the `/api/v1` response
  envelope and turns every failure into an `ApiError` (with `code`, and `isOffline` only when the
  device has no connection; mobile passes NetInfo's view as `isOnline` and expo-crypto UUIDs for
  request ids and idempotency keys).
- The backend is moving domain by domain to `/api/v1`. When a domain moves, both apps switch to it
  in a paired pull request. Moved so far: **locations**, **auth**, **profile** and **issues** (reading,
  reporting and changing issues; comments, votes and the rest follow) in `src/features/<domain>/` in each app.
- Feature code is moving into `src/features/<domain>/` in each app, as TypeScript. Values both apps
  need (role and issue-type labels, location helpers, `getImageUrl`) live once in `@civic/domain`.
- The homepage, the mobile app and the admin console share one design system, **Civic Seva 2.0**
  (light by default; the admin console keeps a dark option): [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md)
  holds its tokens, motion rules, components and the loading, empty and error state of every screen.
  Icons are Lucide and the font is Inter in all three. The token values live once in
  `@civic/ui-tokens`: admin reads them as Tailwind classes, mobile through `useTheme()`.

The plan and its checklist (P1 tooling → P6 cutover) are in
[docs/PRODUCTION-READINESS.md](docs/PRODUCTION-READINESS.md). The rules for working here,
including for AI assistants, are in [CLAUDE.md](CLAUDE.md).

## Status and recent changes

Every branch adds one line here when it merges, newest first.

| PR | Branch | What changed |
|---|---|---|
| #108 | `chore/i18n-fail-on-literals` | Every screen is translated (B70 done), so `i18n-check` now fails on any untranslated user-facing text |
| #107 | `feat/build6-i18n-issue` | Gujarati and Hindi (B70) for the issue screen and its sheets (flag, dispute, survey, rating, report the worker, comments), the report flow, the home issue lists, SOS and the assistant chat (`issue` namespace, 342 keys); `report.tsx` keeps one translation on `issue.report.*` and the duplicate `citizen.report` keys are gone; the issue timeline uses the shared issue-track step keys; every area of the app is at 0 literals |
| #106 | `feat/build6-i18n-citizen` | Mobile translation for the citizen screens (B70): home, map, the report flow, announcements, notifications, rewards, leaderboard, ward subscriptions, profile and its sheets (edit profile, change phone, home location, Download my data, delete account), complaints and surveys, the location pickers and voice-note errors read the `citizen` namespace in English, Gujarati and Hindi; counts are plural keys; dates follow the app's language; reward events, map filters, complaint reasons and picker levels are keys; level names reuse `worker.levels.*` (`getRewardLevelLabel`) |
| #105 | `feat/build6-i18n-auth` | Gujarati and Hindi (B70) for sign-in, register, OTP, Aadhaar, forgot, reset and change password, setup, and the shared components (`auth` and `components` namespaces, 216 keys); validation messages and our own error fallbacks translated, server messages kept as sent; setup and profile sheet errors redraw in a newly tapped language; issue card and points dates follow the app language; the web Google button in the app's language |
| #104 | `feat/build6-i18n-worker` | Worker screens in Gujarati and Hindi (B70): Today, tasks, map, stats, rewards, leaderboard, history, shifts, alerts, profile and the task screen read every text from the `worker` namespace (265 keys in en, gu and hi), including shift validation, task age, day names, AM/PM and plurals; statuses, priorities and the role from `@civic/domain`, dates in the reader's locale; the worker profile's edit sheet gets the language choice the citizen profile has |
| #103 | `feat/build6-i18n-core` | Mobile translation foundation (B70): an in-house `src/i18n` module (`useT()`, `t()`, `{name}` parameters, plurals by `count`, English fallback), the language from the user's profile, else the last chosen on the device, else the device's; dictionaries per namespace in English, Gujarati and Hindi; Gujarati and Hindi in the system face; `APP_LANGUAGES` and gu / hi labels for issue types, statuses, priorities, roles and relative time in `@civic/domain`; one language list, and choosing a language switches the app at once; the shell translated (tabs, titles, offline banner, error and crash screens, toasts, confirm buttons, admin-blocked, not-found); `make i18n-check` in `make check` and CI |
| #102 | `fix/build6-admin-comms` | Admin console build 6 fixes: a Notifications inbox and an alerts bell for every admin (`/api/v1/me/notifications`); PlacePicker (district, taluka, ward, scoped to the admin) for the worker ward, announcements and overrides; announcements offer only the admin's own area and confirm before publishing; AI insights shows figures before the written summary; Messages writes to anyone `/admin/messages/recipients` allows, upward too; maps pan to typed coordinates and draw a radius (MapCircle); geofences can be edited, alerted and inspected, and their count follows deletes; overrides and squads are picked by name, not id; issue types can be unapproved, renamed and deleted; Flags and Complaints page through the server |
| #101 | `fix/build6-admin-core` | Admin console build 6 fixes: only the content pane scrolls; masked fields show typed digits; Add and Edit admin take an email; the Admins list names places, shows Active or Deactivated and can reactivate; a first password can be set and the session is kept after a change; Issues marks duplicates, confirms bulk actions, exports its filters, opens any linked issue and follows a new ?search=; the panel map no longer zooms on scroll; the Assign dialog searches every worker; the Surveys CSV exports every page; SLA counts resolved issues; an ended session is not a Sentry error |
| #100 | `fix/build6-screens-account` | Sign-in, profile and worker screens from build 6: sign-in opens on Password and says codes go by email, Create an account on both tabs, a Terms of Service link; forgot password checks the code (`verify-reset-code`) before the reset step and shows its progress and the server's message; change password keeps the session (stores the returned tokens, registers the push token again) and opens from both profiles, as Set a password when there is none; Change phone number hidden while `/api/v1/meta` says it is off; Download My Data saves a JSON file (expo-file-system, expo-sharing; a download on the web); Delete account in a Danger zone; the real version and build (expo-application); profile and resolve photos sent as real files on the web (`appendPhoto`); a short block reason caught in the sheet; admin replies and the unblock note on the task; worker labels that fit; badges on Rewards; the task map fitted to the tasks; one reward event map for citizens and workers |
| #99 | `fix/build6-screens-issue` | Citizen screens from build 6: the issue screen gets a solid top bar, short fact dates, one plain photo-check line for citizens (nothing until the check has run), the citizen's dispute decision and note, a confirm before reopening, an unanswered survey and "Report the worker" only for the reporter; Home search results sit under the search box; reward labels, "1 badge" and chat code spans fixed; the report's voice note sits above the box and an out-of-area place returns to the Place step; SOS falls back to the home point and never sends 0,0; the citizen map reloads on focus |
| #98 | `fix/build6-mobile-core` | Mobile core fixes from build 6: keyboard handling on Android (react-native-keyboard-controller; comment box, assistant, forms, sheets, location pickers in full-height sheets), a worker asked for location once instead of in a loop, push taps routed by role from background, cold start and foreground, places loaded one level at a time and cleared at sign-out with the offline queue, inbox and search, no retry for a 503 without Retry-After or a coded error (`ApiError.code`), offline only when offline, expo-crypto request ids, toasts above sheets, a role check on the task screen, no Aadhaar page while it is off, a branded not-found page, the real admin console URL, and a centred column on wide web windows |
| #97 | `chore/api-types-build-6` | API types regenerated for the build 6 backend fixes (civic-backend #104-#106); the report screen sends `confirmed_not_duplicate` when the citizen says theirs is a different problem (B41); SOS stops sending the dropped `ward` field |
| #96 | `fix/build6-website` | Website fixes from build 6: a `/terms` page (not a government service, call 112 in an emergency, fair use, content licence, governing law) linked from every footer; the Play badge and FAQ link the Google Play test through the new `PLAY_STORE_URL` build argument (set it to the store listing on launch day); `robots.txt`, `sitemap.xml`, a 1200x630 share image and Open Graph and Twitter card tags on every page |
| #94 | `fix/android-hermes-and-ux` | Android fixes from the first device test: issue lists no longer fall into the error screen (Hermes has no `Intl.RelativeTimeFormat`; `formatRelativeTime` falls back to matching English), sign-in screens keep a brand strip behind the status bar, long location lists (gram panchayats) get a search box, and Ward Subscriptions loads the location tree once per session instead of twice per visit |
| #93 | `fix/android-startup-crash` | Android release builds no longer crash on launch: R8 keep rules for WorkManager and Room (`expo-build-properties` `extraProguardRules` in `mobile/app.config.js`) |
| #91 | `feat/child-safety-page` | Website `/child-safety` page (standards against child sexual abuse and exploitation, how to report, what happens, contact), which Google Play requires for the Social category; linked from every page's footer |
| #89 | `feat/play-store-ready` | Ready for Google Play: package `tech.civicseva.app` (and `.staging`, `.dev`), storage and media permissions blocked, no background audio service, permission prompts say Civic Seva; website `/privacy` and `/delete-account` pages with footer links, and the app domain's old copies redirect there |
| #87 | `feat/design-system-2` | Civic Seva 2.0 across homepage, admin and mobile: new tokens (Inter, saffron, brand gradient, rounder corners), Lucide icons, light by default; admin shell, primitives and every page restyled, Admin guide rebuilt as Help; mobile primitives, floating tab bar, every screen restyled, `legacy.ts` removed, new icon, splash and Android notification icon; homepage v2 with self-hosted Inter and live stats; "Civic Seva" everywhere; Ionicons dependency removed |
| #85 | `chore/production-branch` | Branches: `main` renamed to `production` (what is live) and `development` made the default; both protected (pull requests only, CI must pass, no force-push or deletion, admins included); CI runs on both; releases are a pull request `development` → `production`, then a `vX.Y.Z` tag |
| #84 | `feat/public-website` | The public website in `mobile/website/` (served by the `civic-web` image on port 8081 at the bare domain): a light, clean home page with a phone mockup of the app, a bento feature grid, civic-sense habits, roles and FAQ; a Contact us page whose form posts to `POST /api/v1/public/contact`; a 404 page; the new Civic Seva logo (pin with a check, city skyline, saffron sparkle). `SITE_DOMAIN` is a new build argument and repository variable |
| #83 | `build/release-images` | Tag-based releases: the Release workflow builds `civic-admin` and `civic-web` (new `mobile/Dockerfile.web`, nginx serving the Expo web build with the Play pages, the support email filled in at build time) from GitHub variables, pushes them to GHCR and deploys after approval through civic-backend's `deploy/release.sh` |
| #82 | `build/production-deploy` | Production builds: `admin/Dockerfile` (Next standalone, run by civic-backend's `deploy/`), `npm run build:web --workspace mobile` for the mobile web app, the privacy and account-deletion pages Google Play links to (`mobile/public/`), Play internal-track submit, `EXPO_PUBLIC_AADHAAR_ENABLED=false` hides Aadhaar sign-in in production, and the delete-account dialog now says reports stay without the person's name |
| #81 | `chore/api-types-ward-from-pin` | API types regenerated after backend #84 (a report with no ward is filed in the ward nearest its pin; the `ward` field description changed) |
| #80 | `fix/relative-photo-links` | Admin Disputes photos load through `getImageUrl` like the issue panel, since the backend (#83) now gives photo links as paths without an address |
| #79 | `fix/expo-go-ios-map` | Maps show in Expo Go on iPhone (Apple Maps there, since Expo Go has no Google Maps on iOS); own builds keep Google Maps |
| #78 | `chore/final-cleanup` | Api types only `/api/v1` and `/health` (backend #82 removed the legacy routes); the worker profile's availability switch shows the real value; `expo-camera` removed |
| #77 | `chore/mobile-logger-dead-files` | Mobile logger writes to the console only in development and batches its stored records; `Screen.jsx` and `secureStoreShim.js` removed |
| #76 | `feat/mobile-v1-workers` | Mobile worker screens, worker complaints and offline sync on `/api/v1` (`src/features/workers`, `src/features/sync`); neither app calls a legacy backend path any more |
| #75 | `feat/mobile-v1-notifications-rewards` | Mobile notifications, announcements, ward subscriptions, rewards, badges and leaderboards on `/api/v1` (`src/features/{notifications,announcements,rewards}`) |
| #74 | `feat/admin-v1-overrides-messages` | Admin overrides and messages on `/api/v1/admin` (`src/features/adminOversight`); the admin console calls no legacy backend path, `adminApi` is gone; the leaderboard page fixed |
| #73 | `feat/admin-v1-comms` | Admin flags, announcements, geofences and geofence broadcasts on `/api/v1/admin` (`src/features/adminComms`) |
| #72 | `feat/admin-v1-people` | Admin citizens, sub-admins and account deletion on `/api/v1/admin` (`src/features/adminPeople`); capabilities name v1 endpoints; the access map no longer opens paged admin lists to every role |
| #71 | `feat/admin-v1-workers` | Admin workers, worker leaderboard and worker complaints on `/api/v1/admin` (`src/features/adminWorkers`); a failed invitation email now shows the temporary password instead of losing it |
| #70 | `feat/admin-v1-issues` | Admin issues, blocked tasks and squads on `/api/v1/admin/issues` (`src/features/adminIssues`); blocked tasks loses the Order select the server ignored |
| #69 | `feat/admin-v1-insights-map` | Admin dashboard, analytics, AI insights, map data, SOS banner and sidebar scope on `/api/v1/admin` (`src/features/insights`, `src/features/map`); dashboard and analytics on TanStack Query; endpoint access now covers the v1 admin routes |
| #68 | `feat/admin-security-headers` | Admin sends a CSP listing only the hosts it uses (API, Cloudinary, map style host, Google sign-in, Google Maps with a key), plus frame, nosniff, referrer, permissions and (production) HSTS headers |
| #67 | `feat/admin-cookie-auth` | The admin console signs in with the backend's httpOnly cookies and echoes the CSRF cookie on writes (`authMode: 'cookie'` in `@civic/api-client`; `NEXT_PUBLIC_AUTH_MODE=bearer` keeps localStorage); the backend's `CORS_ORIGINS` must list the console |
| #66 | `chore/api-types-suggestion-explanation` | `@civic/api-types` regenerated for backend #69 (`?explain=true` and `explanation` on the worker suggestions) |
| #65 | `chore/api-types-moderation-translation` | `@civic/api-types` regenerated for backend #66 (admin flags: `source`, nullable `reporter_id`) and #67 (`/api/v1/ai/issues/{issue_id}/translation`) |
| #64 | `fix/sentry-tunnel-spans` | Sentry checked end to end, three fixes: admin reports go through the console's own `/monitoring` route because content blockers dropped requests to sentry.io; Sentry 11 skips `beforeSendTransaction` for streamed spans, so `beforeSendSpan` now cuts query strings from span names and URLs; both apps ask Sentry not to infer the sender's IP |
| #63 | `chore/api-types-report-assist` | `@civic/api-types` regenerated for backend #64 (`POST /api/v1/ai/report-assist`: `ReportAssistResponse`, `ReportSuggestion`) |
| #61 | `feat/sentry` | Sentry in both apps, without personal data: `@sentry/nextjs` in the admin console (browser and server, `instrumentation*.ts`, build wrapped by `withSentryConfig`) and `@sentry/react-native` in the mobile app (Expo plugin, `getSentryExpoConfig` in Metro, root wrapped); both report through the existing logger sinks, collect no user, cookies, headers, bodies or query strings, drop console breadcrumbs and cut URL queries; source maps upload only with `SENTRY_AUTH_TOKEN`; DSNs `NEXT_PUBLIC_SENTRY_DSN` / `EXPO_PUBLIC_SENTRY_DSN` |
| #62 | `chore/api-types-sync` | `@civic/api-types` regenerated for backend #62 (`/api/v1/sync`); the offline queue already sends timestamps with a timezone |
| #60 | `chore/api-types-admin-map-public-setup` | `@civic/api-types` regenerated for backend #60 (`/api/v1/admin/flags`, `/heatmap`, `/sos`) and #61 (`/api/v1/public`, `/api/v1/setup`); `derive-endpoint-access.py` also scans `app/api`, where the health probes now live |
| #59 | `feat/google-sign-in` | Google sign-in: Google's own button on the mobile login screen (native SDK on Android and iOS, hidden in Expo Go; Google Identity Services on mobile web) and on the admin console login (`create_account: false`, so only an existing admin gets in); the iOS URL scheme now comes from the `@react-native-google-signin` plugin with the reversed client ID (the hand-written one used the whole ID and never matched); placeholder client IDs removed from `mobile/.env.example`; `@civic/api-types` regenerated for the backend's `create_account` |
| #58 | `chore/api-types-admin-issue-operations` | `@civic/api-types` regenerated for backend #58 (`/api/v1/admin/issues/bulk`, `/auto-assign-open`, `/export`, `/{issue_id}/squad`); the console's bulk typedef points at `BulkIssueActionRequest` |
| #57 | `chore/api-types-admin-geofences` | `@civic/api-types` regenerated for backend #57 (`/api/v1/admin/geofences`, `/admin/geofence-alerts`); the console's geofence typedefs point at `GeofenceCreateRequest`, `GeofenceUpdateRequest` and `PageResponse_GeofenceResponse_` |
| #56 | `chore/api-types-admin-messages-announcements` | `@civic/api-types` regenerated for backend #54 (`/api/v1/admin/messages`, `/admin/announcements`); the console's message and announcement typedefs point at `AdminMessageSendRequest` and `AnnouncementCreateRequest` |
| #55 | `feat/firebase-messaging` | Push works on iPhone: the app registers a real FCM token from React Native Firebase instead of `getDevicePushTokenAsync` (Apple's raw token, which FCM rejects) and keeps it fresh; Firebase project `civic-517005`, per-environment config files from `credentials/` or EAS file variables, iOS push entitlement and background mode; Expo Go and web keep working without Firebase |
| #54 | `chore/api-types-admin-overrides` | `@civic/api-types` regenerated for backend #53 (`/api/v1/admin/overrides`; grants now take effect); the console's grant typedef points at `OverrideGrantRequest` |
| #53 | `chore/api-types-admin-people` | `@civic/api-types` regenerated for backend #52 (`/api/v1/admin/citizens`, `/admins`, `/users/{id}`); the console's sub-admin typedefs point at `SubAdminCreateRequest` and `SubAdminUpdateRequest` |
| #52 | `chore/api-types-admin-workers` | `@civic/api-types` regenerated for backend #51 (`/api/v1/admin/workers` and worker suggestions); the console's worker typedefs point at `WorkerCreateRequest`, `WorkerUpdateRequest` and `WorkerInvitationResponse` |
| #51 | `feat/otp-delivery-message` | Mobile OTP screen and admin login say where the sign-in code went: by text, or to the masked account email while the backend sends codes by email (`OTP_DELIVERY`, backend #50); forgot-password says "by text or to your email" |
| #50 | `chore/api-types-admin-insights` | `@civic/api-types` regenerated for backend #49 (admin dashboard, analytics, insights, ward digest and SLA risks on `/api/v1/admin`); the console's `DashboardStats` typedef points at `AdminDashboardResponse` |
| #49 | `chore/api-types-admin-issues` | `@civic/api-types` regenerated for backend #48 (`/api/v1/admin/issues` and `/api/v1/admin/me/scope`); no type the apps use changed |
| #48 | `chore/api-types-wave-8` | `@civic/api-types` regenerated for backend #41-#46 (worker tasks, settings, complaints, rewards, notifications on `/api/v1`), so the "API types match the backend" check passes again; renamed types in the API wrappers; the worker leaderboard keys rows by `worker_id`, as the backend no longer sends `phone` |
| #47 | `fix/mobile-web-sign-in-loop` | Mobile web no longer freezes after a new citizen signs in, and the leaderboard, subscriptions, task history and shifts open on web: hidden tabs use `tabBarItemStyle` instead of `href: null` (a lint rule keeps it that way); sign-in goes straight to setup; no BackHandler error on web |
| #46 | `feat/google-maps-web` | Web maps (admin and mobile web) on Google Maps when a browser key and Map ID are set, MapLibre + OpenFreeMap otherwise; map popups follow light and dark on both |
| #45 | `feat/redesign-sign-in` | Mobile login, OTP, register and Aadhaar redesigned: inline errors, six-box code with paste and autofill, shared form primitives |
| #44 | `feat/redesign-admin-issues` | Admin issue detail as a side sheet with history and comments; SLA page rebuilt (past SLA, at risk, compliance by priority) |
| #43 | `feat/redesign-feed` | Citizen home feed redesigned: issue cards, ward health ring, filters in a sheet, clearer empty states; shared error, empty and skeleton states themed |
| #42 | `feat/redesign-report` | Mobile report flow as four steps with check answers and a confirmation with a reference number; reachability probed against the API instead of Google |
| #41 | `feat/redesign-issue-detail` | Mobile issue screen redesigned on Civic Clear: status card, photo viewer, "The fix", one primary action after a resolution, themed sheets, skeleton |
| #40 | `feat/v1-disputes-surveys-custom-types` | Disputes, surveys and custom issue types on `/api/v1` in both apps; admin dispute review step, server-paged survey list, issue types page rebuilt (state admin approves) |
| #39 | `feat/v1-issue-feedback` | Mobile comments, upvotes, bookmarks and reports on `/api/v1`: instant upvote and save that roll back on error, reporting a comment, redesigned comment thread and action bar; deleting a comment works on web |
| #38 | `feat/voice-to-gemini` | Voice notes recorded with `expo-audio` and transcribed by the backend (Gemini) in English, Hindi or Gujarati; the archived voice library removed |
| #37 | `feat/v1-chat` | Mobile chat redesigned on `/api/v1/chat` (Gemini answers from the citizen's own data); clear limit and outage messages; theme stays light until dark mode is on |
| #36 | `feat/mobile-maps-geocoding` | Mobile web gets a real MapLibre map (citizen, worker, address picker); geocoding through the backend; Leaflet removed |
| #35 | `feat/maps-maplibre` | Admin maps on MapLibre + OpenFreeMap (Google Maps and its key gone); locations geocode through the backend; chart and map colours fixed (`@theme static`) |
| #34 | `feat/domain-labels-dates` | `@civic/domain` owns issue labels, `Intl` dates and +91 phone numbers; both `dateUtils.js` copies deleted |
| #33 | `feat/mobile-query-flashlist` | Mobile TanStack Query (offline-aware, refetch on return) with ward health as the first query; FlashList for the feed and notifications |
| #32 | `feat/mobile-foundations-ui` | Mobile motion on Reanimated from the tokens (reduce motion honoured); legacy `Animated` removed; photos on `expo-image` |
| #31 | `feat/admin-base-ui-primitives` | Icon buttons get accessible tooltips from Base UI (hover and keyboard focus); Modal and Tabs stay our own tested ARIA implementations |
| #30 | `feat/admin-motion-toasts-palette` | Admin: Motion with reduced motion honoured, sonner toasts, a Ctrl+K command palette, route transitions, delayed skeletons, `next/image` patterns |
| #29 | `feat/admin-dark-mode` | Admin dark mode: light, dark and system themes without a flash; `on-solid` and a validated chart palette in ui-tokens; map markers coloured by real issue types |
| #28 | `fix/admin-header-title` | The admin header names the open page (it said "Dashboard" on every page) |
| #27 | `feat/admin-grouped-nav` | Admin sidebar in seven groups with their pages beneath; each admin tier sees only the pages it may open; route roles aligned with the backend |
| #25 | `feat/ui-tokens` | `@civic/ui-tokens`: one source for colours (light and dark), type, space, radius, elevation and motion; admin `tokens.css` generated and checked in CI; mobile `useTheme()` |
| #26 | `chore/api-types-ai-routes` | `@civic/api-types` regenerated for the backend's `/api/v1/chat` and `/api/v1/ai/transcriptions` |
| #24 | `feat/idempotency-keys` | Every `/api/v1` write carries an `Idempotency-Key` and is retried with it after a timeout; legacy writes are still sent once |
| #23 | `build/expo-sdk-58` | Expo SDK 56 → 58 (React Native 0.88), React 19.3.0 in both apps, Next 16.5; view transitions need no flag |
| #22 | `build/expo-sdk-56` | Expo SDK 54 → 56 (React Native 0.85, React 19.2.3 in both apps); icons on `@react-native-vector-icons`; `expo-av` removed |
| #21 | `docs/design-system` | Design brief: direction Civic Clear chosen; tokens, motion rules, components and every screen's states in `docs/DESIGN-SYSTEM.md` |
| #20 | `refactor/file-names-moved-domains` | Feature files named by role (`<domain>.api.ts`, `locations.queries.ts`, `*.styles.ts`, `*.utils.ts`); renames only |
| #19 | `chore/node24-ci-roadmap` | Node 24 for the toolchain and CI, CI actions on their Node 24 releases with Dependabot; docs renamed to UPPER-KEBAB-CASE; roadmap v2 recorded |
| #18 | `fix/mobile-small` | Worker Rewards no longer renders a stray empty text node; custom-type issues show their label as the title |
| #17 | `refactor/mobile-issue-screens` | Mobile issue, report and home screens split into `src/features/issues`; report on the shared pickers; fixes double loads, lost photos and duplicate reports |
| #16 | `feat/v1-issues` | Issues on `/api/v1` in both apps; photos through `getImageUrl`; reports no longer fail on department-named types or custom types |
| #15 | `chore/api-types-issues` | API types regenerated for `/api/v1/issues` (reads and writes) |
| #14 | `fix/mobile-phone-change` | The phone number changes only through a code sent to the new number |
| #13 | `feat/v1-auth` | Auth and profile on `/api/v1`; mobile profile split into sheets; shared cascade and address pickers; four bug fixes |
| #12 | `fix/async-select-values` | Every admin select (worker ward, sub-admin location) shows its saved value when options load late |
| #11 | `fix/admin-form-cold-tree` | The sub-admin edit form shows its saved location when the tree loads after it opens |
| #10 | `feat/v1-locations` | Locations on `/api/v1` in both apps; one shared cascade; edit forms keep their taluka and ward |
| #9 | `chore/api-types-v1-locations` | API types regenerated for `/api/v1/locations`; the role map now reads v1 routes |
| #8 | `docs/readme` | Root, admin and mobile READMEs rewritten to match the code; CLAUDE.md rule 10 keeps them current |
| #7 | `feat/api-client` | `@civic/api-client` replaces the two hand-copied HTTP clients and both `errors.js` |
| #6 | `feat/domain-package` | `@civic/domain` with role labels and the email check |
| #5 | `fix/browser-check-findings` | Fixes from checking every screen in a browser; phone and code no longer in the URL |
| #4 | `fix/mobile-release-config` | Release builds get their own config and refuse a local API address |
| #3 | `fix/client-safety` | Writes are not re-sent on timeout; error screens; offline start keeps the session |
| #2 | `fix/crash-bugs` | Seven runtime crashes fixed; lint clean enough to gate CI |
| #1 | `build/workspaces-tooling` | npm workspaces, one lockfile, the Makefile, TypeScript config and CI |

## Contributing

- Branch off `development`; one small pull request per change, Conventional Commit subjects
  (`feat:`, `fix:`, `refactor:`, `docs:`, ...). `make check` must pass before a PR is opened.
- Every branch updates the README files for what it changes and adds its line to the table above.
