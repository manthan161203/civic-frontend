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
- [ ] Node 20 reached end of life in April 2026. Move `.nvmrc`, `engines` and CI to Node 22 or 24
      once both are installed locally.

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
  - mobile worker Rewards: a stray text node `.` inside a `<View>` (crashes on native). Not in
    `rewards.jsx` itself; reproduce with the component stack to find the source
  - worker numbers disagree between Profile (0 completed), Tasks (2 completed), Performance
    (110 pts, #10) and Rewards (10 pts, #19); settle in the P4 rewards/leaderboard work
  - [x] `/otp?phone=...&devOtp=...` puts the phone number and the dev OTP in the URL and browser
    history; pass them in router state instead
- [ ] The rest of the 17 admin ESLint errors (`react-hooks/set-state-in-effect`,
      `react/no-unescaped-entities`, `react-hooks/refs`).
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

## P4. Feature migrations, paired with the backend domain PRs

Each PR moves one domain into `src/features/<domain>/` as TypeScript, on the new client and
`/api/v1`. It also extracts the inline components, modals and hooks, replaces hex literals with
tokens, and converts legacy `useEffect` pages to TanStack Query.

- [x] locations: one shared district → taluka → ward cascade (`useLocationCascade` in admin,
      `useLocationTree` + `@civic/domain` helpers in mobile) on `/api/v1/locations`, used by admin
      `AdminForm`, both announcement modals, mobile `setup` and `CitizenProfileModal`. Mobile
      `profile.jsx` moved to them in the auth-and-profile PR, together with the shared
      `AddressPicker` (profile and setup; `report.jsx` keeps its own until the issues PR).
- [x] auth and profile: both apps on `/api/v1/auth` and `/api/v1/me`; mobile `(citizen)/profile.jsx`
      (1683 lines) split into `src/features/profile` sheets and tabs (368 lines left).
- [x] issues core: both apps on `/api/v1/issues` (`src/features/issues/api.ts`; the admin SLA page).
      Mobile `issue/[id]` (1189), `report` (967) and `(citizen)/index` (794) are TypeScript screens
      over `src/features/issues/{detail,report,home}`, with `useIssueDetail`, `useReportLocation`,
      `useReportSubmission` and `useHomeFeed`; the report screen uses the shared `AddressPicker` and
      location cascade.
- [ ] issue feedback: votes, flags, disputes, surveys, bookmarks, custom types.
- [ ] workers and tasks: `(worker)/tasks`, `task/[id]`, `shifts`, and one GPS ping instead of two.
- [ ] notifications, announcements, rewards: share `performance` between citizen and worker (today
      they differ by 43 lines), and share the layouts' `BadgeIcon`.
- [ ] admin: dashboard, analytics, map (690), announcements (759, with Create and Edit merged into one
      form), locations (669), messages, overrides, geofence, bulk notifications, squads, moderation.
- [ ] chat.

- [ ] When the last legacy admin page is on TanStack Query, set
      `react-hooks/set-state-in-effect` back to `error` in `admin/eslint.config.mjs`.

## P5. Hardening

- [ ] Admin security headers and a CSP in `next.config.mjs`. Move tokens from `localStorage` to
      httpOnly cookies, designed together with the backend.
- [ ] Mobile logger stops calling `console.log` in production and batches its AsyncStorage writes.
- [ ] Remove unused dependencies: `expo-av`, `expo-camera`, `expo-font`, `expo-linking`. Move
      `@expo/ngrok` to devDependencies. Decide on `@react-native-google-signin` and
      `@react-native-voice/voice`.
- [ ] Remove dead files: `mobile/index.js`, `mobile/src/components/Screen.jsx`,
      `mobile/src/utils/secureStoreShim.js`.
- [ ] Remove the 9 API functions in `admin/src/api/index.js` that nothing calls.
- [ ] Accessibility labels on interactive elements; `next/image` and `expo-image` for images.

## P6. Cutover and cleanup

- [ ] Remove legacy-path support from `packages/api-client`, and `allowJs` from both apps.
- [ ] Rewrite the stale docs: `docs/OVERVIEW.md`, `docs/QUICK-REFERENCE.md`, both
      `INTEGRATION-GUIDE.md` files, and the false "no `.env` was ever committed" claim in
      `docs/SECURITY.md`. (The three README files were rewritten early, on `docs/readme`, and every
      branch keeps them current: CLAUDE.md rule 10.)
- [ ] Replace the "current architecture" section of `CLAUDE.md` with the target architecture.
- [ ] Out of scope until asked: i18n of UI strings (en, hi, gu).
