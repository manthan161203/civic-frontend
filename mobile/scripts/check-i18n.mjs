#!/usr/bin/env node
/**
 * The translation check (src/i18n/README.md). Run from the repository root with `make i18n-check`,
 * or `npm run i18n-check --workspace mobile`.
 *
 * Always fails on:
 *  - a key in English that is missing or empty in Gujarati or Hindi, or the reverse;
 *  - a key whose `{placeholders}` differ between languages;
 *  - a namespace file missing from a language, a value that is not text, a key with odd characters;
 *  - a key the code asks for (`t('citizen.home.title')`, `labelKey: 'nav.citizenTabs.home'`) that
 *    English does not have.
 *
 * Reports, and fails only with --fail-on-literals, user-facing text still written in the code:
 * text inside JSX, string literals in `title=` / `label=` / `placeholder=` / `accessibilityLabel=`
 * and the other text props below (as JSX props or object properties), and strings passed to
 * `notify.*`, `notifyError`, `addToast`, `confirm({ ... })` and `Alert.alert`. It is a safety net,
 * not a parser of meaning: text built elsewhere (a validation message in a variable) still needs
 * converting by hand. Literals that are right as they are (the brand name, units)
 * go in scripts/i18n-allowlist.json.
 *
 * Options:
 *   --fail-on-literals   exit 1 when any literal is left (the end state once every screen is converted)
 *   --area=<name>        only report literals in one area: shell, auth, citizen, issue, worker, components
 *   --verbose            list every literal with its line, not only the counts per file
 */

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';

const MOBILE_DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const LOCALES_DIR = join(MOBILE_DIR, 'src', 'i18n', 'locales');
const ALLOWLIST_PATH = join(MOBILE_DIR, 'scripts', 'i18n-allowlist.json');

const LANGUAGES = ['en', 'gu', 'hi'];
const SOURCE_LANGUAGE = 'en';
// The same list as NAMESPACES in src/i18n/dictionaries.ts.
const NAMESPACES = ['common', 'nav', 'auth', 'citizen', 'issue', 'worker', 'components'];
const SOURCE_FOLDERS = ['app', 'src'];
// The dictionaries themselves, and type declarations, hold no screen text.
const SKIPPED_PATHS = [join('src', 'i18n') + sep];
const SOURCE_EXTENSIONS = /\.(jsx?|tsx?)$/;
const KEY_PART = /^[A-Za-z0-9_]+$/;
const PLACEHOLDER = /\{(\w+)\}/g;
const HAS_LETTER = /\p{L}/u;
const PLURAL_SUFFIXES = ['_one', '_other'];

/** Props whose string value a reader sees or hears. */
const TEXT_PROPS = new Set([
  'title',
  'subtitle',
  'eyebrow',
  'label',
  'placeholder',
  'accessibilityLabel',
  'accessibilityHint',
  'loadingText',
  'message',
  'hint',
  'description',
  'helperText',
  'confirmLabel',
  'cancelLabel',
]);
/**
 * Calls whose arguments become a toast or a dialog, and which arguments are text: an index, or
 * `object` for an options object (`confirm({ title })`) or an array of them (Alert buttons).
 */
const TEXT_ARGUMENTS_BY_CALL = {
  'notify.success': [0],
  'notify.error': [0],
  'notify.warn': [0],
  'notify.info': [0],
  notifyError: [1],
  addToast: [0],
  confirm: ['object'],
  'Alert.alert': [0, 1, 'object'],
};

const args = process.argv.slice(2);
const shouldFailOnLiterals = args.includes('--fail-on-literals');
const isVerbose = args.includes('--verbose');
const onlyArea = args.find((arg) => arg.startsWith('--area='))?.slice('--area='.length);

const problems = [];

// ── Dictionaries ────────────────────────────────────────────────────────────

