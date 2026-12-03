# Civic — Frontend

Mobile and web frontend for the Civic Issue Management Platform.

> This repository is under active development.

## Overview

Civic is a citizen-facing platform for reporting, tracking, and resolving local infrastructure issues (potholes, streetlights, garbage, etc.) with real-time status updates, multilingual support (English / Hindi / Gujarati), and AI-powered classification.

## Getting Started

Prerequisites:
- Node.js 20.19.4 or newer (`.nvmrc`); use `npx expo`, never a global `expo-cli`
- Git and `make`

The repo is one npm workspace (`admin`, `mobile`, `packages/*`) with one lockfile at the root.
Install and run everything from the root:

```
make install          # npm ci for every package
make run-admin        # admin console on http://localhost:3000
make run-mobile-web   # mobile app in the browser on http://localhost:8081
make run-mobile       # Expo Go on a phone on the same Wi-Fi
make check            # lint, types, tests and build smoke tests
make help             # every target
```

## Environment

Set any required API base URLs or keys before running (examples):
- For Next.js: `NEXT_PUBLIC_API_URL` (in `.env.local`)
- For mobile: update the config or `.env` used by the app

## Git: push to `development`

Recommended: create a feature branch and open a Pull Request targeting `development`.

```
# create feature branch
git checkout -b feature/your-short-description
git add .
git commit -m "feat: short description"
git push -u origin feature/your-short-description
# Create a PR on GitHub to merge into 'development'
```

If you must push directly to `development` (not recommended without review):

```
git checkout development
git pull origin development
git merge --no-ff feature/your-short-description
git push origin development
```

Note: some repositories use `develop` instead of `development` — adjust commands accordingly.

## Related

- Backend API: `../civic-backend`
