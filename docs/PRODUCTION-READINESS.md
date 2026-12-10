# Production readiness: civic-frontend

The plan for turning these apps into production-grade code, written 2026-12-03 after a full
review. Work happens in phases, one pull request per item, and both apps stay fully working after
each one. Tick items off here as they merge. The matching backend plan is in
`civic-backend/docs/PRODUCTION-READINESS.md`; the two are paired phase by phase.

Decisions taken with the project owner:
- TypeScript in both apps
- the backend's `/api/v1` with one response envelope
- npm workspaces with shared packages, and a root `Makefile`
- phased delivery

Roadmap v2, approved 2026-12-04 (the full plan, with its research sources, was reviewed with the
owner that day). It adds these workstreams, woven into the order below:
- **A. CI on Node 24:** `.nvmrc`, `engines` and CI on Node 24; every action on its Node 24 release.
- **B. One naming convention for files** (CLAUDE.md section 7) and UPPER-KEBAB-CASE doc names.
- **C. One home for shared values:** `packages/domain` for values both apps use, one constants file
  per feature otherwise, env values only through each app's config module, and design tokens in a
  new `packages/ui-tokens`.
- **D. UI redesign, simple and smooth:** a design brief first, then foundations (tokens, primitives,
  transitions) in both apps, then each screen inside the PR that migrates its domain. Motion uses
  only transform and opacity, takes its durations from tokens, honours reduced motion, and never
  delays data. Target: WCAG 2.2 AA, dark mode in both apps, Lighthouse 90+ on the admin pages
  touched.
- **E/F (backend):** many concurrent users; Gemini as the only AI provider, with new AI features
  that each get a screen here.
- **G. No deprecated code:** fixed in the PR that touches it.

Libraries chosen (versions checked on npm 2026-12-04): Expo SDK 58 (React 19.3, RN 0.88), Next 16.5,
`motion` (import from `motion/react`), `@base-ui/react`, `sonner`, `cmdk`, `maplibre-gl` +
`react-map-gl` with OpenFreeMap tiles (free, no key, attribution required), `@shopify/flash-list`
v2, `@gorhom/bottom-sheet` v5, `expo-image`, `expo-audio`, `@tanstack/react-query` in mobile.
`recharts` stays. Next 16 marks `experimental.viewTransition` as not for production, so page
transitions use Motion.

Decided 2026-12-04 (the owner delegated these choices):
- English UI for now; i18n stays out of scope.
- Maps: MapLibre + OpenFreeMap on the web; native keeps `react-native-maps`, which runs in Expo Go.
  Revised 2026-12-07 by the owner: the web maps use Google Maps when a browser key and a Map ID
  are configured, and MapLibre + OpenFreeMap stays as the fallback when they are not.
- Every citizen who can read an issue reads and posts public comments. Workers keep their internal
  notes in the worker app; `is_internal` is never offered to citizens.
- No realtime (SSE) for now; push notifications and refresh are enough.
- The visual direction is picked from the design-brief mocks.

## P1. Tooling and safety net

- [x] npm workspaces at the root (`admin`, `mobile`, `packages/*`) with one lockfile, pinned to
      the versions the three old lockfiles had. Admin moved from React 19.2.4 to 19.1.0 so the
      workspace holds a single React (React Native 0.81 needs exactly 19.1.0).
- [x] Root `Makefile` with these targets: `install`, `lint`, `typecheck`, `test`, `check`,
      `build-admin`, `build-mobile-web`, `run-admin`, `run-mobile`, `run-mobile-web`, `api-types`,
      `api-types-check`, `clean`. Heavy targets run sequentially under `nice`/`ionice`.
- [x] ESLint for mobile (`eslint-config-expo`). `no-undef` and `react/jsx-no-undef` in both apps,
      `import/default` in mobile only (see CLAUDE.md section 8). Lint now reports every crash bug
      listed under P2, so it stays red until P2 lands.
- [x] `tsconfig.json` in both apps (strict, `allowJs`), replacing `jsconfig.json`, with
      `tsc --noEmit` in `make check`.
- [x] GitHub Actions CI: lint, typecheck, admin Jest, admin build, mobile web export, and the
      api-types drift check against the backend's `development` branch. The drift job needs the
      backend's uv tooling (backend P1) merged first.
