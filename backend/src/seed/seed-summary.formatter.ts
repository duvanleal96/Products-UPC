import { SeedSummary } from './seed.types';

export function formatSummary(s: SeedSummary): string {
  const lines = [
    '=== Seed summary ===',
    `Rows read:      ${s.rowsRead}`,
    `Categories:     inserted ${s.categories.inserted}, existing ${s.categories.existing}`,
    `SubCategories:  inserted ${s.subCategories.inserted}, existing ${s.subCategories.existing}`,
    `Products:       inserted ${s.products.inserted}, updated ${s.products.updated}, unchanged ${s.products.unchanged}`,
    `Users:          inserted ${s.users.inserted}, existing ${s.users.existing}`,
    `Rejected: ${s.rejected} | Duplicates: ${s.duplicates} | Warnings: ${s.warnings}`,
  ];
  if (s.issues.length > 0) {
    lines.push('--- Issues (line | Id | severity | reason | detail) ---');
    for (const i of s.issues) {
      lines.push(
        `${i.line} | ${i.sourceId ?? '-'} | ${i.severity} | ${i.reason} | ${i.detail}`,
      );
    }
  }
  return lines.join('\n');
}
