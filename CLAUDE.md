# CLAUDE.md: civic-frontend

Rules for working in this repo. They apply to every new edit and every new file; code that breaks
a rule is fixed when it is touched. If a rule is unclear or blocks a task, ask instead of working
around it. Keep this file true: when a change makes something here wrong, fix it in the same change.
`admin/CLAUDE.md` adds Next.js 16 rules for the admin app (read `node_modules/next/dist/docs/`
before writing Next code).

## 1. Overview

Clients for the Civic issue platform (backend: `civic-backend`). One npm workspace with one
lockfile (`package-lock.json` at the root) and three packages:

| Package | What | Stack |
|---|---|---|
| `admin/` | Web console for state, district, taluka and ward admins | Next.js 16.5 App Router, React 19.3, zustand, TanStack Query, Tailwind v4, Jest |
| `mobile/` | App for citizens and workers (admins are sent to `/admin-blocked`) | Expo SDK 58, expo-router, React Native 0.88 + react-native-web, zustand, expo-secure-store |
| `packages/api-types/` | `@civic/api-types`: types and access maps generated from the backend OpenAPI document | openapi-typescript, a workspace package |
| `packages/api-client/` | `@civic/api-client`: the one HTTP core both apps build their client from | TypeScript, axios |
| `packages/domain/` | `@civic/domain`: labels (roles, issue types, statuses, priorities), dates, phone numbers, location helpers | TypeScript |
| `packages/ui-tokens/` | `@civic/ui-tokens`: colours (light and dark), type, space, radius, elevation and motion | TypeScript |

Both apps pin React to exactly the version Expo's SDK needs (19.3.0 for SDK 58), and the
workspace must hold a single React. Upgrade React only together with Expo.

Both apps are plain JavaScript today and are moving to TypeScript. The roadmap and its checklist
live in [docs/PRODUCTION-READINESS.md](docs/PRODUCTION-READINESS.md). Section 4 describes the code
as it is now; section 5 describes where new code goes.

## 2. Commands

```bash
make help              # every target, with a one-line description
make install           # npm ci for the whole workspace, from the root package-lock.json
make run-admin         # http://localhost:3000 (needs admin/.env.local: NEXT_PUBLIC_API_URL=http://localhost:8000)
make run-mobile-web    # http://localhost:8081 (needs mobile/.env: EXPO_PUBLIC_API_URL)
make run-mobile        # Expo Go on a phone on the same Wi-Fi
make lint              # ESLint, both apps; red until roadmap P2 fixes the known crash bugs
make typecheck         # tsc --noEmit in admin, mobile and every package in packages/
make i18n-check        # mobile translations: key parity across en/gu/hi, same {params}; lists literals left
make test              # admin Jest (137 tests); the live suite needs RUN_LIVE_API_TESTS=1
make build-admin / build-mobile-web     # production build smoke tests
make api-types         # regenerate packages/api-types from the backend checkout (BACKEND_DIR)
make api-types-check   # fail if the committed types are stale; no backend server needed
make check             # everything CI runs, one step at a time
```

Add a dependency with `npm install <name> --workspace admin` (or `mobile`), never inside an app
folder on its own, and ask first (rule 3).

Never save a new `tsconfig.json` or `package.json` while `next dev` is running: Next "helpfully"
runs `npm install` on its own, which rewrites `admin/package.json` and the lockfile. Stop the dev
server first.

## 3. Rules for Claude

1. **Never commit or push unless the user asks.** Approval for one commit does not cover the next.
2. **Commits and PRs carry no attribution:** no `Co-Authored-By:`, no "Generated with Claude Code".
   Subjects use Conventional Commits (`feat`, `fix`, `refactor`, `docs`, `test`, `build`, `ci`,
   `chore`, `perf`), optionally scoped (`fix(mobile): ...`), the body is bullet points, and commits
   are small. Work happens on feature branches off `development`, merged back by pull request.
   `production` is what is live: it changes only through a release pull request from `development`,
   then a `vX.Y.Z` tag that builds the images (civic-backend deploy/DEPLOY.md). Both branches are
   protected; never push to either directly.
3. **Ask before:** adding or removing a dependency, changing `packages/*`, changing app config
   (`app.config.js`, `eas.json`, `next.config.mjs`, `metro.config.js`), or adding a top-level folder.
