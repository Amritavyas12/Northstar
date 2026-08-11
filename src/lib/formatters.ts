export function roundTo(value: number, decimals = 0): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(fraction: number, decimals = 1): string {
  return `${(fraction * 100).toFixed(decimals)} percent`;
}

/*
  Renders a possibly negative percentage in words rather than with a
  leading minus glyph, so a negative flow reads as "negative 25.0 percent"
  instead of carrying a stray dash into the copy.
*/
export function formatSignedPercent(fraction: number, decimals = 1): string {
  const magnitude = Math.abs(fraction * 100).toFixed(decimals);
  return fraction < 0 ? `negative ${magnitude} percent` : `${magnitude} percent`;
}

/*
  Turns a stored ISO date such as 2026 04 18 into a human readable label
  such as April 18, 2026, so a raw hyphenated date string never reaches
  the screen.
*/
export function formatDateLabel(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00.000Z`);
  return new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(date);
}
