// ESLint flat config for the mobile app: Expo's recommended rules, plus the
// rules that catch a crash before it ships.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/*'],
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
    },
  },
]);