4. Change only what the task needs. No unrelated refactors or reformatting.
5. Follow existing patterns before inventing new ones; when a convention changes, update this file.
6. **When something is removed, remove everything only it used** in the same change: screens,
   components, API functions, query keys, constants, env keys (plus `.env.example`), tests and doc
   references. Then grep for the removed names.
7. After changes run lint and the affected tests, and report the results honestly, failures included.
8. **The user's PC must never hang.** Run installs, builds, test suites and dev servers one at a
   time under `nice -n 19 ionice -c3`; give Node builds `NODE_OPTIONS=--max-old-space-size=2048`.
9. Work only the user can do (Google Cloud, Firebase, Expo/EAS, GitHub settings, keys) goes into a
   numbered task file in `~/civic-tasks-for-me/`. Never read secrets from email or type them into
   web forms. For browser checks use the Chrome profile `manthanlp3204@gmail.com`.
10. **Every branch updates the README files** so a reader can understand the repo as it is after
    the merge: the root `README.md` and `admin/README.md` / `mobile/README.md` for whatever the change
    makes wrong (commands, settings, folders, which domains are on `/api/v1`), and one line for the
    branch in the root README's "Status and recent changes" table (PR number, branch name, what
    changed). A PR without its README line is not finished.

## 4. Architecture (current)

- **API client:** `@civic/api-client` (`createApiClient`) holds the axios instance, the Bearer token or the cookie mode,
  `X-Request-ID`, one shared refresh call on 401 (never on the auth paths), an `onSessionEnded` event,
  retries with backoff only for repeatable requests (GET, HEAD, OPTIONS, PUT, or a write with an
  `Idempotency-Key`; every `/api/v1` write gets one generated), and the
  `/api/v1` envelope unwrap. `admin/src/api/http.js` and
  `mobile/src/api/client.js` only configure it (base URL, token storage, mobile offline hooks).
  Errors are always `ApiError` from `@civic/api-client`; show them with `getErrorMessage` /
  `getFieldErrors`.
- **Security headers:** `admin/next.config.mjs` sends a CSP built from the hosts the console
  uses, plus frame, sniffing, referrer and permissions headers. A new third-party host (map
  tiles, a script, an image CDN) must be added to `buildContentSecurityPolicy` or the browser
  blocks it.
- **Token storage:** admin keeps no token: it signs in with the backend's httpOnly cookies
  (`authMode: 'cookie'`, `X-Auth-Mode: cookie`, the `civic_csrf` cookie echoed in `X-CSRF-Token`
  on writes; `NEXT_PUBLIC_AUTH_MODE=bearer` falls back to `localStorage`). The backend's
  `CORS_ORIGINS` must list the console's origin. Mobile uses bearer tokens in
  `mobile/src/api/secureStorage.js` (expo-secure-store on devices, `sessionStorage` on web).
- **Domain API modules:** every admin call is on `/api/v1`, in `admin/src/features/<domain>/`
  (admin domains: `adminIssues`, `adminWorkers`, `adminPeople`, `adminComms`, `adminOversight`,
  `insights`, `map`, `notifications`); `admin/src/api/index.js` only re-exports errors, permissions and session
  helpers. Write paths as string literals there: `derive-endpoint-access.py` finds calls by
  pattern. Mobile calls live in `mobile/src/features/<domain>/` the same way; `mobile/src/api/` keeps only the client, storage, network status and the offline queue. Admin query keys
  live in `admin/src/api/queryKeys.js`. Modules on `/api/v1` return payloads (no `{ data }`):
  - locations: `locationsApi`, admin `useLocationTree` / `useLocationCascade` (the whole tree),
    mobile `locations.queries.ts` (one level at a time: districts, a district's talukas, a
    taluka's wards; a saved ward's parents found by name), `LocationCascadePicker` (each level
    in a full-height sheet) and `AddressPicker` (helpers in `@civic/domain`);
  - auth: `authApi`; profile (`/api/v1/me`): `profileApi`, and in mobile the profile sheets
    (`EditProfileModal`, `HomeLocationModal`, `ChangePhoneModal`, `ComplaintsTab`, `SurveysTab`).
    The phone number changes only through `ChangePhoneModal` (a code to the new
    number), hidden while `GET /api/v1/meta` (mobile `useApiMeta`) says `phone_change_enabled`
    false; the backend refuses a new number in a profile edit;
  - photo uploads (mobile): `appendPhoto` / `buildPhotoForm` in `src/features/issues/photoForm.utils.ts`,
    never a bare `{ uri, name, type }` object, which a browser sends as text;
  - issue feedback (mobile): `issueFeedbackApi` and `issueFeedback.queries.ts` in
    `src/features/issues/feedback/`: comments, upvotes, bookmarks, flags, disputes and surveys. Upvote and bookmark
    patch the cached issue at once and roll back on error; `user_bookmarked` comes with the issue;
  - admin moderation: `disputesApi`, `surveysApi` and `customIssueTypesApi` in
    `admin/src/features/{disputes,surveys,customIssueTypes}/`.