/** `{ home: { title: 'Home' } }` in namespace `citizen` → Map('citizen.home.title' → 'Home'). */
function flatten(tree, prefix, entries, file) {
  for (const [part, value] of Object.entries(tree)) {
    const key = `${prefix}.${part}`;
    if (!KEY_PART.test(part)) problems.push(`${file}: key "${key}" may use only letters, digits and _`);
    if (typeof value === 'string') entries.set(key, value);
    else if (value && typeof value === 'object' && !Array.isArray(value)) flatten(value, key, entries, file);
    else problems.push(`${file}: "${key}" must be text or a group of keys, not ${JSON.stringify(value)}`);
  }
}

function loadLanguage(language) {
  const entries = new Map();
  const folder = join(LOCALES_DIR, language);
  const files = existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith('.json')) : [];
  for (const name of files) {
    if (!NAMESPACES.includes(name.replace(/\.json$/, ''))) {
      problems.push(`locales/${language}/${name}: not a namespace; add it to NAMESPACES here and in dictionaries.ts`);
    }
  }
  for (const namespace of NAMESPACES) {
    const file = `locales/${language}/${namespace}.json`;
    const path = join(folder, `${namespace}.json`);
    if (!existsSync(path)) {
      problems.push(`${file}: missing`);
      continue;
    }
    try {
      flatten(JSON.parse(readFileSync(path, 'utf8')), namespace, entries, file);
    } catch (parseError) {
      problems.push(`${file}: not valid JSON (${parseError.message})`);
    }
  }
  return entries;
}

const placeholdersOf = (text) => [...text.matchAll(PLACEHOLDER)].map((match) => match[1]).sort().join(', ');

const dictionaries = Object.fromEntries(LANGUAGES.map((language) => [language, loadLanguage(language)]));
const sourceEntries = dictionaries[SOURCE_LANGUAGE];

for (const language of LANGUAGES.filter((candidate) => candidate !== SOURCE_LANGUAGE)) {
  const entries = dictionaries[language];
  for (const [key, sourceText] of sourceEntries) {
    const text = entries.get(key);
    if (sourceText.trim() === '') problems.push(`${key}: empty in ${SOURCE_LANGUAGE}`);
    if (text === undefined) problems.push(`${key}: missing in ${language}`);
    else if (text.trim() === '') problems.push(`${key}: empty in ${language}`);
    else if (placeholdersOf(text) !== placeholdersOf(sourceText)) {
      problems.push(
        `${key}: placeholders differ: ${SOURCE_LANGUAGE} {${placeholdersOf(sourceText)}}, ${language} {${placeholdersOf(text)}}`,
      );
    }
  }
  for (const key of entries.keys()) {
    if (!sourceEntries.has(key)) problems.push(`${key}: in ${language} but missing in ${SOURCE_LANGUAGE}`);
  }
}

// ── Source files ────────────────────────────────────────────────────────────

function listSourceFiles(folder) {
  const files = [];
  for (const name of readdirSync(folder)) {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) files.push(...listSourceFiles(path));
    else if (SOURCE_EXTENSIONS.test(name) && !name.endsWith('.d.ts')) files.push(path);
  }
  return files;
}

