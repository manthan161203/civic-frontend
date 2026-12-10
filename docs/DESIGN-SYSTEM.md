# Design system: Civic Seva 2.0

The brief every screen in `admin/`, `mobile/` and the public homepage (`mobile/website/`) follows.
First written 2026-12-04 as "Civic Clear"; replaced by Civic Seva 2.0 on 2026-12-10. Tokens live in
`packages/ui-tokens`; this file says what they mean and how to use them. When a screen and this
file disagree, fix one of them in the same PR.

## 1. Direction

Civic Seva 2.0 makes the homepage, the mobile app (citizen and worker) and the admin console one
brand. The owner approved clickable mockups of every surface on 2026-12-10, with three decisions:

- **Light is the default.** The admin console keeps a Light/Dark switch; mobile is light only for
  now, with the token layer ready for dark.
- **One brand for every role.** Workers see the same design as citizens, with a green "Worker"
  badge instead of a separate green theme.
- **Full, product-led screens.** Show the real product (mini UIs, live activity, progress rings)
  rather than empty space, but never a made-up number: blocks without real data are hidden.

The feel: bright, modern and warm. Mostly white surfaces on a soft cool canvas; the blue-to-sky
brand gradient used sparingly (hero, the primary action, key highlights); saffron as the "civic
action" accent (the Report button, rewards, things that need attention).

Signature elements shared by all three surfaces:
- the logo tile (white pin on the brand gradient, rounded square);
- gradient headline words on the homepage;
- the issue card: photo, status chip, and a 4-step track (Reported, Assigned, In progress, Resolved);
- the floating tab bar on mobile with a central saffron Report button (Tasks for workers).

## 2. Principles

1. **Plain words, one thing per step.** A citizen reporting a pothole answers one question per
   screen, checks the answers, and gets a reference number (GOV.UK question pages, check answers,
   confirmation page).
2. **Status is always visible.** Every issue shows its status pill, who has it, and the SLA clock
   where one applies.
3. **Calm by default.** Colour marks meaning (status, priority, the one primary action), never
   decoration. One primary button per screen.
4. **Fast first.** Content appears as soon as it arrives. Motion explains a change; it never makes
   anyone wait.
5. **Works for everyone.** WCAG 2.2 AA, large tap targets, readable in Hindi and Gujarati, usable
   with one hand, in sunlight and at night.

## 3. Tokens

All values come from `packages/ui-tokens`. Admin reads them as CSS variables through the Tailwind v4
`@theme` (`admin/app/tokens.css`, generated). Mobile reads them through `useTheme()` in
`mobile/src/theme/`. No component writes a hex value.

### Colour roles

