import { toIsoUtc } from './iso-date';

describe('toIsoUtc', () => {
  it('should remove milliseconds and end with Z', () => {
    // GIVEN
    const date = new Date('2026-03-05T10:20:30.456Z');

    // WHEN
    const result = toIsoUtc(date);

    // THEN
    expect(result).toBe('2026-03-05T10:20:30Z');
  });

  it('should keep a date without milliseconds unchanged', () => {
    // GIVEN
    const date = new Date('2025-11-07T14:51:29Z');

    // WHEN
    const result = toIsoUtc(date);

    // THEN
    expect(result).toBe('2025-11-07T14:51:29Z');
  });
});
