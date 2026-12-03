// Metro configuration.
//
// The repo is an npm workspace: almost every dependency is hoisted to the
// root `node_modules`, and `@civic/api-types` is a symlink to
// ../packages/api-types. Both live outside this project's root, so Metro has
// to watch the workspace root and resolve from its `node_modules` as well.
//
// Note what is deliberately NOT set: `resolver.disableHierarchicalLookup`.
// npm still nests a package inside another one's `node_modules` when two
// versions are needed. Turning it on stops Metro walking up for those nested
// dependencies, and the bundle fails on things like `semver/functions/satisfies`
// inside react-native-reanimated.
//
// Everything else is Expo's defaults.
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '..');

const config = getDefaultConfig(projectRoot);

// Watch the workspace so edits to the shared package trigger a rebuild.
config.watchFolders = [workspaceRoot];

// Resolve from this app first, then the workspace root.
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

module.exports = config;