- **Errors on screen:** read them with `getErrorMessage(err, fallback)` from `@civic/api-client`.
  `err.response?.data?.detail` is always undefined: the client throws `ApiError`, not axios errors.
- **Role routing:** admin `AuthGuard` in `admin/src/lib/providers.js` with `canVisit` from
  `admin/src/api/permissions.js`; mobile in `mobile/app/_layout.jsx` (login, change password,
  citizen setup, `ADMIN_ROLES` to `/admin-blocked`, worker tabs). Both read `ADMIN_ROLES` and
  `ENDPOINT_ACCESS` from `@civic/api-types`. A tab screen opened without a tab button (setup,
  leaderboard, subscriptions, history, shifts) uses `HIDDEN_TAB_OPTIONS` from
  `mobile/src/lib/navigation.constants.ts`, never `href: null`: on web a route with `href: null`
  cannot be navigated to, and a redirect to one froze sign-in. ESLint refuses `href: null` in `app/`.
- **Mobile config:** `APP_ENV` (development, staging, production) selects names, bundle id, API URL
  and cleartext in `mobile/app.config.js`; values reach code only through `mobile/src/config/env.js`.
- **Push:** the FCM token comes only from `mobile/src/features/notifications/pushToken` (React
  Native Firebase on native, loaded lazily so Expo Go keeps working; nothing on web), never from
  `getDevicePushTokenAsync`, which returns Apple's raw token on iOS. `expo-notifications` keeps
  permissions and foreground display. Firebase files come from `credentials/` or EAS file variables.
- **Mobile offline:** `mobile/src/api/offlineQueue.js` queues actions in AsyncStorage and replays
  them to `POST /sync`, deduplicated by `client_id`.
