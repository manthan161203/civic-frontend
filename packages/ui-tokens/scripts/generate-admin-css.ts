/**
 * Writes admin/app/tokens.css from the tokens in ../src, for the Tailwind v4 `@theme`.
 *
 *   node scripts/generate-admin-css.ts           write the file (`make tokens`)
 *   node scripts/generate-admin-css.ts --check   exit 1 if the file is out of date (`make tokens-check`)
 *
 * Node 24 runs this TypeScript directly, so the token modules it imports must not import each other.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  COLOR_ROLES,
  brandGradient,
  darkChartColors,
  darkColors,
  lightChartColors,
  lightColors,
  saffronGradient,
} from '../src/colors.ts';
import { elevation, radius } from '../src/layout.ts';
import { cubicBezierCss, duration, easing } from '../src/motion.ts';
import { typeScale } from '../src/typography.ts';

const OUTPUT_PATH = fileURLToPath(new URL('../../../admin/app/tokens.css', import.meta.url));
const ROOT_FONT_SIZE_PX = 16;

// Admin names its radii by role: Tailwind's own `rounded-sm`, `rounded-lg` keep their sizes, so
// adopting a token never restyles every existing `rounded-lg` at once.
const ADMIN_RADIUS_ROLES = {
  tag: radius.xs,
  control: radius.sm,
  card: radius.lg,
  sheet: radius.xl,
} as const;

function kebab(name: string): string {
  return name.replace(/([a-z])([A-Z0-9])/g, '$1-$2').toLowerCase();
}

function gradientCss(stops: readonly string[]): string {
  return `linear-gradient(135deg, ${stops.join(', ')})`;
}

function rem(pixels: number): string {
  return `${pixels / ROOT_FONT_SIZE_PX}rem`;
}

function buildCss(): string {
  const lines: string[] = [
    '/*',
    ' * Generated from packages/ui-tokens by `make tokens`. Do not edit by hand:',
    ' * `make check` fails when this file is out of date.',
    ' */',
    '',
    // `static`: Tailwind otherwise emits only the variables some utility class uses, and the
    // charts and map markers read --color-chart-* and friends through var() alone.
    '@theme static {',
    '  /* Colour roles, light. [data-theme="dark"] below swaps them. */',
  ];
  for (const role of COLOR_ROLES) {
    lines.push(`  --color-${role}: ${lightColors[role]};`);
  }
  lines.push('', '  /* Chart series, in order: --color-chart-1 ... */');
  lightChartColors.forEach((color, index) => lines.push(`  --color-chart-${index + 1}: ${color};`));
  lines.push('', '  /* Type: text-display, text-title, text-heading, text-body, text-label, text-caption. */');
  for (const [role, style] of Object.entries(typeScale)) {
    lines.push(`  --text-${role}: ${rem(style.fontSize)};`);
    lines.push(`  --text-${role}--line-height: ${rem(style.lineHeight)};`);
    lines.push(`  --text-${role}--font-weight: ${style.fontWeight};`);
  }
  lines.push('', '  /* Radius by role: rounded-tag, rounded-control, rounded-card, rounded-sheet. */');
  for (const [role, pixels] of Object.entries(ADMIN_RADIUS_ROLES)) {
    lines.push(`  --radius-${role}: ${pixels}px;`);
  }
  lines.push('', '  /* Elevation: shadow-elevation-1, -2, -3. */');
  for (const level of [1, 2, 3] as const) {
    lines.push(`  --shadow-elevation-${level}: ${elevation[level].boxShadow};`);
  }
  lines.push('', '  /* Easing: ease-emphasized, ease-emphasized-decelerate, ... */');
  for (const [name, curve] of Object.entries(easing)) {
    if (name !== 'linear') {
      lines.push(`  --ease-${kebab(name)}: ${cubicBezierCss(curve)};`);
    }
  }
  lines.push('}', '');
  lines.push('/* Durations for CSS transitions and keyframes; Tailwind has no theme key for them. */');
  lines.push(':root {');
  lines.push('  color-scheme: light;');
  lines.push(`  --gradient-brand: ${gradientCss(brandGradient.light)};`);
  lines.push(`  --gradient-saffron: ${gradientCss(saffronGradient.light)};`);
  for (const [name, milliseconds] of Object.entries(duration)) {
    lines.push(`  --duration-${kebab(name)}: ${milliseconds}ms;`);
  }
  lines.push('}', '');
  lines.push('/* Dark: lighter surfaces stand in for shadows. */');
  lines.push('[data-theme="dark"] {');
  lines.push('  color-scheme: dark;');
  lines.push(`  --gradient-brand: ${gradientCss(brandGradient.dark)};`);
  lines.push(`  --gradient-saffron: ${gradientCss(saffronGradient.dark)};`);
  for (const role of COLOR_ROLES) {
    lines.push(`  --color-${role}: ${darkColors[role]};`);
  }
  darkChartColors.forEach((color, index) => lines.push(`  --color-chart-${index + 1}: ${color};`));
  for (const level of [1, 2, 3] as const) {
    lines.push(`  --shadow-elevation-${level}: none;`);
  }
  lines.push('}', '');
  return lines.join('\n');
}

const css = buildCss();
if (process.argv.includes('--check')) {
  let current = '';
  try {
    current = readFileSync(OUTPUT_PATH, 'utf8');
  } catch {
    // A missing file is out of date too.
  }
  if (current !== css) {
    console.error('admin/app/tokens.css is out of date with packages/ui-tokens. Run `make tokens`.');
    process.exitCode = 1;
  }
} else {
  writeFileSync(OUTPUT_PATH, css);
  console.log(`Wrote ${OUTPUT_PATH}`);
}