| Role | Light | Dark | Use |
|---|---|---|---|
| `canvas` | `#f6f8fc` | `#0b1220` | app background behind surfaces |
| `surface` | `#ffffff` | `#111a2e` | cards, sheets, table rows |
| `surface-raised` | `#ffffff` | `#16213a` | menus, popovers, dialogs |
| `surface-alt` | `#f6f8fc` | `#0f1729` | table headers, toolbars, zebra rows |
| `surface-tint` | `#eef3ff` | `#16224a` | highlighted panels (ward health) |
| `border` | `#e6eaf2` | `#22304a` | dividers and card edges |
| `border-strong` | `#7c8597` | `#6b7894` | input and control edges (3:1 or more against surface) |
| `divider` | `#eef1f7` | `#18223a` | hairlines inside a card or table |
| `ink` | `#0b1220` | `#e8ecf5` | body text |
| `ink-muted` | `#3b4559` | `#a3acbf` | secondary text (4.5:1 on surface) |
| `ink-subtle` | `#5f6880` | `#8f98ad` | metadata and placeholders (still 4.5:1 on surface) |
| `primary` / `-hover` | `#1d4ed8` / `#1e40af` | `#7aa2ff` / `#9bb8ff` | the one primary action, links, focus ring; hover and pressed |
| `primary-soft` / `-strong` | `#eef3ff` / `#1e3a8a` | `#16224a` / `#bfd1ff` | selected rows and nav items; text on them |
| `on-primary` | `#ffffff` | `#0b1020` | text on primary |
| `on-solid` | `#ffffff` | `#0b1020` | text on a solid status fill (`bg-danger`, `bg-success`, ...); the dark fills are light, so the text turns dark |
| `danger` / `-soft` / `-strong` | `#b91c1c` / `#fde8e8` / `#991b1b` | `#fca5a5` / `#3b1416` / `#fecaca` | open, overdue, destructive |
| `warning` / `-soft` / `-strong` | `#92400e` / `#fef3c7` / `#78350f` | `#fcd34d` / `#3a2a0b` / `#fde68a` | in progress, at risk |
| `success` / `-soft` / `-strong` | `#065f46` / `#dcfce7` / `#064e3b` | `#6ee7b7` / `#0c3326` / `#a7f3d0` | resolved |
| `info` / `-soft` / `-strong` | `#155e75` / `#e0f2fe` / `#164e63` | `#67e8f9` / `#0b2e36` / `#a5f3fc` | assigned, informational |
| `accent` / `-soft` / `-strong` | `#5b21b6` / `#ede9fe` / `#4c1d95` | `#c4b5fd` / `#24163f` / `#ddd6fe` | escalated |
| `saffron` / `-soft` / `-strong` / `on-saffron` | `#f59e0b` / `#fff4dc` / `#92400e` / `#1f1300` | `#fbbf24` / `#3a2a0b` / `#fde68a` / `#1f1300` | the civic-action accent: Report button, rewards, attention; text on a saffron fill is `on-saffron` (dark), never white |
| `neutral` / `-soft` / `-strong` | `#475569` / `#f1f5f9` / `#334155` | `#94a3b8` / `#1a2233` / `#cbd5e1` | closed, rejected, inactive |
| `chrome` / `-hover` / `-border` / `-ink` | `#ffffff` / `#f1f5ff` / `#e6eaf2` / `#3b4559` | `#0d1526` / `#16213a` / `#1e2a44` / `#a3acbf` | the admin sidebar (light in light mode) |

Gradients (`brandGradient`, `saffronGradient` in ui-tokens; `--gradient-brand` and
`--gradient-saffron` in admin CSS), 135 degrees: brand `#1d4ed8` → `#2563eb` → `#0ea5e9` (dark
`#1e3a8a` → `#1d4ed8` → `#0369a1`, deep enough for the light ink on it); saffron `#fbbf24` → `#f59e0b`. The gradient is for the primary
button, the logo tile, hero headers and one highlight per screen. White text on the sky end is
below 3:1, so text on the gradient sits on the blue half or carries a subtle shadow.

Status text always uses the strong shade on its soft background (UX4G: the 800 shades for text).
Colour never carries meaning alone: every status pill has a label, and every chart series has a
direct label.

Chart series take `chart-1` to `chart-6` in that order and never cycle; a seventh series folds
into `neutral` as "Other". Light: `#257de0`, `#f47230`, `#00b894`, `#f2a600`, `#ee7fac`, `#008a17`;
dark: `#338ced`, `#e76624`, `#00a888`, `#d28e05`, `#e24d8b`, `#0aac23`. Both sets pass the dataviz
palette validator on our surfaces (colour-blind and normal-vision separation of every adjacent
pair); in light mode four sit under 3:1 against white, so every chart keeps a legend or direct
labels. Statuses and priorities in charts use their status tone, not a series colour.

Status colours, one mapping for both apps (`@civic/domain` holds the labels, ui-tokens the colours):
open → danger, assigned → info, in progress → warning, resolved → success, closed → neutral,
escalated → accent, rejected → neutral.

### Type

Family: **Inter**, with **Noto Sans Devanagari** and **Noto Sans Gujarati** as fallbacks for the
Hindi and Gujarati text citizens type (Inter has no Indic glyphs), then the system font. Admin
loads Inter through `next/font`; mobile through `@expo-google-fonts/inter` behind the splash
screen; the homepage self-hosts it under `mobile/website/assets/fonts/` (the site allows only
`'self'`). Numbers in tables and KPIs use tabular figures.

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `display` | 40 / 48 (mobile 32 / 40) | 800 | hero headlines, the one big number |
| `title` | 24 / 32 (mobile 22 / 28) | 700 | screen and page titles |
| `heading` | 18 / 26 | 600 | section headings, sheet titles |
| `body` | 16 / 24 | 400 | everything readable |
| `label` | 14 / 20 | 600 | form labels, buttons, table headers |
| `caption` | 12 / 16 | 500 | metadata; never smaller than 12 |

