# Civic Admin Console

The web console where state, district, taluka and ward admins manage issues, workers, citizens,
sub-admins, announcements, geofences and the location hierarchy. Next.js 16 (App Router),
React 19.3, TanStack Query, zustand and Tailwind v4.

## Run it

From the repository root (see the [root README](../README.md) for installing):

```bash
cp admin/.env.example admin/.env.local
make run-admin            # http://localhost:3000
```

| Setting (`admin/.env.local`) | Notes |
|---|---|
| `NEXT_PUBLIC_API_URL` | The backend, e.g. `http://localhost:8000`. Required for a production build |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Optional. A browser key restricted to the Maps JavaScript API and the console's sites (HTTP referrers). With the Map ID below, every map is Google Maps |
| `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` | Optional. A JavaScript vector Map ID; custom markers and the dark map style need it. Without both Google values the maps fall back to MapLibre |
| `NEXT_PUBLIC_MAP_STYLE_URL` | Optional. The MapLibre style used when Google Maps is not configured; defaults to OpenFreeMap (no key, attribution shown) |

Sign in with an admin account from the backend (its `RUN-LOCALLY.md` shows how to create one).
Each admin only sees data inside their own district, taluka or ward; the backend enforces it, and
the console hides what would be refused.

## Where things are

```
app/                    one folder per page (app/dashboard/<page>/page.js); a new page also
                        goes into a group in src/components/layout/navigation.constants.ts,
                        with a one-line description there for the Help page (/dashboard/info)
src/api/http.js         the shared @civic/api-client with this app's URL and token storage
src/api/index.js        re-exports: errors, permissions, session helpers (calls live in src/features)
src/api/permissions.js  role checks, driven by the generated role map in @civic/api-types
src/api/queryKeys.js    TanStack Query keys
src/features/<domain>/  domains moved to /api/v1, in TypeScript (locations, auth, profile,
                        notifications: the admin's own alerts from /api/v1/me/notifications)
src/components/         shared UI (ui/ holds the primitives: Button, Card, StatCard, Badge,
                        Tabs, SegmentedControl, Modal and Sheet, DataTable, form fields, Avatar,
                        PlacePicker for a district, taluka or ward, SearchPicker for a record
                        picked by typing, and Icon, the lucide-react wrapper every icon goes through)
src/components/map/     CivicMap (Google Maps or MapLibre) with MapMarker, MapPopup, MapCircle,
                        and PanToPosition to keep a map on a point the page holds
src/components/layout/  the light sidebar (grouped, folds to icons), the glass header (search,
                        Light/Dark switch, the alerts bell, messages, account menu) and the command palette;
                        navigation.constants.ts holds the page groups all of them show
src/lib/                logger, theme (light by default, dark on request), chart colours, the
                        motion provider, toasts
src/store/              zustand stores (auth, ui)
__tests__/              Jest tests, including the shared packages' tests
```

## Checks

`make lint`, `make typecheck`, `make test` and `make build-admin` from the root; `make check`
runs them all.
