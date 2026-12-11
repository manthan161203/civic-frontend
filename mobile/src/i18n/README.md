# Translations (English, Gujarati, Hindi)

The mobile app speaks English (`en`), Gujarati (`gu`) and Hindi (`hi`) through this small module.
There is no i18n library: `translate.ts` is the whole engine. The admin console stays in English.

**Before launch, a native speaker of each language must read every Gujarati and Hindi text in
the app.** The first texts were written for everyday use in Gujarat, not checked by one.

## Using it

```jsx
import { useT, useLanguage, useLocaleTag } from '@/i18n';

function IssueCount({ count, wardName }) {
  const t = useT();                    // redraws when the language changes
  const language = useLanguage();      // 'en' | 'gu' | 'hi', for the @civic/domain labels
  const localeTag = useLocaleTag();    // 'en-IN' | 'gu-IN' | 'hi-IN', for dates
  return <Text>{t('citizen.home.issueCount', { count, ward: wardName })}</Text>;
}
```

| Need | Use |
|---|---|
| Text in a component | `const t = useT();` then `t('namespace.group.key', params?)` |
| Text outside a component (a toast in a `catch`, `confirm()`) | `import { t } from '@/i18n'`: reads the language at call time. Never keep its result in a module-level constant |
| Issue type, status, priority, role | `getIssueTypeLabel(type, language)` and the others from `@civic/domain`, with `useLanguage()` (or `getLanguage()` outside a component) |
| Dates | `formatDate(value, localeTag)`, `formatDateTime(...)`, `formatRelativeTime(value, undefined, localeTag)` from `@civic/domain`, with `useLocaleTag()` |
| A styled value inside a sentence | `const [before, after] = splitAtPlaceholder(t('key'), 'name')`, then `{before}<Text style={bold}>{value}</Text>{after}` |
| The language list | `APP_LANGUAGES` from `@civic/domain` (each language's `nativeName` in its own script) |
| Switch the language | `setLanguage('gu')`; the app redraws at once and remembers it on the device |

Where the language comes from: the signed-in user's `language` (applied by `app/_layout.jsx`
whenever the profile loads or changes); signed out, the last one chosen on the device; else the
device's language if it is one of the three; else English. Setup and edit profile switch the app
as soon as a language is tapped, and a profile sheet closed without saving goes back.

Gujarati and Hindi draw in the system face, because Inter has no Gujarati or Devanagari letters:
`useTheme()` reads the language, and `theme.type` / `theme.fonts` then set `fontWeight` with no
family (`src/theme/fonts.ts`). Always style text with `theme.type` and `theme.fonts`, never a
hard-coded `fontFamily`, or Gujarati and Hindi lose their weights.

## Adding a key

1. Pick the namespace (the file) by who owns the screen:

   | Namespace | What |
   |---|---|
   | `common` | Buttons and words used everywhere (`common.actions.save`), shared errors, the offline banner, not-found and admin-blocked |
   | `nav` | Tab labels and stack titles |
   | `auth` | Sign-in, register, OTP, forgot, reset and change password, Aadhaar, setup |
   | `citizen` | Home, map, announcements, notifications, rewards, leaderboard, profile, subscriptions |
   | `issue` | The issue screen and its sheets, the report flow (`app/(citizen)/report.tsx` and `src/features/issues/report`), the home issue lists, SOS, the assistant chat |
   | `worker` | Every worker screen and the task screen |
   | `components` | Shared components in `src/components` and `src/features/*/components` that belong to no one screen |

2. Add it to `locales/en/<namespace>.json`, `locales/gu/<namespace>.json` and
   `locales/hi/<namespace>.json`, at the same path. Reuse a `common` key before adding a new one.
3. Run `make i18n-check`.

## Naming

- The full key is `<namespace>.<screen or component>.<what>`, in camelCase: `citizen.home.searchPlaceholder`,
  `worker.task.blockReasonLabel`, `auth.login.sendCode`. The first part is always the file.
- Name what the text is for, not what it says: `emptyTitle`, not `noIssuesYet`. Then the wording
  can change without renaming the key.
- Keys are stable: rename one only together with every use, in the same change.
- Group by screen, then by section when a screen is large (`citizen.issue.comments.placeholder`).
- Letters, digits and `_` only. `_one` and `_other` are reserved for plurals.

## Parameters and plurals

- Parameters are `{name}` in the text and `{ name: value }` in the call:
  `"Signed in as {name}"`, `t('common.adminBlocked.signedInAsName', { name: user.name })`.
  Every language must use the same parameters (the check fails otherwise); each puts them where
  its grammar wants. Never build a sentence by joining translated pieces: word order differs.
- Plurals: pass `count`, and write the key twice with `_one` and `_other`:

  ```json
  "issueCount_one": "{count} issue",
  "issueCount_other": "{count} issues"
  ```

  `t('citizen.home.issueCount', { count })` picks `_one` when `count` is 1 and `_other` otherwise,
  in all three languages (Gujarati and Hindi use the same split for the app's wording). `{count}`
  is filled in like any parameter.
- Numbers stay as digits (`3`, not `૩` or `३`). Keep proper nouns, place names and the brand
  "Civic Seva" as they are. Use the polite form: તમે, आप.
- A missing key falls back to English, then to the key itself; in development each gap is logged
  once (logged under the tag `i18n`).

## The check

```bash
make i18n-check                                         # from the repository root; part of make check and CI
npm run i18n-check --workspace mobile -- --verbose      # every literal with its line
npm run i18n-check --workspace mobile -- --area=worker  # one area: shell, auth, citizen, issue, worker, components
```

`mobile/scripts/check-i18n.mjs` always fails when:

- a key is in English but missing or empty in Gujarati or Hindi, or the other way round;
- a key's `{params}` differ between languages;
- a namespace file is missing, or a value is not text;
- the code calls `t('...')` (or sets a `...Key: '...'` property) with a key English does not have.

It also lists the user-facing text still written in the code: text in JSX, string literals in
`title`, `label`, `placeholder`, `accessibilityLabel` and the other text props (in JSX or in
object literals), and strings passed to `notify.*`, `notifyError`, `addToast`, `confirm()` and
`Alert.alert`. For now that list is a report (exit 0); once every screen is converted the npm
script gets `--fail-on-literals` and any new literal fails CI. It is a safety net: text kept in a
variable first (a validation message) is not seen, so convert those by reading the screen.

Text that must stay as it is (the brand, a unit) goes in `mobile/scripts/i18n-allowlist.json`
under `literals`; a file only developers read (configuration problems in the log) under `files`.