/** Which conversion owns a file; the same split as the dictionaries' namespaces. */
function areaOf(file) {
  if (file.startsWith('app/(auth)/') || file === 'app/(citizen)/setup.jsx' || file.startsWith('src/features/auth/')) {
    return 'auth';
  }
  if (file.startsWith('src/components/') || /^src\/features\/[^/]+\/components\//.test(file)) return 'components';
  if (file.startsWith('app/(worker)/') || file.startsWith('app/task/') || file.startsWith('src/features/workers/')) {
    return 'worker';
  }
  if (file.startsWith('app/issue/') || file.startsWith('src/features/issues/') || file.startsWith('src/features/chat/')) {
    return 'issue';
  }
  if (file.startsWith('app/(citizen)/') || file.startsWith('src/features/')) {
    return 'citizen';
  }
  return 'shell';
}

const allowlist = existsSync(ALLOWLIST_PATH) ? JSON.parse(readFileSync(ALLOWLIST_PATH, 'utf8')) : {};
const allowedLiterals = new Set(allowlist.literals ?? []);
// Files whose text only developers read (configuration problems in the log).
const allowedFiles = new Set(allowlist.files ?? []);

function isUserText(text) {
  const trimmed = text.replace(/\s+/g, ' ').trim();
  return trimmed !== '' && HAS_LETTER.test(trimmed) && !allowedLiterals.has(trimmed);
}

/**
 * The literal text an expression can evaluate to: a string, the fixed parts of a template, or
 * either side of a ternary or `||`. Calls and variables are someone else's text.
 */
function collectLiteralTexts(node, found) {
  if (!node) return;
  switch (node.type) {
    case 'StringLiteral':
      if (isUserText(node.value)) found.push({ text: node.value, line: node.loc.start.line });
      break;
    case 'TemplateLiteral': {
      const fixedText = node.quasis.map((quasi) => quasi.value.cooked ?? '').join(' ');
      if (isUserText(fixedText)) found.push({ text: fixedText, line: node.loc.start.line });
      node.expressions.forEach((expression) => collectLiteralTexts(expression, found));
      break;
    }
    case 'ConditionalExpression':
      collectLiteralTexts(node.consequent, found);
      collectLiteralTexts(node.alternate, found);
      break;
    case 'LogicalExpression':
      collectLiteralTexts(node.left, found);
      collectLiteralTexts(node.right, found);
      break;
    case 'JSXExpressionContainer':
      collectLiteralTexts(node.expression, found);
      break;
    default:
      break;
  }
}

function calleeName(callee) {
  if (callee.type === 'Identifier') return { name: callee.name };
  if (callee.type === 'MemberExpression' && !callee.computed && callee.property.type === 'Identifier') {
    return { object: callee.object.type === 'Identifier' ? callee.object.name : undefined, name: callee.property.name };
  }
  return {};
}

/** Every key a file asks for: `t('a.b')`, `translate(language, 'a.b')`, `{ labelKey: 'a.b' }`. */
function collectKeyUse(node, keys) {
  if (node.type === 'CallExpression') {
    const { name, object } = calleeName(node.callee);
    const keyArgument = name === 't' && !object ? node.arguments[0] : name === 'translate' ? node.arguments[1] : null;
    if (keyArgument?.type === 'StringLiteral') keys.push({ key: keyArgument.value, line: keyArgument.loc.start.line });
  }
  if (
    node.type === 'ObjectProperty' &&
    node.key.type === 'Identifier' &&
    /Key$/.test(node.key.name) &&
    node.value.type === 'StringLiteral' &&
    NAMESPACES.includes(node.value.value.split('.')[0])
  ) {
    keys.push({ key: node.value.value, line: node.value.loc.start.line });
  }
}

function collectLiterals(node, literals) {
  if (node.type === 'JSXText') {
    if (isUserText(node.value)) literals.push({ text: node.value.trim(), line: node.loc.start.line });
  } else if (node.type === 'JSXElement') {
    for (const child of node.children) {
      if (child.type === 'JSXExpressionContainer') collectLiteralTexts(child.expression, literals);
    }
  } else if (node.type === 'JSXAttribute' && node.name.type === 'JSXIdentifier' && TEXT_PROPS.has(node.name.name)) {
    collectLiteralTexts(node.value, literals);
  } else if (
    node.type === 'ObjectProperty' &&
    node.key.type === 'Identifier' &&
    TEXT_PROPS.has(node.key.name) &&
    node.value.type !== 'ObjectExpression'
  ) {
    // `{ label: 'Home' }` in a tab list, `{ title: 'Not available' }` in a state table.
    collectLiteralTexts(node.value, literals);
  } else if (node.type === 'CallExpression') {
    const { name, object } = calleeName(node.callee);
    const textArguments = TEXT_ARGUMENTS_BY_CALL[object ? `${object}.${name}` : name];
    if (!textArguments) return;
    node.arguments.forEach((argument, index) => {
      if (textArguments.includes(index)) collectLiteralTexts(argument, literals);
      if (!textArguments.includes('object')) return;
      // Text props in an options object are found as object properties; Alert buttons say `text`.
      const options = argument.type === 'ArrayExpression' ? argument.elements : [argument];
      for (const option of options) {
        if (option?.type !== 'ObjectExpression') continue;
        for (const property of option.properties) {
          if (property.type === 'ObjectProperty' && property.key.type === 'Identifier' && property.key.name === 'text') {
            collectLiteralTexts(property.value, literals);
          }
        }
      }
    });
  }
}

function walk(node, visit) {
  if (!node || typeof node.type !== 'string') return;
  visit(node);
  for (const [field, value] of Object.entries(node)) {
    if (field === 'loc' || field === 'leadingComments' || field === 'trailingComments') continue;
    if (Array.isArray(value)) value.forEach((child) => walk(child, visit));
    else if (value && typeof value.type === 'string') walk(value, visit);
  }
}

const hasKey = (key) => sourceEntries.has(key) || PLURAL_SUFFIXES.every((suffix) => sourceEntries.has(key + suffix));

const literalsByFile = new Map();
const files = SOURCE_FOLDERS.flatMap((folder) => listSourceFiles(join(MOBILE_DIR, folder)));
for (const path of files) {
  const file = relative(MOBILE_DIR, path).split(sep).join('/');
  if (SKIPPED_PATHS.some((skipped) => relative(MOBILE_DIR, path).startsWith(skipped))) continue;
  let ast;
  try {
    ast = parse(readFileSync(path, 'utf8'), {
      sourceType: 'module',
      plugins: ['jsx', ...(/\.tsx?$/.test(path) ? ['typescript'] : [])],
      errorRecovery: true,
    });
  } catch (parseError) {
    problems.push(`${file}: could not be parsed (${parseError.message})`);
    continue;
  }
  const keys = [];
  const literals = [];
  walk(ast.program, (node) => {
    collectKeyUse(node, keys);
    collectLiterals(node, literals);
  });
  for (const { key, line } of keys) {
    if (!hasKey(key)) problems.push(`${file}:${line}: t('${key}') has no English text`);
  }
  if (literals.length > 0 && !allowedFiles.has(file)) literalsByFile.set(file, literals);
}

// ── Report ──────────────────────────────────────────────────────────────────

const AREAS = ['shell', 'auth', 'citizen', 'issue', 'worker', 'components'];
const countsByArea = Object.fromEntries(AREAS.map((area) => [area, 0]));
const reportedFiles = [...literalsByFile.keys()].sort().filter((file) => !onlyArea || areaOf(file) === onlyArea);
for (const [file, literals] of literalsByFile) countsByArea[areaOf(file)] += literals.length;
const literalTotal = Object.values(countsByArea).reduce((sum, count) => sum + count, 0);

if (reportedFiles.length > 0) {
  console.log(`Literal text left in the code (${shouldFailOnLiterals ? 'fail' : 'report'} mode):`);
  for (const file of reportedFiles) {
    const literals = literalsByFile.get(file);
    console.log(`  ${String(literals.length).padStart(4)}  ${file}  [${areaOf(file)}]`);
    if (isVerbose) for (const { line, text } of literals) console.log(`          ${line}: ${JSON.stringify(text)}`);
  }
}
console.log(
  `Literals by area: ${AREAS.map((area) => `${area} ${countsByArea[area]}`).join(', ')}; total ${literalTotal}`,
);
console.log(
  `Keys: ${sourceEntries.size} in ${SOURCE_LANGUAGE}, ${LANGUAGES.filter((l) => l !== SOURCE_LANGUAGE)
    .map((l) => `${dictionaries[l].size} in ${l}`)
    .join(', ')}`,
);

if (problems.length > 0) {
  console.error(`\nTranslation problems (${problems.length}):`);
  for (const problem of problems) console.error(`  ${problem}`);
}
const hasFailed = problems.length > 0 || (shouldFailOnLiterals && literalTotal > 0);
console.log(hasFailed ? '\ni18n check failed.' : '\ni18n check passed.');
process.exit(hasFailed ? 1 : 0);
