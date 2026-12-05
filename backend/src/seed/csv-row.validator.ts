import { Injectable } from '@nestjs/common';
import { RowIssue, RowValidationResult, ValidatedRow } from './seed.types';

export const CSV_COLUMNS = [
  'Id',
  'UpcDescription',
  'UpcCode',
  'CategoryCode',
  'SubCategoryCode',
  'DateAdded',
  'UpdatedDate',
  'AddedBy',
  'ModifiedBy',
] as const;

const UPC_PATTERN = /^[0-9]{12}$/;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})Z$/;

/** Pure validator/normalizer for one CSV record. No I/O, no DB. */
@Injectable()
export class CsvRowValidator {
  validate(
    fields: string[],
    lineNumber: number,
    rawLine: string,
  ): RowValidationResult {
    const sourceId = fields[0]?.trim() || null;
    const reject = (reason: string, detail: string): RowValidationResult => ({
      status: 'rejected',
      issue: {
        lineNumber,
        sourceId,
        severity: 'REJECTED',
        reason,
        detail,
        rawLine,
      },
    });

    if (fields.length !== CSV_COLUMNS.length) {
      return reject(
        'INVALID_COLUMN_COUNT',
        `Expected ${CSV_COLUMNS.length} columns but found ${fields.length}`,
      );
    }

    const [
      ,
      description,
      upc,
      category,
      subCategory,
      dateAdded,
      updatedDate,
      addedBy,
      modifiedBy,
    ] = fields.map((f) => f.trim());
    const categoryCode = category.toUpperCase();
    const subCategoryCode = subCategory.toUpperCase();

    if (upc === '') return reject('UPC_REQUIRED', 'UpcCode is required');
    if (!UPC_PATTERN.test(upc)) {
      return reject(
        'UPC_INVALID_FORMAT',
        `UPC '${upc}' must have exactly 12 digits`,
      );
    }
    if (categoryCode === '')
      return reject('CATEGORY_REQUIRED', 'CategoryCode is required');
    if (subCategoryCode === '') {
      return reject('SUBCATEGORY_REQUIRED', 'SubCategoryCode is required');
    }
    if (!subCategoryCode.startsWith(`${categoryCode}-`)) {
      return reject(
        'SUBCATEGORY_CATEGORY_MISMATCH',
        `SubCategory '${subCategoryCode}' does not belong to Category '${categoryCode}'`,
      );
    }

    const addedDate = this.parseIsoDate(dateAdded);
    if (!addedDate) {
      return reject(
        'INVALID_DATE_ADDED',
        `DateAdded '${dateAdded}' is not a valid YYYY-MM-DDTHH:mm:ssZ date`,
      );
    }
    const modifiedDate = this.parseIsoDate(updatedDate);
    if (!modifiedDate) {
      return reject(
        'INVALID_UPDATED_DATE',
        `UpdatedDate '${updatedDate}' is not a valid YYYY-MM-DDTHH:mm:ssZ date`,
      );
    }
    if (addedBy === '' || modifiedBy === '') {
      return reject(
        'AUDIT_USER_REQUIRED',
        'AddedBy and ModifiedBy are required',
      );
    }

    const row: ValidatedRow = {
      lineNumber,
      sourceId: sourceId ?? '',
      rawLine,
      upcCode: upc,
      upcDescription: description === '' ? null : description,
      categoryCode,
      subCategoryCode,
      dateAdded: addedDate,
      updatedDate: modifiedDate,
      addedBy,
      modifiedBy,
    };

    const warnings: RowIssue[] = [];
    const warn = (reason: string, detail: string) =>
      warnings.push({
        lineNumber,
        sourceId,
        severity: 'WARNING',
        reason,
        detail,
        rawLine,
      });

    if (!this.hasValidCheckDigit(upc)) {
      warn(
        'UPC_CHECK_DIGIT_INVALID',
        `UPC '${upc}' has an invalid UPC-A check digit`,
      );
    }
    if (row.upcDescription === null)
      warn('DESCRIPTION_EMPTY', 'UpcDescription is empty');
    if (modifiedDate.getTime() < addedDate.getTime()) {
      warn(
        'UPDATED_BEFORE_ADDED',
        `UpdatedDate ${updatedDate} is earlier than DateAdded ${dateAdded}`,
      );
    }

    return { status: 'valid', row, warnings };
  }

  /** Strict YYYY-MM-DDTHH:mm:ssZ with real calendar validation; null when invalid. */
  parseIsoDate(value: string): Date | null {
    const match = ISO_DATE_PATTERN.exec(value);
    if (!match) return null;
    const [year, month, day, hour, minute, second] = match.slice(1).map(Number);
    const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day ||
      date.getUTCHours() !== hour ||
      date.getUTCMinutes() !== minute ||
      date.getUTCSeconds() !== second
    ) {
      return null;
    }
    return date;
  }

  /** UPC-A check digit: (10 - ((3 * sum(odd positions) + sum(even positions)) mod 10)) mod 10. */
  hasValidCheckDigit(upc: string): boolean {
    const digits = upc.split('').map(Number);
    let sum = 0;
    for (let i = 0; i < 11; i++) sum += digits[i] * (i % 2 === 0 ? 3 : 1);
    return (10 - (sum % 10)) % 10 === digits[11];
  }
}
