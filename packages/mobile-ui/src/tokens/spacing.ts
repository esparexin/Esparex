import { spacing as canonicalSpacing } from '@esparex/design-tokens';

// Convert the shared pixel scale to native density-independent units.
export const spacing = Object.fromEntries(
  Object.entries(canonicalSpacing).map(([key, value]) => [key, Number.parseFloat(value)]),
) as Record<keyof typeof canonicalSpacing, number>;