Display text uses a tight letter spacing (about -1.5% of the size).

Text in Devanagari or Gujarati uses line height 1.8 (UX4G), set by the `lang` attribute on the
element that holds user text.

### Space, radius, elevation, size

- Space, on a 4px scale: 0, 2, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64. Screen gutters are 16 on
  mobile and 24 to 32 in admin.
- Radius: `xs` 6 (tags), `sm` 12 (inputs and controls), `md` 16, `lg` 20 (cards), `xl` 24
  (sheets and dialogs), `full` (buttons, chips, pills, avatars). Admin names them by role (`rounded-tag`, `rounded-control`,
  `rounded-card`, `rounded-sheet`) so Tailwind's own `rounded-lg` and friends keep their sizes.
- Elevation: `0` flat with a border; `1` cards, `0 2px 8px rgb(15 23 42 / 6%)`; `2` menus,
  popovers and raised cards, `0 12px 28px rgb(15 23 42 / 10%)`; `3` dialogs and sheets,
  `0 24px 60px rgb(15 23 42 / 16%)`. The primary button adds a soft blue glow.
  In dark mode, elevation is a lighter surface (`surface-raised`), not a shadow.
- Touch targets: 48 dp on mobile; 40 px on admin (the WCAG 2.2 minimum is 24).
- Admin density: table rows 6 px vertical padding (compact) or 10 px (comfortable, the default).

### Motion

From Material 3's motion tokens (androidx `MotionTokens.kt`, `StandardMotionTokens.kt`, commit of
2026-11-24).

| Token | Value | Use |
|---|---|---|
| `duration-short-2` | 100 ms | press, toggles, colour change |
| `duration-short-4` | 200 ms | enter of small things: menus, toasts, pills |
| `duration-medium-2` | 300 ms | dialogs, route content, sheet backdrop |
| `duration-long-2` | 500 ms | large layout changes (rare) |
| `ease-emphasized` | `cubic-bezier(0.2, 0, 0, 1)` | default |
| `ease-emphasized-decelerate` | `cubic-bezier(0.05, 0.7, 0.1, 1)` | things entering |
| `ease-emphasized-accelerate` | `cubic-bezier(0.3, 0, 0.8, 0.15)` | things leaving |
| `spring-spatial-fast` | stiffness 1400, damping ratio 0.9 | small moves: pills, icons |
| `spring-spatial-default` | 700, 0.9 | sheets, cards, list reordering |
| `spring-spatial-slow` | 300, 0.9 | full-screen moves |
| `spring-effects-fast` | 3800, 1.0 | press scale, opacity |
| `spring-effects-default` | 1600, 1.0 | colour and opacity changes |

Libraries take a damping *coefficient*, not a ratio: `damping = 2 × ratio × √(stiffness × mass)`
with mass 1, so 700 / 0.9 gives damping 47.6. `packages/ui-tokens` exports both forms.

## 4. Motion rules

- Animate only `transform` and `opacity`. Height changes use layout animations, which run as
  transforms: Motion's `layout` in admin, Reanimated layout transitions in mobile.
- Durations and curves come from the tokens above; no literal milliseconds in components.
- **Reduced motion.** Under `prefers-reduced-motion` (admin: `MotionConfig reducedMotion="user"`;
  mobile: Reanimated `useReducedMotion`), movement becomes an opacity change of at most 100 ms, or
  nothing. Springs become instant, and skeleton shimmer becomes a still block. WCAG lists this
  under 2.3.3 (AAA); we treat it as required.
- **Data never waits for animation.** Content renders the moment it arrives; an exit animation
  never delays the next screen's data. Skeletons appear only after 150 ms, so fast loads show no
  flash.
- 60 fps on a mid-range Android phone: no animating shadows, blurs, filters or layout properties;
  Reanimated runs on the UI thread.

