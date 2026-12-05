import { ImportSeverity } from './import-error.entity';

export interface ValidatedRow {
  lineNumber: number;
  sourceId: string;
  rawLine: string;
  upcCode: string;
  upcDescription: string | null;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
}

export interface RowIssue {
  lineNumber: number;
  sourceId: string | null;
  severity: ImportSeverity;
  reason: string;
  detail: string;
  rawLine: string;
}

export type RowValidationResult =
  | { status: 'valid'; row: ValidatedRow; warnings: RowIssue[] }
  | { status: 'rejected'; issue: RowIssue };

export interface InsertStats {
  inserted: number;
  existing: number;
}

export interface SeedSummary {
  rowsRead: number;
  categories: InsertStats;
  subCategories: InsertStats;
  products: { inserted: number; updated: number; unchanged: number };
  users: InsertStats;
  rejected: number;
  duplicates: number;
  warnings: number;
  issues: Array<{
    line: number;
    sourceId: string | null;
    severity: ImportSeverity;
    reason: string;
    detail: string;
  }>;
}