- **Styling:** every token comes from `@civic/ui-tokens`. Admin reads them as Tailwind v4 classes
  from `admin/app/tokens.css`, which `make tokens` generates (never edit it; `make check` fails when
  it is stale), plus primitives in `admin/src/components/ui/`. Mobile uses `StyleSheet.create` with
  `useTheme()` from `mobile/src/theme/` (text styles in `theme.type` set an Inter family per weight,
  never `fontWeight`; fonts load in `src/theme/fonts.ts`; in Gujarati and Hindi, which Inter cannot
  draw, `theme.type` and `theme.fonts` switch to the system face and set `fontWeight` themselves, so
  text is styled only through them, never a hard-coded `fontFamily`). Shared mobile primitives live in
  `mobile/src/components/ui/` (Button, IconButton, Card, ListRow, Chip, Pill, Avatar, Sheet,
  ScreenHeader, SegmentedControl, StatCard, IssueCard, IssueTrack, ProgressRing, BrandGradient,
  TabBar, Icon and the form fields); no screen uses hex literals. Icons in both apps are Lucide
  (`lucide-react`, `lucide-react-native`) through each app's `Icon` wrapper.
  Mobile motion is Reanimated only, through `src/lib/motion.ts` (write shared values with
  `.set()`); photos render through `src/components/AppImage.tsx` (expo-image), never RN `Image`.
  Server data goes through TanStack Query (`src/lib/queryClient.ts`, hooks in
  `<domain>.queries.ts`); long lists use `src/components/AppList.tsx` (FlashList v2).
  Maps: admin `src/components/map/CivicMap.tsx`, mobile `src/components/PlatformMap`
  (react-native-maps on native). On the web both are Google Maps (`@vis.gl/react-google-maps`)
  when a browser key and a Map ID are set, and MapLibre with OpenFreeMap tiles otherwise; the
  choice is made once at build time (`IS_GOOGLE_MAPS_ENABLED`), and pages only ever import the
  wrapper. Each library has its own file (admin `GoogleCivicMap.tsx` / `MapLibreCivicMap.tsx`,
  mobile `webMap/GoogleWebMap.tsx` / `webMap/MapLibreWebMap.tsx`) behind one set of props. Map
  popups are drawn with theme tokens on both. MapLibre loads its worker from `/maplibre/`, copied
  there by `scripts/copy-maplibre-worker.mjs`. Geocoding only through `/api/v1/locations/geocode`.
  Admin opens in light and has a dark option (`src/lib/theme.ts`, the switch in the header): text on a
  solid fill is `text-on-primary` or `text-on-solid`, and on the brand gradient `text-on-brand`, never `text-white`; chart colours come from
  `src/lib/chartColors.ts`. The theme boot script is inline in `app/layout.js`, so the P5 CSP must
  allow it by hash.
  Motion comes from `motion/react` as `m.*` components inside `MotionProvider` (LazyMotion, strict,
  reduced motion honoured); toasts go through `addToast` (sonner underneath); page changes animate
  through `<ViewTransition default="page-content">` in the dashboard layout; skeletons wait 150 ms.
  The command palette (Ctrl/Cmd+K) lists the sidebar's pages, so a new page is found there too.
  Popover, Menu, Select and Tooltip come from `@base-ui/react` (Tooltip in `ui/Tooltip.tsx`);
  `ui/Modal.jsx` and `ui/Tabs.jsx` are our own, tested implementations of the ARIA patterns.
  Every redesigned screen follows [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md) (direction Civic
  Clear: tokens, motion rules, components, and the loading, empty and error state of each screen).
- **Mobile languages:** English, Gujarati and Hindi through `mobile/src/i18n/` (in-house, no
  library; [its README](mobile/src/i18n/README.md)): `useT()` in components, `t()` elsewhere, keys
  `<namespace>.<screen>.<what>` in `src/i18n/locales/{en,gu,hi}/<namespace>.json`, plurals by
  `count` with `_one` / `_other`. The language is the user's `language`, applied in `app/_layout.jsx`.
  The language list is `APP_LANGUAGES` and the translated labels take a language, both in
  `@civic/domain`. `make i18n-check` (in CI) fails on a key missing in a language or `{params}` that
  differ. The admin console stays English.
- **Loggers:** admin `admin/src/lib/logger.js`, mobile `mobile/src/utils/logger.js` (named exports
  only: `logger`, `addLogSink`).
- **Admin pages come in two styles.** New-style pages use TanStack Query, `@/` imports and ui
  primitives (issues, workers, admins, citizens, ...). Legacy pages fetch in `useEffect` with
  relative imports (announcements, map, locations, analytics, ...). New work follows the new style.

## 5. Target architecture (new code goes here)

Decided 2026-12-03: TypeScript everywhere, the backend's `/api/v1` with one response envelope, and
phased delivery where the apps keep working after every PR.

```
package.json               npm workspaces: admin, mobile, packages/*  (one lockfile)
packages/api-types/        generated types (unchanged role)
packages/api-client/       TS: axios core, pluggable token storage, envelope unwrap, refresh, ApiError
packages/domain/           TS: status/priority/role labels and colors, phone + email validation, dates
packages/ui-tokens/        TS: colour roles, type, space, radius, elevation, motion; generates admin/app/tokens.css
admin/src/features/<domain>/   <domain>.api.ts, <domain>.queries.ts (query keys + hooks), components/, hooks/
admin/src/shared/              ui primitives, lib
admin/app/**/page.tsx          thin: renders a feature screen
mobile/src/features/<domain>/  <domain>.api.ts, hooks/, components/
mobile/app/**                  thin expo-router files
```

- Each feature folder moves to TypeScript when it is restructured. `tsconfig` is strict, with
  `allowJs` only until the migration ends.