| Moment | Admin (Next.js, Motion) | Mobile (Expo, Reanimated) |
|---|---|---|
| Route change | React `<ViewTransition>`: content cross-fades and rises 8 px, 300 ms, emphasized-decelerate; shared elements (issue photo, title) morph between list and detail | native stack push (`react-native-screens`); modals slide up |
| Dialog | scale 0.96 → 1 with fade, 200 ms in, 150 ms out (accelerate) | centred dialog, same values |
| Sheet | side sheet for issue detail, spatial-default spring | bottom sheet (`ui/Sheet`: React Native `Modal` with a Reanimated slide-up), spatial-default spring; backdrop fades 300 ms |
| Toast | bottom right, rises 8 px, 200 ms; 4 s; swipe away | top, slides 12 px, 200 ms; 4 s; swipe away |
| List enter | fade and rise 8 px, stagger 30 ms, first 6 items only | same, through Reanimated `FadeInDown` |
| List remove | fade, then layout collapse | `FadeOut` + `LinearTransition` |
| Press | none (hover and pressed colours) | scale 0.97, effects-fast spring |
| Optimistic toggle (upvote, bookmark) | icon scale 1 → 1.15 → 1, spatial-fast; count cross-fades | same, plus selection haptic |
| Status change | pill cross-fades, 200 ms | same |
| Skeleton | shimmer moves across, 1.2 s linear, after 150 ms | same |
| Photo to detail | cross-fade only | shared-element transition only if Reanimated documents it as stable; otherwise fade and scale from 0.96 |

**Haptics (mobile, `src/lib/haptics`):** selection for toggles and pickers; success when a report
is filed or a task resolved; warning when a form shows its error summary; error when a submit
fails. Never on scroll, never on passive updates.

## 5. Components

One inventory, two implementations. Admin builds on Base UI headless primitives (`@base-ui/react`)
under `admin/src/components/ui/`. Mobile builds on React Native with Reanimated under
`mobile/src/components/ui/`.

| Component | Notes |
|---|---|
| Button | primary, secondary, ghost, danger; loading state keeps its width; one primary per screen |
| IconButton | always has an accessible label |
| TextField, TextArea, Select, Checkbox, Radio, Switch | label above, hint under the label, error under the field; `(optional)` instead of asterisks |
| ErrorSummary | at the top of a form after a failed submit; takes focus; each line links to its field |
| Card | surface, border, elevation 1; pressable variant |
| ListRow | leading visual, title, meta, trailing value or chevron; 48 dp minimum |
| StatusPill, PriorityTag, Badge | label always present; colours from the status mapping |
| Tabs, SegmentedControl | keyboard arrows in admin; swipe never required |
| Sheet | bottom sheet in mobile, side sheet in admin |
| Dialog | confirmation and short forms only; focus trapped and returned |
| Toast | `sonner` in admin behind `addToast`; mobile `notify` / `notifyError`; `role="status"` |
| Skeleton | shapes match the content they stand for |
| EmptyState | one sentence on why it is empty, one action |
| ErrorState | what failed in plain words, a retry button, the request id in small text |
| Banner | offline, maintenance and info messages; `role="region"` with a label |
| Stepper | the report flow; "Step 2 of 4" as text, `aria-current` on the step |
| Avatar | initials fallback |
| StatCard | KPI value (tabular figures), label, trend and a small sparkline; hidden when there is no data |
| IssueCard | photo, status chip, ward and age, the 4-step track Reported → Assigned → In progress → Resolved |
| Icon | Lucide (`lucide-react`, `lucide-react-native`), 2 px stroke, one set everywhere |
| TabBar | mobile only: floating white bar, central saffron Report button (Tasks for workers) |
| Map | MapLibre with OpenFreeMap tiles on the web; `react-native-maps` on devices |
| Chart | recharts in admin with direct labels; a table view for each chart |
| CommandPalette | admin only, `cmdk`, on ⌘K / Ctrl K: pages, issue search, recent items |
| DataTable | admin only; sticky header that never hides focus; empty, loading and error rows |

## 6. Accessibility rules (WCAG 2.2 AA)

- Contrast: 4.5:1 for text, 3:1 for large text, icons, input borders and focus rings (1.4.3,
  1.4.11). Checked for the tokens above on 2026-12-04: muted text 7.6:1 (light) and 8.3:1 (dark),
  primary 6.7:1 and 7.6:1, every status text on its soft background at least 5.5:1, control edges
  3.7:1 and 3.3:1. A new colour is checked the same way before it lands.
- Targets: at least 24×24 CSS px everywhere (2.5.8); our sizes are 40 (admin) and 48 dp (mobile).
- Focus: always visible, and never hidden under a sticky header, footer or sheet (2.4.7, 2.4.11);
  admin uses `scroll-padding` under the sticky header.
