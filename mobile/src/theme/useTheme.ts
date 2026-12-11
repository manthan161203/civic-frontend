import Constants from 'expo-constants';
import { useColorScheme, type TextStyle, type ViewStyle } from 'react-native';

import {
  brandGradient,
  colorsByScheme,
  elevation,
  mobileTypeScale,
  radius,
  saffronGradient,
  space,
  type ColorPalette,
  type ColorScheme,
  type ElevationLevel,
  type TypeRole,
} from '@civic/ui-tokens';

import { useLanguageStore } from '../i18n/language.store';
import { usesSystemFont } from '../i18n/fontScript';
import { INTER_FAMILY_BY_WEIGHT, fonts, systemFontForWeight, systemFonts, type FontName, type FontStyle } from './fonts';

export interface Theme {
  readonly scheme: ColorScheme;
  readonly colors: ColorPalette;
  readonly space: typeof space;
  readonly radius: typeof radius;
  /**
   * Text styles by role: display, title, heading, body, label, caption. Each sets the Inter
   * family for its weight and no `fontWeight` (src/theme/fonts.ts); to change a weight, spread
   * one of `fonts` after it, never `fontWeight`.
   */
  readonly type: Readonly<Record<TypeRole, TextStyle>>;
  /**
   * Font styles by weight name (regular, medium, semibold, bold, extrabold): an Inter family, or
   * in Gujarati and Hindi the system face at that weight (src/theme/fonts.ts).
   */
  readonly fonts: Readonly<Record<FontName, FontStyle>>;
  /** The brand gradient's colour stops for this scheme, for a 135-degree LinearGradient. */
  readonly brandGradient: readonly [string, string, ...string[]];
  /** The saffron "civic action" gradient's colour stops for this scheme. */
  readonly saffronGradient: readonly [string, string, ...string[]];
  /** Shadows by level; in dark mode a lighter surface stands in, so these are empty. */
  readonly elevation: Readonly<Record<ElevationLevel, ViewStyle>>;
}

// LinearGradient wants at least two stops; the token arrays always have them.
function toGradientStops(stops: readonly string[]): readonly [string, string, ...string[]] {
  const [first, second, ...rest] = stops;
  return [first, second, ...rest];
}

const ELEVATION_LEVELS: readonly ElevationLevel[] = [0, 1, 2, 3];
const TYPE_ROLES: readonly TypeRole[] = ['display', 'title', 'heading', 'body', 'label', 'caption'];

function buildTheme(scheme: ColorScheme, isSystemFont = false): Theme {
  const type = Object.fromEntries(
    TYPE_ROLES.map((role) => {
      const { fontSize, lineHeight, fontWeight } = mobileTypeScale[role];
      const face = isSystemFont ? systemFontForWeight(fontWeight) : { fontFamily: INTER_FAMILY_BY_WEIGHT[fontWeight] };
      return [role, { fontSize, lineHeight, ...face }];
    }),
  ) as Record<TypeRole, TextStyle>;
  const shadows = Object.fromEntries(
    ELEVATION_LEVELS.map((level) => {
      const shadow = elevation[level];
      const hasShadow = scheme === 'light' && shadow.opacity > 0;
      return [level, hasShadow ? { boxShadow: shadow.boxShadow } : {}];
    }),
  ) as Record<ElevationLevel, ViewStyle>;
  return {
    scheme,
    colors: colorsByScheme[scheme],
    space,
    radius,
    type,
    fonts: isSystemFont ? systemFonts : fonts,
    brandGradient: toGradientStops(brandGradient[scheme]),
    saffronGradient: toGradientStops(saffronGradient[scheme]),
    elevation: shadows,
  };
}

// Built once, so a component that reads the theme gets the same object on every render.
export const lightTheme = buildTheme('light');
export const darkTheme = buildTheme('dark');
// The same themes in the system face, for the languages Inter cannot draw (src/theme/fonts.ts).
const lightSystemFontTheme = buildTheme('light', true);
const darkSystemFontTheme = buildTheme('dark', true);

// Dark mode follows app.config.js: while userInterfaceStyle is 'light', every platform stays
// light. On native that setting already pins the colour scheme; on web the browser's own
// preference would otherwise turn redesigned screens dark beside unconverted light ones.
const IS_DARK_MODE_ENABLED = Constants.expoConfig?.userInterfaceStyle === 'automatic';

/**
 * The theme for the device's colour scheme, when the app has dark mode turned on, in the face
 * the app's language needs. It reads the language, so every themed component redraws when the
 * language changes.
 */
export function useTheme(): Theme {
  const colorScheme = useColorScheme();
  const isSystemFont = usesSystemFont(useLanguageStore((state) => state.language));
  const isDark = IS_DARK_MODE_ENABLED && colorScheme === 'dark';
  if (isSystemFont) return isDark ? darkSystemFontTheme : lightSystemFontTheme;
  return isDark ? darkTheme : lightTheme;
}
