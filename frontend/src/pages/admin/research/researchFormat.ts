/**
 * Display-only number formatting for the research dashboard.
 *
 * Kept separate from the component module so that `ResearchUi.tsx` only exports
 * components (react-refresh requires component-only exports). These helpers never
 * invent values — they format numbers supplied by the release payload.
 */

export function formatFixed(value: number | null | undefined, digits = 4): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return value.toFixed(digits);
}

export function formatPValue(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  if (value === 0) return "0";
  if (value < 0.001) return value.toExponential(2);
  return value.toFixed(4);
}

export function formatInteger(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return value.toLocaleString();
}