- No action needs dragging (2.5.7): sheets also close with a button, and sliders have a field.
- Sign-in never needs a puzzle or memory test (3.3.8); OTP fields accept paste and autofill
  (`autocomplete="one-time-code"`).
- Every control has a name, role and value (4.1.2); every icon button an `aria-label` or
  `accessibilityLabel`; images of issues get the issue title as alt text.
- Status messages are announced (4.1.3): toasts use `role="status"`, errors `role="alert"`.
- Language of parts (3.1.2): user text carries its `lang` (`hi`, `gu`) so screen readers switch
  voice.
- Dark mode in both apps, following the system setting, with a manual switch in profile and in the
  admin header.

## 7. Every screen: loading, empty, error, and what changes

**Loading:** skeleton (S), or a progress bar for uploads (P). **Offline** (mobile): the offline
banner, cached data shown, and queued actions marked "will send when online". **Error** everywhere:
ErrorState with retry, unless noted.

### Mobile, citizen

| Screen | Loading | Empty | Changes | PR |
|---|---|---|---|---|
| `(citizen)/index` home feed | S: 4 issue cards and the ward-health ring | "No reports near you yet" + Report button | FlashList; ward-health ring; filter chips in a sheet; pull to refresh | feed redesign |
| `(citizen)/report` | P for photo upload | n/a | 4 steps (photo, place, details, check answers) and a confirmation with a reference number; AI suggestions shown as editable chips | report redesign, report assist |
| `issue/[id]` | S: header, timeline, comments | comments: "No comments yet. Ask a question or add detail." | status timeline on top; comments, votes and bookmarks optimistic; actions in a sheet | issue detail redesign, feedback |
| `(citizen)/map` | map tiles with skeleton pins | "No open issues in this area" | MapLibre on web, pickable; cluster pins | maps |
| `(citizen)/chat` | typing indicator | suggested questions | inverted FlashList; issue cards inside answers | chat |
| `(citizen)/announcements` | S: 3 rows | "No announcements for your ward" | FlashList; unread dot | notifications PR |
| `(citizen)/notifications` | S: 5 rows | "You're all caught up" | grouped by day; swipe to mark read with a button alternative | notifications PR |
| `(citizen)/subscriptions` | S | "Follow a ward to hear about it" | ListRow + Switch | notifications PR |
| `(citizen)/leaderboard`, `performance` | S | "No points yet: report an issue to start" | one shared Performance screen with worker | rewards PR |
| `(citizen)/profile` | S | n/a | sheets on the new primitives; theme switch | profile redesign |
| `(citizen)/setup` | S for the location tree | n/a | 3 steps with a stepper | profile redesign |

### Mobile, worker

| Screen | Loading | Empty | Changes | PR |
|---|---|---|---|---|
| `(worker)/index` | S: summary + 3 tasks | "No tasks today" | today's numbers from the same source as every other screen | workers PR |
| `(worker)/tasks` | S | "Nothing assigned" | FlashList sections; SLA clock on each row | workers PR |
| `task/[id]` | S | notes: "No notes yet" | TypeScript; before and after photos side by side; resolve flow with the AI check result | workers PR |
| `(worker)/history` | S | "No finished tasks yet" | FlashList with paging | workers PR |
| `(worker)/shifts` | S | "No shifts this week" | calendar strip | workers PR |
| `(worker)/map` | tiles | "No tasks on the map" | MapLibre on web | maps |
| `(worker)/notifications` | S | "You're all caught up" | shared with citizen | notifications PR |
| `(worker)/leaderboard`, `performance`, `rewards` | S | "No points yet" | one points source; shared Performance; BadgeIcon shared | rewards PR |
| `(worker)/profile` | S | n/a | same sheets as citizen | profile redesign |

### Mobile, sign-in and shared

| Screen | Changes | PR |
|---|---|---|
| `(auth)/login`, `register` | one field per step; error summary | auth redesign |
| `(auth)/otp` | six boxes, paste and autofill, resend timer | auth redesign |
| `(auth)/forgot-password`, `reset-password`, `change-password` | one thing per page; password rules shown before typing | auth redesign |
| `(auth)/aadhar` | plain explanation of what is stored; masked number | auth redesign |
| `admin-blocked` | one sentence and a link to the console | auth redesign |

### Admin

