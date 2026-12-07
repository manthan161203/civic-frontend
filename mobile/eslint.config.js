// ESLint flat config for the mobile app: Expo's recommended rules, plus the
// rules that catch a crash before it ships.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // public/maplibre holds the MapLibre worker, copied from node_modules by the build.
    ignores: ['dist/*', '.expo/*', 'public/maplibre/*'],
  },
  {
    rules: {
      // An undefined identifier is a runtime crash (`red50 is not defined`).
      'no-undef': 'error',
      'react/jsx-no-undef': 'error',
      // A default import of a module with only named exports is `undefined`.
      // This rule only works because tsconfig.json sets `esModuleInterop: false`:
      // with it on, eslint-plugin-import pretends every module has a default export.
      'import/default': 'error',
      // eslint-config-expo 56 adds the React Compiler rules. They fire only in legacy screens
      // that later roadmap PRs rewrite, so they warn until then (docs/PRODUCTION-READINESS.md):
      // `refs` until mobile foundations replace the old Animated components with Reanimated;
      // the other three until the last screen moves to TanStack Query.
      'react-hooks/refs': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
    },
  },
  {
    // A tab hidden with `href: null` cannot be navigated to on web: the tab router lands on the
    // first tab instead, and a redirect to one froze sign-in (src/lib/navigation.constants.ts).
    files: ['app/**/*.{js,jsx,ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "Property[key.name='href'][value.raw='null']",
          message:
            'Hide a tab with HIDDEN_TAB_OPTIONS from @/lib/navigation.constants, not href: null; on web a route with href: null cannot be navigated to.',
        },
      ],
    },
  },
]);
