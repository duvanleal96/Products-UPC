import { formatUtc } from '@/lib/dates';

describe('formatUtc', () => {
  it('should format an ISO date as YYYY-MM-DD HH:mm UTC', () => {
    // GIVEN
    const iso = '2024-03-05T14:07:59.123Z';

    // WHEN
    const result = formatUtc(iso);

    // THEN
    expect(result).toBe('2024-03-05 14:07 UTC');
  });

  it('should convert offsets to UTC', () => {
    // GIVEN
    const iso = '2024-03-05T23:30:00-05:00';

    // WHEN
    const result = formatUtc(iso);

    // THEN
    expect(result).toBe('2024-03-06 04:30 UTC');
  });

  it('should return the original string when the date is invalid', () => {
    // GIVEN
    const iso = 'not-a-date';

    // WHEN
    const result = formatUtc(iso);

    // THEN
    expect(result).toBe('not-a-date');
  });
});
