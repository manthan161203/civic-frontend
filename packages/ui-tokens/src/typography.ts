/**
 * Type for the Civic Clear design (docs/DESIGN-SYSTEM.md, section 3). Sizes and line heights are
 * pixels on the web and density-independent points on mobile.
 */

export const FONT_FAMILY = 'Noto Sans';
export const FONT_FAMILY_GUJARATI = 'Noto Sans Gujarati';
/** Devanagari and Gujarati text needs more room above and below than Latin (UX4G). */
export const INDIC_LINE_HEIGHT_RATIO = 1.8;
export const MIN_FONT_SIZE = 12;

export type TypeRole = 'display' | 'title' | 'heading' | 'body' | 'label' | 'caption';
export type FontWeight = '400' | '500' | '600' | '700';

export interface TypeStyle {
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly fontWeight: FontWeight;
}

export const typeScale: Readonly<Record<TypeRole, TypeStyle>> = {
  display: { fontSize: 32, lineHeight: 40, fontWeight: '700' },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
};

/** Mobile screens are narrower, so their titles are one step smaller. */
export const mobileTypeScale: Readonly<Record<TypeRole, TypeStyle>> = {
  ...typeScale,
  title: { fontSize: 20, lineHeight: 26, fontWeight: '700' },
};