**Navigation.** The sidebar groups the pages; each admin tier sees only the pages it may open
(`canVisit`), and a group with none is left out. Groups are disclosure buttons, remembered per
browser, and the open page's group is always expanded. The header shows the group before the
page title.

| Group | Pages |
|---|---|
| Overview | Dashboard, Live map, Admin guide |
| Issues | All issues, SLA monitor, Blocked tasks, Squads |
| Moderation | Flags, Disputes, Worker complaints, Issue types |
| People | Workers, Citizens, Admins |
| Communication | Announcements, Bulk notifications, Messages |
| Insights | Analytics, AI insights, Surveys, Leaderboard |
| Settings | Locations, Geofences, Overrides |

| Page | Loading | Empty | Changes | PR |
|---|---|---|---|---|
| `login`, `change-password` | n/a | n/a | centred card; error summary | auth redesign |
| `dashboard` (overview) | S: figure row and two charts | "No issues in your area yet" | figures with change; AI ward digest; SLA-risk list | admin 1 |
| `issues` | S: table rows | "No issues match these filters" + clear filters | DataTable; side sheet detail; bulk actions bar; assignment suggestions | feed and admin issues redesign, admin 2 |
| `sla` | S | "Nothing at risk" | risk list sorted by time left | feed and admin issues redesign |
| `map` | tiles | "No issues in view" | MapLibre; heat layer toggle | maps, admin 4 |
| `analytics`, `ai-insights` | S charts | "Not enough data for this period" | recharts with direct labels; table view | admin 1 |
| `workers`, `citizens`, `admins`, `admin-overrides`, `blocked-tasks`, `leaderboard` | S table | per page | DataTable; forms in sheets | admin 2 |
| `admin-messages`, `announcements`, `geofence`, `bulk-notifications` | S | per page | one create-and-edit form; map picker | admin 3 |
| `squads`, `flags`, `disputes`, `complaints`, `custom-types`, `surveys` | S | "Nothing to review" | moderation queue layout; AI flags badged | admin 4 |
| `locations` | S tree | "No wards in this taluka" | tree with inline edit | profile and locations redesign |
| `profile`, `info` | S | n/a | theme switch; session list | profile and locations redesign |

## 8. How it is built

- Libraries (npm, 2026-12-04):
  - Admin: `motion` (import from `motion/react`), `@base-ui/react`, `sonner`, `cmdk`, `maplibre-gl` + `react-map-gl`.
  - Admin icons: `lucide-react` (added 2026-12-10, replaces the hand-made `SvgIcon` and `NavIcon`).
  - Mobile: `@shopify/flash-list` v2, `expo-image`, `expo-linear-gradient`, `react-native-reanimated` 4,
    `lucide-react-native` (replaces Ionicons) and `@expo-google-fonts/inter` (both added 2026-12-10).
- Route transitions use React's `<ViewTransition>` (stable in React 19.3; Next 16.3 removed the
  `experimental.viewTransition` flag and supports it in the App Router without configuration).
  Its CSS honours `prefers-reduced-motion`, and browser Back/Forward does not animate (React skips
  `popstate` navigations). Motion handles motion inside a page.
- Order: tokens package → admin foundations → mobile foundations → each screen in the PR that
  migrates its domain (`docs/PRODUCTION-READINESS.md`, P4).
- Done means:
  - checked in the browser at 390×844 and at desktop width, light and dark, with reduced motion on;
  - no console errors;
  - Lighthouse 90+ for every admin page touched.

## 9. Sources (read 2026-12-04)

- UX4G foundations, typography and colour: ux4g.gov.in
- GOV.UK Design System patterns (question pages, check answers, confirmation pages, error summary):
  design-system.service.gov.uk
- USWDS step indicator and alert: designsystem.digital.gov
- WCAG 2.2 (W3C Recommendation, 12 December 2024): w3.org/TR/WCAG22
- Material 3 motion tokens: androidx `compose/material3/.../tokens/MotionTokens.kt`,
  `StandardMotionTokens.kt`, `ExpressiveMotionTokens.kt`
- Reduced motion: web.dev/articles/prefers-reduced-motion
- Linear UI redesign (28 March 2024): linear.app/now/how-we-redesigned-the-linear-ui
- Next.js view transitions guide (16.5): `next/dist/docs/app/guides/view-transitions.md`; flag removal in
  `next/dist/docs/app/guides/upgrading/version-16.md`
