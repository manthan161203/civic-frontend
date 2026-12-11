# Device verification checklist

Things that **cannot** be verified on this machine, and why.

There is no iOS simulator here — this is Linux, and `simctl` requires macOS and
Xcode. The Android SDK is not installed either. But two of the three areas below
would not be trustworthy on an emulator regardless:

- **Haptics do not exist on any simulator or emulator.** There is no vibration
  motor to drive. Feeling them is the only test.
- **Safe-area insets are device-geometry.** A generic AVD has no notch, no
  Dynamic Island and no home indicator, so the bugs this release fixes would not
  reproduce there.

Keyboard behaviour is the one that an emulator handles adequately — but since
you are holding the phone anyway, it is included.

## Running it

```bash
cd mobile
npx expo start
```

Scan the QR with Expo Go. Point it at a reachable backend — `localhost` from a
phone means the phone, so use your machine's LAN address:

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.x:8000 npx expo start
```

Run the whole list on **one iPhone and one Android device**. Where they differ,
that is the finding.

---

## 1. Safe areas

`react-native-safe-area-context` was installed and imported by nothing. Two
screens used the deprecated core `SafeAreaView`, which is a no-op on Android —
and Expo SDK 54 turns on Android edge-to-edge by default, so this was broken on
both platforms in different ways.

| # | Check | Looking for |
|---|---|---|
| 1.1 | Open the app on a notched iPhone | No content behind the notch or Dynamic Island |
| 1.2 | Home feed — scroll to the bottom | The last card clears the tab bar; the two FABs sit above the home indicator, not under it |
| 1.3 | Trigger a toast (rate a resolved issue) | It appears **above** the tab bar, not behind it |
| 1.4 | Turn on airplane mode | The offline banner sits **below** the status bar, not under it |
| 1.5 | Same on Android with gesture navigation | FABs clear the gesture pill |
| 1.6 | Android with 3-button navigation | Nothing hidden behind the nav bar |
| 1.7 | Rotate to landscape | Nothing clipped by the notch on the leading edge |

## 2. Haptics

The app previously had one `Vibration.vibrate([0,200,100,200])` — a 500 ms buzz
on the SOS button — and nothing else. Tapping a tab, upvoting and failing a form
all felt identical.

The risk being tested for is **over-haptics**: too many, or too strong, and
people disable the setting, which also kills the ones that matter.

| # | Action | Expected |
|---|---|---|
| 2.1 | Tap a status filter chip | The lightest possible tick |
| 2.2 | Switch My issues ↔ Following | Same light tick |
| 2.3 | Tap a star to rate | A light tap, then a distinct success on the response |
| 2.4 | Tap Close on a resolved issue | A firmer press, then success |
| 2.5 | Tap the report FAB | A firmer press |
| 2.6 | Confirm SOS | A warning pattern — clearly different from success |
| 2.7 | Force a failure (airplane mode, then Close) | An error pattern, distinct from both |
| 2.8 | **Scroll the feed fast** | **Nothing.** Any haptic here is a bug |
| 2.9 | Pull to refresh | One tick at the start, not a stream |
| 2.10 | Android overall | Report if it feels noisier or blunter than iOS — Android's engine is coarser and `haptics.js` has a flag to soften it |

## 3. Keyboard

| # | Check | Looking for |
|---|---|---|
| 3.1 | Home feed → tap search | The field stays visible above the keyboard |
| 3.2 | Tap outside the field | Taps register on the list (`keyboardShouldPersistTaps`) |
| 3.3 | Report screen → tap the description box, then the address field | Each field scrolls above the keyboard while you type |
| 3.4 | Android with a floating/split keyboard | Layout does not break |
| 3.5 | Android: open an issue, tap **Comment**, type two lines | The comment box and its Send button stay above the keyboard (B27) |
| 3.6 | Android: assistant → tap the question box | The box and Send ride on top of the keyboard; the last answer stays visible above it (B33) |
| 3.7 | Android: setup → Ward (a rural taluka with 100+ wards) → type part of a name | A full-height sheet opens with the search on top; matching wards (any part of the name) are listed **above** the keyboard and a tap picks one (B21) |
| 3.8 | Setup → open each of District, Taluka, Ward with the page scrolled up | The list opens in its sheet, never under the "Welcome" header (B85) |
| 3.9 | Profile → Edit → change a field in the sheet | The sheet lifts above the keyboard and the field stays visible |
| 3.10 | Sign-in screens: phone, password, code | The focused field and the button under it are visible above the keyboard |
| 3.11 | Any sheet open (Change phone number) → trigger an error | The toast shows **above** the sheet, once, with one buzz |

## 3b. Push taps (needs a store or development build; Firebase is not in Expo Go)

| # | Steps | Expected |
|---|---|---|
| 3b.1 | Citizen, app in the background: trigger "Work started on your issue", tap the push | The issue screen opens; the bell's count and the alerts list include it, marked read (B42) |
| 3b.2 | Same with the app swiped away (closed) | The app starts and opens the same issue, once |
| 3b.3 | Worker, app in the background: assign them a task, tap the push | The **task** screen opens, not the citizen issue screen (C3) |
| 3b.4 | A push about no issue (an announcement) | The alerts screen opens |
| 3b.5 | App open on Home when a push arrives | A short toast with its title; the bell's count goes up without pulling to refresh |
| 3b.6 | Citizen opens `civic://task/<issue id>` | The issue screen for that issue, not the worker's task screen (B50) |