- Every value duplicated between the apps today (role labels, status colors, phone regex, date
  formatting, the HTTP layer) has exactly one home in `packages/`.
- Admin pages all use TanStack Query. Mobile adopts TanStack Query too, which is an ask-first
  dependency.

## 6. Invariants (do not break)

- Never edit generated files in `packages/api-types/src` (`schema.d.ts`, `models.d.ts`,
  `endpoint-access.js`). Regenerate them instead. `field-access.js` is maintained by hand.
- Follow `packages/api-types/README.md`:
  - build no UI on `IssueUpdate.priority` or `department`, because the backend ignores them
  - never offer `is_internal` to citizens (workers keep internal notes in the worker app)
  - never share a comment cache between the two apps
- Client code reads only `NEXT_PUBLIC_*` / `EXPO_PUBLIC_*` values, and never a secret. Never commit
  `.env`, `.env.local` or `credentials/`.
- Mobile tokens go only through `secureStorage`.
- Never retry a request that is not idempotent (POST, PATCH, DELETE) unless it carries an
  idempotency key. A timeout must not send a broadcast twice.
- New colours, sizes and durations come from `@civic/ui-tokens` (admin token classes, mobile
  `useTheme()`), never hex literals or literal milliseconds. A new value goes into the package first.
- Keep `mobile/metro.config.js` hierarchical lookup on (do not set `disableHierarchicalLookup`).
- The mobile production build refuses a local API URL (`mobile/app.config.js`). Never weaken that.

## 7. Conventions

- **Names say what a thing is or does, in full words.** camelCase for variables and functions,
  PascalCase for components and types, UPPER_SNAKE_CASE for constants. Components live in files named
  after them.
- **Function prefixes:** `get`/`fetch` read, `create`/`update`/`delete` write, `is`/`has`/`can`/
  `should` return a boolean, `build`/`parse`/`format`/`validate` transform. Hooks start with `use`.
- **Banned names:** `data` (unless it is a query result), `temp`, `obj`, `val`, `res`, `info`,
  `item` when a better noun exists, single letters except `i`/`j` in short loops.
- **Units in names:** `timeoutMs`, `radiusKm`, `fileSizeBytes`. Booleans read as yes/no questions.
- Imports use the `@/` alias, not `../../src/...`.
- No `console.log`; use the app's logger. No empty `catch {}`: handle the error or explain why not.
- User-facing errors go through `notify` / `notifyError` (mobile) or `addToast` (admin).
- Mobile text a user sees or hears goes through `t()` with a key in all three languages, never a
  literal in a screen (`make i18n-check` lists the ones left).
- Comments explain why, in plain full sentences. No commented-out code.

**File names say what role a file plays.** Feature folders are lowercase and plural (`issues`,
`locations`). Route files keep the names the framework needs (`page.tsx`, `layout.tsx`,
`_layout.tsx`, `[id].tsx`) and only render a screen. Generated files in `packages/api-types/src`
keep their names. Code that has not moved yet is renamed in its domain's P4 PR; the P6 sweep renames
what is left.

| Role | Pattern | Example |
|---|---|---|
| Component | `PascalCase.tsx`, named after its export | `IssueCard.tsx` |
| Screen | `features/<domain>/screens/<Name>Screen.tsx` | `IssueDetailScreen.tsx` |
| Hook | `use<Name>.ts` | `useIssueDetail.ts` |
| API module | `<domain>.api.ts` | `issues.api.ts` |
| Query keys and query hooks | `<domain>.queries.ts` | `locations.queries.ts` |
| Types, constants, validation | `<domain>.types.ts`, `<domain>.constants.ts`, `<domain>.schemas.ts` | `issues.constants.ts` |
| Store, utils, RN styles | `<name>.store.ts`, `<name>.utils.ts`, `<name>.styles.ts` | `auth.store.ts`, `photoForm.utils.ts` |
| Test | `<name>.test.ts(x)` | `issues.api.test.ts` |
| Package source | `packages/<pkg>/src/<topic>.ts` | `domain/src/roles.ts` |

Markdown docs are named in UPPER-KEBAB-CASE (`docs/PRODUCTION-READINESS.md`).

## 8. Testing

