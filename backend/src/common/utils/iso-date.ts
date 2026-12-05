/** Formats a Date as `YYYY-MM-DDTHH:mm:ssZ` (UTC, no milliseconds). */
export function toIsoUtc(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}
