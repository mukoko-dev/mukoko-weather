/**
 * The class strings of the hero's data card, in one place: the live card
 * (HeroDataCard, HeroDayCurve) and its loading skeleton (HeroSkeleton) both
 * read them, so the placeholder is the card's box row for row and nothing
 * moves when the weather arrives. Type sizes are the `--text-*` tokens, the
 * gaps and insets are the Bundu floor tokens, the radius a Mzizi token.
 * Complete class names (never built from parts) so Tailwind keeps them.
 */

/** The one surface under the sky: Mzizi card surface, line and radius. */
export const HERO_CARD_CLASS = "acacia pb-[var(--gap-floor)] text-text-primary";

/**
 * The condition and the high and low under the numeral: side by side on a
 * phone, where every line pushes the forecast down, stacked from `sm`.
 */
export const HERO_SUMMARY_CLASS =
  "max-sm:flex max-sm:flex-wrap max-sm:items-baseline max-sm:gap-x-4";

/** The curve's drawing; the skeleton adds the box's height to it. */
export const HERO_CURVE_CLASS = "mt-3 block w-full max-sm:mt-0";
/** The curve box's height in rem (116px at the 16px root, it grows with text). */
export const HERO_CURVE_HEIGHT_CLASS = "h-[7.25rem]";

/** The card's last row: a 45px (the floor's target) full-width line. */
export const HERO_ROW_CLASS =
  "mt-[var(--space-stack)] flex min-h-[var(--touch-target-min)] w-full items-center gap-3 border-t border-border text-[length:var(--text-body)] leading-[var(--text-body-leading)] font-semibold text-text-primary";
