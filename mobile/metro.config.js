// Metro configuration.
//
// The repo is an npm workspace: almost every dependency is hoisted to the
// root `node_modules`, and each `@civic/*` package is a symlink into
// ../packages. Expo's default config detects the workspace itself: it watches
// every workspace package and resolves from this app's `node_modules` and the
// root one. An earlier override replaced that list with the workspace root
// only, which expo-doctor flags because it drops Expo's defaults.
//
// Note what is deliberately NOT set: `resolver.disableHierarchicalLookup`.
// npm still nests a package inside another one's `node_modules` when two
// versions are needed. Turning it on stops Metro walking up for those nested
// dependencies, and the bundle fails on things like `semver/functions/satisfies`
// inside react-native-reanimated.
//
// getSentryExpoConfig is Expo's default config plus debug IDs, which tie each bundle to the
// source map Sentry uses to show the original code in a stack trace.
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

module.exports = getSentryExpoConfig(__dirname);