## 3c. Worker location (Android)

| # | Steps | Expected |
|---|---|---|
| 3c.1 | Fresh install, sign in as a worker, go on duty | The location permission is asked **once**; the status bar does not flicker; no window opens again by itself (B59) |
| 3c.2 | Answer "Don't allow", then wait a minute and switch apps and back | No new prompt. Today shows a calm note "Civic Seva cannot see your location…" with **Allow location** and a ✕ |
| 3c.3 | Tap **Allow location** | The prompt opens once; after allowing, the note goes away |
| 3c.4 | Turn the phone's Location off, stay on Today for a minute, switch apps and back | The "turn on location" dialog **never** opens by itself; Today says the phone's location is off, with **Turn on location** |
| 3c.5 | Tap **Turn on location** | The system dialog opens once; after "Turn on", the note goes away within 30 s |
| 3c.6 | Go off duty | No location is sent and no note shows |

## 3d. Sign-out and errors

| # | Steps | Expected |
|---|---|---|
| 3d.1 | Open search on Home and type, sign out, sign back in | Home opens with the search closed and empty (B86) |
| 3d.2 | Airplane mode, report an issue (queued), sign out, sign in as someone else, go online | The first account's report is **not** sent under the second account (C2) |
| 3d.3 | Add a district in the console, sign out and in on the phone, open the District picker | The new district is listed (B22) |
| 3d.4 | Profile → Change phone number → Send code (the server refuses it while codes go by email) | One clear message, no "Connection problem — retrying…" banner (B38) |
| 3d.5 | Online, with the backend stopped: pull to refresh a list | "Can't reach Civic Seva" with **Try again** (C13) |
| 3d.6 | Airplane mode: open a list that is not cached | "You're offline", without Try again (F2) |
| 3d.7 | Sign in as an admin → **Open Admin Panel** | admin.civicseva.tech opens in the browser (B87) |

## 4. Loading, empty and error states

| # | Setup | Expected |
|---|---|---|
| 4.1 | Cold-start the home feed | **Skeleton cards** shaped like real rows — not a spinner, and the header stays put |
| 4.2 | Watch the moment data lands | No jump. The skeleton is the same height as the row |
| 4.3 | Stop the backend, pull to refresh | An error panel with **Try again**, not an empty list |
| 4.4 | Airplane mode, pull to refresh | "You're offline" — and **no** Try again button, because it could not work |
| 4.5 | Tap Try again with the backend back | Content loads |
| 4.6 | A citizen with no reports | Empty state with a **Report an issue** button, not a bare "No issues found" |
| 4.7 | Filter to something with no matches | Different wording from 4.6 — it should suggest clearing the filter |

## 5. Offline queue

Already built and tested server-side; this confirms it end-to-end on a real
radio rather than a simulated one.

| # | Steps | Expected |
|---|---|---|
| 5.1 | Airplane mode → report an issue | Accepted, with a "will send when you reconnect" message |
| 5.2 | Still offline, force-quit and reopen | The queued report survives |
| 5.3 | Turn airplane mode off | Banner turns to "retrying", then clears; the issue appears in the feed |
| 5.4 | Check the issue's timestamp | It is **when you wrote it**, not when it synced — SLA counts from there |
| 5.5 | Attach a photo offline, then reconnect | The photo lands on the same issue |
| 5.6 | The SOS button while offline | Disabled. An SOS that silently fails is the worst possible outcome |

## 6. Touch targets

Every interactive element should be at least 44pt (iOS HIG) / 48dp (Material).

| # | Check |
|---|---|
| 6.1 | Star rating — each star hittable without hitting its neighbour |
| 6.2 | Search "clear" ✕ — hittable with a thumb |
| 6.3 | Filter chips — no mis-taps between adjacent chips |

## 7. Accessibility

| # | Check | Expected |
|---|---|---|
| 7.1 | VoiceOver / TalkBack on the home feed | Filter chips announce their selected state |
| 7.2 | Swipe to the skeleton while loading | Announced once as "Loading issues", not a dozen separate elements |
| 7.3 | Trigger a toast | Announced without stealing focus |
| 7.4 | Settings → **Reduce Motion** on, reload | Skeletons stop pulsing |
| 7.5 | Largest Dynamic Type / font size | Nothing clipped in the filter row or the tab bar |

---

## What to send back

For anything that fails: **which device, which OS version, and what happened**.
Screenshots help most for the safe-area items; for haptics a sentence is enough
("2.6 felt the same as 2.4" is exactly the kind of finding this list is for).

## Not done yet — do not test as if fixed

These are known outstanding, listed so you are not hunting for bugs I already
know about:

- `(worker)/notifications.jsx` — `refreshing={false}` is hardcoded, so
  pull-to-refresh gives no feedback that it ran.
- Both `profile.jsx` screens and `(worker)/rewards.jsx` — no pull-to-refresh.
- ~30 screens still use `Alert.alert` for errors rather than the toast, and
  several still swallow load failures into an empty list.
- Only the citizen home feed has been through the full treatment; the other
  screens have the foundation available but have not been converted.
