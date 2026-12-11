/**
 * Inter, the Civic Seva 2.0 typeface (FONT_FAMILY in @civic/ui-tokens), in the five weights the
 * type scale uses. app/_layout.jsx loads these behind the splash screen.
 *
 * Each weight is its own family name ("Inter_700Bold"), so a text style picks a weight with
 * `fontFamily` and leaves `fontWeight` unset: Android and the browser would otherwise draw a
 * synthetic bold on top of a face that is already bold. Each weight is imported from its own
 * entry point so the bundle carries five font files, not all eighteen.
 */

import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import type { FontWeight } from '@civic/ui-tokens';

/** What `useFonts` loads: family name to font file. */
export const INTER_FONT_ASSETS = {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
};

export const INTER_FAMILY_BY_WEIGHT: Readonly<Record<FontWeight, keyof typeof INTER_FONT_ASSETS>> = {
  '400': 'Inter_400Regular',
  '500': 'Inter_500Medium',
  '600': 'Inter_600SemiBold',
  '700': 'Inter_700Bold',
  '800': 'Inter_800ExtraBold',
};

/** The weight names text styles pick from. */
export type FontName = 'regular' | 'medium' | 'semibold' | 'bold' | 'extrabold';

const WEIGHT_BY_FONT_NAME: Readonly<Record<FontName, FontWeight>> = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
};

/** A text style that picks a weight: an Inter family, or the system face at a weight. */
export interface FontStyle {
  readonly fontFamily?: string;
  readonly fontWeight?: FontWeight;
}

/** Text styles that set only the font family, by weight name. */
export const fonts: Readonly<Record<FontName, FontStyle>> = {
  regular: { fontFamily: INTER_FAMILY_BY_WEIGHT['400'] },
  medium: { fontFamily: INTER_FAMILY_BY_WEIGHT['500'] },
  semibold: { fontFamily: INTER_FAMILY_BY_WEIGHT['600'] },
  bold: { fontFamily: INTER_FAMILY_BY_WEIGHT['700'] },
  extrabold: { fontFamily: INTER_FAMILY_BY_WEIGHT['800'] },
};

/**
 * The same weights in the system face, for Gujarati and Hindi. Inter has no Gujarati or
 * Devanagari letters: the phone or browser drew them from another font at the regular weight,
 * so every bold heading lost its weight, and on the web the fallback face could be a serif.
 * The system face (Noto on Android, the platform fonts on iOS and in browsers) has both scripts
 * at every weight. Here `fontWeight` is right, because no family is set: the platform picks the
 * real bold face, rather than drawing a synthetic bold over a face that is already bold.
 */
export const systemFonts: Readonly<Record<FontName, FontStyle>> = Object.fromEntries(
  Object.entries(WEIGHT_BY_FONT_NAME).map(([name, weight]) => [name, { fontWeight: weight }]),
) as Record<FontName, FontStyle>;

/** The weight of a type role in the system face (`'700'`), for the gu and hi themes. */
export function systemFontForWeight(weight: FontWeight): FontStyle {
  return { fontWeight: weight };
}