- [x] `.nvmrc`, `.editorconfig`.
- [x] Node 20 reached end of life in April 2026. `.nvmrc`, `engines` and CI moved to Node 24 (Next 16
      needs 20.9+, RN 0.81 needs 20.19.4+, Expo SDK 55+ lists 24.3+).

## P2. Critical fixes on today's code

- [ ] Undefined identifiers that crash at runtime:
  - `admin/app/dashboard/page.js:145` (`toApiError`) and `:181` (`ErrorPanel`)
  - `admin/app/dashboard/announcements/page.js:475` (`areaError` in `EditModal`)
  - `admin/app/dashboard/analytics/page.js:221` (`err` where `error` was meant)
  - `mobile/app/(citizen)/subscriptions.jsx:77` and `mobile/app/(worker)/profile.jsx:107`
    (`catch {` followed by a use of `err`)
  - `mobile/src/utils/voiceToText.js:14`: default import of a logger with no default export, which
    breaks voice input
- [ ] Commit the local fix to `mobile/src/components/AIInsightWidgets.jsx` (the `COLORS.` prefix).
- [ ] Found in the browser check on 2026-12-03 (each needs a test or lint rule first):
  - [x] admin Issues search does nothing: the page sends `search`, `GET /admin/issues` has no such
    parameter (backend P2)
  - [x] admin Worker complaints shows every worker as "Unknown": the page reads `worker_name`, the
    API returns only `worker_id`
  - [x] admin Geofences: a `<div>` inside a `<p>` (hydration error) in the zone card
  - [x] mobile citizen Announcements always fails and the home search silently does nothing: both
    endpoints return 500 (backend P2, `apply_pagination(...).all()`)
  - [x] mobile issue detail shows "0 comments, be the first" when the comments request got a 403
  - [x] mobile citizen Map spins forever without location permission; fall back to the saved home
    location and add a timeout
  - [x] mobile setup: address search fails silently when geocoding is unavailable
  - [x] mobile worker Rewards: a stray text node `.` inside a `<View>` (crashes on native); fixed in
    #18 (`fix/mobile-small`)
  - worker numbers disagree between Profile (0 completed), Tasks (2 completed), Performance
    (110 pts, #10) and Rewards (10 pts, #19); settle in the P4 rewards/leaderboard work
  - [x] `/otp?phone=...&devOtp=...` puts the phone number and the dev OTP in the URL and browser
    history; pass them in router state instead
- [ ] The rest of the 17 admin ESLint errors (`react-hooks/set-state-in-effect`,
      `react/no-unescaped-entities`, `react-hooks/refs`). They are all in legacy admin pages, so
      each admin P4 PR fixes the ones in the pages it moves.
- [x] `mobile/eas.json`:
  - set `env.APP_ENV` per profile; today a production build gets the development config
  - add a `staging` profile
  - drop `enterpriseProvisioning: "adhoc"` from production
  - turn on `autoIncrement`
  - move `cli.appVersionSource` out of `expo.extra`
- [x] The production guard in `mobile/app.config.js` must also reject `http://` and emulator hosts.
- [x] Error boundaries: admin `app/error.js` and `app/global-error.js`, mobile expo-router
      `ErrorBoundary`.
- [x] Startup keeps the session when offline (`admin/src/store/authStore.js`,
      `mobile/src/store/authStore.js`). Fix the mobile `setSession` path that leaves
      `isAuthenticated: true` with `user: null`.
- [x] Stop retrying POST, PATCH and DELETE on 5xx and timeouts (`admin/src/api/http.js`). Today a
      single timeout can send a geofence broadcast three times.
- [x] Remove the leftover `console.log` calls (`disputes/page.js:237`, `custom-types/page.js:42,182`).

## P3. Shared foundation

- [x] `packages/api-client` (TypeScript):
  - one HTTP core with pluggable token storage
  - envelope unwrap for `/api/v1/*`, the old shape for legacy paths
  - single-flight refresh
  - retries only for idempotent requests
  - `ApiError`
- [ ] `packages/domain` (TypeScript), holding the values each app duplicates today:
  - role labels: 4 copies
  - status, priority, issue-type and scope labels and colors (issue types done: `ISSUE_TYPES`,
    checked against the backend enum in `openapi.json`)
  - phone normalisation and the email regex
  - date and relative-time formatting
  - one `getImageUrl` (done; the issue screens and `IssueCard` use it too)
- [x] Both apps use `@civic/api-client`. Both `errors.js` are deleted; `admin/src/api/http.js` and
      `mobile/src/api/client.js` only configure the shared client (base URL, token storage, offline
      hooks).
- [ ] Both apps use `@civic/domain` for every label, format and check it holds.

## Findings on 2026-12-04

Found by reading `development` at `a5c5135` and by running `npx expo install --check`, `npx expo-doctor`
(1.21.9) and `npm outdated`. Bug fixes ship with a test or a lint rule that would have caught them.

| Finding | Where | Fixed in |
|---|---|---|
| The issue screen learns whether an issue is bookmarked by fetching 100 bookmarks | `mobile/src/features/issues/detail/useIssueDetail.ts:37,77-85` | issue feedback (fixed) |
| Worker points come from two different sources (`/me/rewards` vs the `/workers/leaderboard` `is_me` row); "completed" differs per screen | `(worker)/profile.jsx`, `tasks.jsx`, `performance.jsx`, `rewards.jsx` | rewards |
| The API client honours `Idempotency-Key` on retries but never sends one | `packages/api-client/src/client.ts:83-93` | idempotency keys |
| Mobile web geocodes by calling Google directly with the public key; admin calls Photon from the browser | `mobile/src/utils/geocode.js`, `admin/app/dashboard/locations/page.js:151` | maps |
| The mobile web map is a stub ("not available on web") except the citizen map on Leaflet | `mobile/src/components/PlatformMap.web.jsx`, `WebMap.jsx` | maps |
| `@react-native-voice/voice` was archived on 2026-01-31; `expo-av` is installed but unused and no longer patched | `mobile/package.json`, `src/utils/voiceToText.js` | voice, Expo upgrade |
| expo-doctor: 7 patch mismatches, a duplicate `expo-constants`, `watchFolders` drops Expo's defaults | `mobile/package.json`, `mobile/metro.config.js` | Expo upgrade |
| No dark mode in either app; 91 hex literals in admin, 1,367 in mobile | `admin/app/globals.css`, `mobile/src/theme.js` (now `mobile/src/theme/legacy.ts`) | foundations, then each screen PR |
| RN `Animated` in 5 files, Reanimated installed but unused; 32 `ActivityIndicator`s for content; no `FlashList`, `expo-image` or `next/image` | mobile and admin | foundations |

## P4. Feature migrations, paired with the backend domain PRs

Each PR moves one domain into `src/features/<domain>/` as TypeScript, on the new client and
`/api/v1`. It also:
- extracts the inline components, modals and hooks, and replaces hex literals with tokens;
- converts legacy `useEffect` pages to TanStack Query;
- uses the file names in CLAUDE.md section 7;
- redesigns the domain's screens on the foundations below (`docs/DESIGN-SYSTEM.md`).

- [x] locations: one shared district → taluka → ward cascade (`useLocationCascade` in admin,
      `useLocationTree` + `@civic/domain` helpers in mobile) on `/api/v1/locations`, used by admin
      `AdminForm`, both announcement modals, mobile `setup` and `CitizenProfileModal`. Mobile
      `profile.jsx` moved to them in the auth-and-profile PR, together with the shared
      `AddressPicker` (profile and setup; `report.jsx` keeps its own until the issues PR).
- [x] auth and profile: both apps on `/api/v1/auth` and `/api/v1/me`; mobile `(citizen)/profile.jsx`
      (1683 lines) split into `src/features/profile` sheets and tabs (368 lines left).
- [x] issues core: both apps on `/api/v1/issues` (`src/features/issues/issues.api.ts`; the admin SLA page).
      Mobile `issue/[id]` (1189), `report` (967) and `(citizen)/index` (794) are TypeScript screens
      over `src/features/issues/{detail,report,home}`, with `useIssueDetail`, `useReportLocation`,
      `useReportSubmission` and `useHomeFeed`; the report screen uses the shared `AddressPicker` and
      location cascade.
- [ ] CI and toolchain on Node 24, doc renames, this roadmap (`chore/node24-ci-roadmap`)
- [ ] File renames for the domains that already moved (`refactor/file-names-moved-domains`)
- [x] Design brief: `docs/DESIGN-SYSTEM.md` (principles, tokens, motion spec, components, the empty,
      loading and error state of every screen, accessibility, a screen-by-screen change list) and
      three visual directions as a throwaway mock; direction A, Civic Clear, was chosen
- [x] Expo SDK 54 → 56 (React 19.2.3 in both apps, React Native 0.85, icons on
      `@react-native-vector-icons/ionicons`, `expo-av` removed, Metro on Expo's workspace defaults;
      expo-doctor 20/22: the Hermes v1 regression waits for SDK 57, the voice library for the voice PR)
- [x] Expo SDK 56 → 58 (React 19.3.0 in both apps, React Native 0.88, Next 16.5; SDK 57 fixed the
      Hermes v1 memory regression; expo-doctor 19/20, the voice library waits for the voice PR)
- [x] `packages/ui-tokens`: one token source (colours light and dark, spacing, radii, type,
      elevation, motion) for the admin Tailwind theme (`admin/app/tokens.css`, generated by
      `make tokens`, checked by `make tokens-check` in CI) and mobile (`useTheme()` in
      `mobile/src/theme/`). A Jest test holds every text pair to WCAG AA in both themes. Screens
      keep their colours until each is redesigned; admin dark values wait for its theme switch
- [x] Admin foundations, in four PRs:
  - [x] grouped, role-aware sidebar (asked for by the owner, 2026-12-04): seven groups, each
        tier sees only pages `canVisit` allows; `ROUTE_ROLES` aligned with the backend (SLA and
        Squads open to ward admins; the admin guide to every admin); the header names the group
  - [x] dark mode: light, dark and system themes with no flash on load; `on-solid` and a
        validated six-colour chart palette in ui-tokens; 43 `text-white` on fills and the
        decorative gradients moved to tokens; chart, toast and border hex replaced (left: the
        Google map styles, replaced by MapLibre, and the logo's brand colours)
  - [x] Motion (`LazyMotion`, reduced motion honoured), sonner toasts behind `addToast`, a cmdk
        command palette (pages the admin may open, issue search), skeletons that wait 150 ms,
        route transitions with React `<ViewTransition>`, `next/image` remote patterns
  - [x] Base UI where it adds something: an accessible Tooltip on every IconButton (shown on
        hover and keyboard focus, replacing the native `title`). Decided 2026-12-04: Modal and
        Tabs keep their own implementations, which already meet the ARIA dialog and tabs
        patterns with 14 tests; on Base UI they lost `aria-modal` and the tested Tab wrap.
        Popover, Menu and Select come from Base UI in the first screen that needs one
- [x] Mobile foundations, in two PRs:
  - [x] motion: `src/lib/motion.ts` (token springs, timings and enter/exit presets, reduce
        motion honoured); RN `Animated` gone from login, LoadingButton (now press-scale),
        Skeleton (pulse after 150 ms, still under reduced motion), Toast and OfflineBanner;
        every photo on `expo-image` (`AppImage`: cached, fades in); the haptics policy in
        `src/lib/haptics.js` already matched the brief; stacks keep the native push. Bottom
        sheets and other primitives arrive with the first redesigned screen that uses them.
        Dark mode flips (`userInterfaceStyle: 'automatic'`) with the screen redesigns: until
        then screens hard-code light colours and a dark system bar would clash
  - [x] TanStack Query and `FlashList`: one query client wired to NetInfo (pauses offline) and
        AppState (refetches on return), retries left to the transport; ward health is the first
        query (`issues.queries.ts`); `AppList` (FlashList v2) carries the home feed and both
        notification lists. Each domain's screens move to queries in their P4 pull request
  - [ ] follow-up: after sign-in, expo-router logs a dev-only `ROUTE_NAMES_CHANGED` warning
        from the citizen tab layout, which the app shows as an error toast in development
- [x] `@civic/domain`: status and priority labels and `humanise` (one implementation; the
      issue screens in both apps use them instead of `.replace('_', ' ')`, which changed only the
      first underscore); `formatDate`, `formatDateTime` and `formatRelativeTime` on `Intl`
      (en-IN, ready for hi-IN and gu-IN) replace the two identical `dateUtils.js` files, and show
      a dash instead of "Invalid Date"; `toE164IndianPhone` / `toLocalPhoneDigits` replace the
      hand-built `+91` in both sign-in screens, forgot password, phone change, and the worker and
      admin forms. Other screens switch when their domain moves
- [x] `Idempotency-Key` on every `/api/v1` write from `@civic/api-client`, reused by its retries
      (the offline queue posts to the legacy `/sync`, which already deduplicates by `client_id`)
- [x] Maps, in two PRs: MapLibre with OpenFreeMap tiles in admin and on mobile web (pickable), geocoding
      through the backend; native keeps `react-native-maps`
  - [x] admin: every map on MapLibre with OpenFreeMap tiles (`src/components/map/CivicMap.tsx`;
        the style is `NEXT_PUBLIC_MAP_STYLE_URL`), Google Maps and its key gone; the locations
        page looks names up through `/api/v1/locations/geocode` on "Find on map" instead of
        Photon as the admin typed; map markers use the real issue types
  - [x] mobile: `PlatformMap.web` is MapLibre with OpenFreeMap behind the react-native-maps API
        the screens use (initialRegion, onPress, animateToRegion, markers with callouts and
        dragging, polylines), so the citizen and worker maps and the address picker work on web;
        the Leaflet web map and `leaflet`/`react-leaflet` are gone; address search and reverse
        lookups go through the backend instead of Google's API with the public key; native
        keeps react-native-maps. The worker copy script now lives at the repository root
- [x] chat on `/api/v1/chat` (Gemini), redesigned; citizens ask about their own issues:
      `src/features/chat` (TypeScript) on the Civic Clear tokens, suggestion chips, an issue
      context bar, a typing indicator that holds still under reduced motion, plain messages for
      the daily limit (429), no connection and an unavailable assistant, and "Send again";
      the old `/chat` callers (`src/api/chat.js`, the unused `workersApi.chat`) are gone.
      `useTheme()` stays light on every platform until `userInterfaceStyle` turns dark mode on
- [x] voice input recorded with `expo-audio` and transcribed by the backend (Gemini); remove
      `@react-native-voice/voice`: `src/features/ai` (transcription API and `useVoiceNote`),
      English, Hindi or Gujarati chosen per note, 60 s cap (sent, not dropped, when reached),
      the text added to what is typed, plain messages for the daily limit, a note too short,
      no connection and an unavailable service; works in Expo Go and on web. The archived
      library and `src/utils/voiceToText.js` are gone; the microphone permission text is in
      app.config.js
- [ ] issue feedback, in two PRs:
  - [x] comments, upvotes, bookmarks and flags on `/api/v1` (`src/features/issues/feedback/`):
        the issue, timeline, comments and survey are TanStack queries; upvote and save change at
        once and roll back on error; whether an issue is saved comes with the issue
        (`user_bookmarked`) instead of fetching 100 bookmarks; a comment can be reported; a repeat
        report says it was already sent; worker task notes read and post internal comments on
        v1; `ActionBar`, `CommentsSection`, `CommentBubble` and `FlagModal` redesigned on the theme
        tokens with 48 dp targets and labels; `confirm()` works on web (it never settled there, so
        deleting a comment did nothing); the moved legacy methods are deleted
  - [x] disputes, surveys and custom types on `/api/v1`: the mobile dispute and survey sheets,
        the profile surveys tab and the report screen's custom types; `src/api/issues.js` is
        gone. Admin: disputes get a "Start review" step and decide through `PATCH`; surveys page,
        filter and search on the server instead of loading every survey; the issue types page
        is rebuilt on Query, approve only for the state admin, without the "rejected" tab the
        server refused and the reject action that always failed
- [ ] Redesign the screens whose domain already moved:
  - [x] issue detail: status card near the top (pill, who has it, steps, timeline newest first),
        swipeable photos with a full-screen viewer (fade and scale; Reanimated's shared-element
        transitions are still behind a flag), "The fix" section, one primary action after a
        resolution and the rest in a sheet, a skeleton, every sheet on the theme tokens
  - [x] report as four steps (photo, place, details, check answers) with "Step 2 of 4", each
        step checked on Next with the message under the field, Change links on the check page,
        and a confirmation with the reference number and what happens next (offline: waits on
        the phone); every part and the duplicate sheet on the theme tokens. Also: reachability is
        probed against the API's `/health/live`, not Google, so a firewall no longer makes the
        app file reports offline
  - [x] citizen home feed: themed issue cards, the ward health ring with a written label, filters
        in a sheet, a filtered empty list that offers to clear; ErrorState, EmptyState and the
        skeletons on the theme tokens
  - [x] admin issue detail as a side sheet (`Modal placement="side"`: same focus trap, Escape
        and scroll lock) with photos, map, facts, the timeline and the latest comments (internal
        notes marked) and an Assign action; the SLA page rebuilt on Query and the console
        primitives (its "on track" count read a field the API does not send), rows open the
        issue in the sheet
  - [x] mobile sign-in: login, OTP (six boxes, paste and autofill, refocus after a wrong
        code, resend countdown), register and Aadhaar in a shared `AuthLayout`, mistakes under
        their fields; `TextField`, `OtpInput` and a themed `LoadingButton`
  - [ ] mobile account: forgot, reset and change password, setup, profile and its sheets
  - [ ] admin login, profile and the locations page
  - [ ] mobile dark mode on, once every mobile screen is on the theme (the worker screens move
        in the workers wave; until then redesigned screens would turn dark beside light ones)
- [ ] AI feature screens, each paired with its backend PR: report assist, resolution review queue,
      moderation badges, translation toggle, "upvote this one instead"
- [ ] workers and tasks: `(worker)/tasks`, `task/[id]`, `shifts`, and one GPS ping instead of two.
  - [x] the worker screens and complaints about workers on `/api/v1` (`src/features/workers`):
        tasks, history, stats, accept, reject, block (now a JSON body), resolve, online and
        available (one `availability` call), location, shifts (a `PUT` per day) and the worker
        leaderboard (its weekly and monthly tabs now count that window's points); a complaint no
        longer sends `worker_id`, the server takes the worker from the issue
  - [x] offline sync on `/api/v1/sync` (`src/features/sync`). **The mobile app now calls no
        legacy backend path**, so the backend's legacy routes can go once this release is out
- [ ] notifications, announcements, rewards: share `performance` between citizen and worker (today
      they differ by 43 lines), and share the layouts' `BadgeIcon`; every worker screen shows the same
      points and completed counts.
  - [x] mobile notifications, announcements, ward subscriptions, rewards, badges and both
        leaderboards on `/api/v1` (`src/features/{notifications,announcements,rewards}`); following
        a ward is now a `PUT`, so following it twice is no longer an error
- [ ] admin: dashboard, analytics, map (690), announcements (759, with Create and Edit merged into one
      form), locations (669), messages, overrides, geofence, bulk notifications, squads, moderation.
      Each admin PR also fixes the ESLint errors in the pages it moves.
  - [x] dashboard, analytics, AI insights, map data, the SOS banner and the sidebar scope on
        `/api/v1/admin` (`src/features/insights`, `src/features/map`); the dashboard and
        analytics pages are on TanStack Query (the dashboard polls with `refetchInterval`). The
        map page's own layout is still to be redesigned.
  - [x] issues, blocked tasks and squads on `/api/v1/admin/issues` (`src/features/adminIssues`):
        one assign call for assign and reassign, bulk unblock and the block reply as JSON bodies,
        the CSV export as a Blob; the blocked-tasks "Order" select is gone (the server ignored
        it), and the issues page derives the `?issue_id=` sheet instead of setting it in an effect
  - [x] workers, worker locations, reports, the worker leaderboard and complaints about workers
        on `/api/v1/admin` (`src/features/adminWorkers`). Fixed: a failed invitation email now
        shows the temporary password (the console read `email_sent`, which the API never sends,
        so it said "sent" and the password was lost); the leaderboard shows points and the
        server's rank
  - [x] citizens, sub-admins and account deletion on `/api/v1/admin` (`src/features/adminPeople`),
        also the admin pickers on the messages and overrides pages; the capabilities for moved
        domains name their `/api/v1` endpoints, and the access map no longer opens paged admin
        lists to citizens and workers (a paging dependency counted as "any signed-in user")
  - [x] flags, announcements, geofences and geofence broadcasts on `/api/v1/admin`
        (`src/features/adminComms`); the broadcast result reads `recipients_notified` (people a
        push was queued for), and the announcements list shows up to 100 instead of 20
  - [x] overrides and admin messages on `/api/v1/admin` (`src/features/adminOversight`); the
        standalone leaderboard page moves to the v1 worker leaderboard. **The admin console now
        calls no legacy backend path**; `adminApi` and `publicApi` are gone and every capability
        names a v1 endpoint. The access-map script skips build output, which had counted
        `.next`'s compiled copies of old calls as the console's own

- [ ] When the last legacy admin page is on TanStack Query, set
      `react-hooks/set-state-in-effect` back to `error` in `admin/eslint.config.mjs`.
- [ ] Mobile lint: set `react-hooks/refs` back to `error` when the mobile foundations PR replaces
      the old `Animated` components, and `set-state-in-effect`, `immutability` and
      `preserve-manual-memoization` when the last mobile screen is on TanStack Query
      (`mobile/eslint.config.js`).

## P5. Hardening

- [x] Admin security headers and a CSP in `next.config.mjs`: the policy names only the hosts the
      console uses (the API, Cloudinary, the MapLibre style host, Google sign-in, and Google Maps
      only when a Maps key is built in), with `frame-ancestors 'none'`, `object-src 'none'`,
      `X-Frame-Options: DENY`, `nosniff`, a referrer policy, a permissions policy and HSTS in
      production. Scripts keep `'unsafe-inline'` (Next.js inline scripts; nonces would make
      every page dynamic).
- [x] Admin tokens move from `localStorage` to httpOnly cookies (backend #76): the console sends
      `X-Auth-Mode: cookie` with credentials, echoes the `civic_csrf` cookie in `X-CSRF-Token`
      on writes and refreshes from the refresh cookie (`authMode: 'cookie'` in
      `@civic/api-client`). `NEXT_PUBLIC_AUTH_MODE=bearer` keeps the old tokens. Mobile is
      unchanged.
- [x] Mobile logger stops calling `console.log` in production and batches its AsyncStorage writes
      (one read and write per flush, at most every 2 s or 25 records, and when the app leaves the
      foreground; `logger.flush()`).
- [ ] Remove unused dependencies. `expo-camera` is removed (nothing imported it; the image
      picker's plugin and `NSCameraUsageDescription` still ask for the camera). `expo-font` and
      `expo-linking` stay: `@expo/vector-icons` and `expo-router` need them (decided 2026-12-08).
      Still open: move `@expo/ngrok` to devDependencies; decide on `@react-native-google-signin`.
- [x] Remove dead files: `mobile/index.js` (already gone), `mobile/src/components/Screen.jsx`, and
      `mobile/src/utils/secureStoreShim.js` (`authStore` imports `src/api/secureStorage` itself).
- [x] Remove the 9 API functions in `admin/src/api/index.js` that nothing calls: the whole legacy
      `adminApi` went with the move to `/api/v1` (#69 to #74).
- [ ] Accessibility labels on interactive elements; `next/image` and `expo-image` for images.
      Done screen by screen in the redesign PRs; this item closes when the last one lands.

## P6. Cutover and cleanup

- [x] Remove legacy-path support from `packages/api-client` (2026-12-09, with backend #82, which
      removed the legacy routes): nothing in either app calls one; the client keeps unwrapping
      only `/api/v1` bodies because the health probes answer without the envelope.
      `@civic/api-types` holds only `/api/v1` and `/health`; `derive-endpoint-access.py` no longer
      needs a backend `app/routes/`.
- [ ] Remove `allowJs` from both apps once no JavaScript is left. Then drop `esModuleInterop:
      false`, `ignoreDeprecations` and the `import/default` rule from mobile (TypeScript 7 removes
      the option; `tsc` then catches missing default exports).
- [ ] Rename every file the P4 PRs did not reach to the CLAUDE.md section 7 names.
- [ ] Rewrite the stale docs: `docs/OVERVIEW.md`, `docs/QUICK-REFERENCE.md`, both
      `INTEGRATION-GUIDE.md` files, and the false "no `.env` was ever committed" claim in
      `docs/SECURITY.md`. (The three README files were rewritten early, on `docs/readme`, and every
      branch keeps them current: CLAUDE.md rule 10.)
- [ ] Replace the "current architecture" section of `CLAUDE.md` with the target architecture.
- [ ] Out of scope until asked: i18n of UI strings (en, hi, gu). Decided again 2026-12-04: English
      UI for now; the AI features accept Hindi and Gujarati input.