- Admin: Jest with jsdom (`admin/jest.config.js`, `admin/jest.setup.js`), tests in
  `admin/__tests__/`. Mobile has no tests yet; it is covered by ESLint (`mobile/eslint.config.js`),
  `tsc` and the web export smoke build.
- Both ESLint configs turn on `no-undef` and `react/jsx-no-undef`; mobile also turns on
  `import/default`, which only works because `mobile/tsconfig.json` sets `esModuleInterop: false`.
  Admin cannot: Next forces `esModuleInterop: true`. Never switch these off to make lint pass.
  TypeScript 6 deprecates `esModuleInterop: false`, so `mobile/tsconfig.json` also sets
  `ignoreDeprecations: "6.0"`. TypeScript 7 removes the option; by then mobile is all TypeScript
  (no `allowJs`), and `tsc` itself reports a default import of a module without one.
- Every bug fix ships with a test or a lint rule that would have caught it.
- Check UI changes in the browser before calling them done: admin at `:3000`, mobile web at `:8081`
  in Chrome device mode, with no console errors.

## 9. Things not to do

- Do not add API calls to `admin/src/api/index.js` or new legacy-style pages; new work goes in feature folders.
- Do not create new `.js` / `.jsx` files once a folder has moved to TypeScript.
- Do not hardcode `localhost:8000` or other URLs; read them from env config.
- Do not install `expo-cli` globally; use `npx expo`.
- Do not trust `docs/OVERVIEW.md`, `docs/QUICK-REFERENCE.md` or the `INTEGRATION-GUIDE.md` files as
  current; they are rewritten in roadmap P6. The README files are kept current (rule 10).

## 10. Rule history

- 2026-12-11: the mobile app is translated into Gujarati and Hindi with an in-house module
  (`mobile/src/i18n/`, no library), from the user; a native speaker reviews the text before launch.
  Gujarati and Hindi use the system face because Inter lacks both scripts.

- 2026-12-07: push tokens from React Native Firebase (`pushToken.native.ts`), from the user; Firebase
  project `civic-517005`; `expo-build-properties` with dynamic iOS frameworks.
- 2026-12-07: web maps on Google Maps when configured, from the user, with MapLibre + OpenFreeMap
  kept as the no-key fallback; `@vis.gl/react-google-maps` added to admin and mobile.
- 2026-12-07: hidden tabs use `HIDDEN_TAB_OPTIONS`, never `href: null` (it froze mobile web sign-in);
  enforced by `no-restricted-syntax` in `mobile/eslint.config.js`.
- 2026-12-04: `packages/ui-tokens` is the one token source; admin `tokens.css` is generated from it
  and checked in CI; mobile `src/theme.js` became `src/theme/` with `useTheme()`.
- 2026-12-04: Expo SDK 58 (React Native 0.88, React 19.3.0 in both apps), Next 16.5. React's
  `<ViewTransition>` is stable and Next 16.3+ needs no flag for it; Next's bundled docs moved to
  `node_modules/next/dist/docs/app/` (no numbered folders).

- 2026-12-10: Civic Seva 2.0 design across homepage, admin and mobile (light by default, Inter,
  Lucide icons in both apps); `mobile/src/theme/legacy.ts` is gone.
- 2026-12-04: Expo SDK 56 (React Native 0.85, React 19.2.3 in both apps); icons from
  `@react-native-vector-icons/ionicons` (replaced by Lucide on 2026-12-10); mobile lint warns (not errors) on four React Compiler
  rules until the screens they flag are rewritten.

- 2026-12-04: roadmap v2 approved by the user (Node 24, redesign, Gemini-only AI, file-naming table
  in section 7, UPPER-KEBAB-CASE doc names). The `is_internal` rule now names citizens, not mobile,
  because workers post internal notes from the worker app.
- 2026-12-04: rule 10 (every branch updates the README files), from the user. The root, admin and
  mobile READMEs were rewritten to match the code.
- 2026-12-03: roadmap P1 tooling: npm workspaces with one lockfile, React 19.1.0 in both apps,
  root `Makefile`, `tsconfig.json` (strict, `allowJs`) in both apps, mobile ESLint, CI.
- 2026-12-03: file created from a full review of the codebase. Git rules (no attribution), naming
  rules, TypeScript + workspaces + shared packages target, and the task-file rule come from the
  user's decisions that day.
