import { CsvRowValidator } from './csv-row.validator';
import { RowIssue, RowValidationResult, ValidatedRow } from './seed.types';

// Field arrays copied from data/productos.csv (already parsed, as csv-parse would deliver them).
const ROW_1 = [
  '1',
  'Bebida Energizante Sin Azúcar 473ml Pack 6',
  '795106933306',
  'BEB',
  'BEB-ENE',
  '2025-11-26T17:03:38Z',
  '2025-11-30T17:03:38Z',
  'dhernandez',
  'kmartinez',
];
const ROW_102 = [
  '102',
  'Agua Mineral 1.5L',
  '010433218194',
  'BEB',
  'BEB-AGU',
  '2026-03-10T15:20:00Z',
  '2026-04-02T18:45:00Z',
  'mrivera',
  'mrivera',
];
const ROW_103 = [
  '103',
  'Agua Mineral 1.5L Pack 6',
  '10433218194',
  'BEB',
  'BEB-AGU',
  '2026-03-10T15:20:00Z',
  '2026-04-02T18:45:00Z',
  'mrivera',
  'mrivera',
];
const ROW_104 = [
  '104',
  'Queso Crema 200g',
  '4.24E+11',
  'LAC',
  'LAC-QUE',
  '2026-03-10T15:20:00Z',
  '2026-04-02T18:45:00Z',
  'kmartinez',
  'kmartinez',
];
const ROW_105 = [
  '105',
  'Detergente Líquido 3L',
  '32871O122691',
  'LIM',
  'LIM-DET',
  '2026-03-10T15:20:00Z',
  '2026-04-02T18:45:00Z',
  'acastro',
  'acastro',
];
const ROW_106 = [
  '106',
  'Yogur Griego Natural 150g',
  '600133890832',
  'LAC',
  'LAC-YOG',
  '2026-03-10T15:20:00Z',
  '2026-04-02T18:45:00Z',
  'dhernandez',
  'dhernandez',
];
const ROW_107 = [
  '107',
  'Pan Integral 600g',
  ' 863794026546 ',
  'PAN',
  'PAN-MOL',
  '2026-03-10T15:20:00Z',
  '2026-04-02T18:45:00Z',
  'jlopez',
  'jlopez',
];
const ROW_108 = [
  '108',
  'Yogur Bebible Fresa 1L',
  '235116155942',
  'lac',
  'lac-yog',
  '2026-03-10T15:20:00Z',
  '2026-04-02T18:45:00Z',
  'kmartinez',
  'kmartinez',
];
const ROW_109 = [
  '109',
  'Galletas de Avena, Pasas y Miel 300g',
  '310341316471',
  'SNK',
  'SNK-GAL',
  '2026-03-10T15:20:00Z',
  '2026-04-02T18:45:00Z',
  'mrivera',
  'mrivera',
];
const ROW_110 = [
  '110',
  'Agua "Premium" Alcalina 600ml',
  '525534192835',
  'BEB',
  'BEB-AGU',
  '2026-03-10T15:20:00Z',
  '2026-04-02T18:45:00Z',
  'acastro',
  'acastro',
];
const ROW_111 = [
  '111',
  '',
  '276483503059',
  'SNK',
  'SNK-NUE',
  '2026-03-10T15:20:00Z',
  '2026-04-02T18:45:00Z',
  'jlopez',
  'jlopez',
];
const ROW_112 = [
  '112',
  'Leche Deslactosada 1L',
  '166978480180',
  'BEB',
  'LAC-LEC',
  '2026-03-10T15:20:00Z',
  '2026-04-02T18:45:00Z',
  'dhernandez',
  'dhernandez',
];
const ROW_113 = [
  '113',
  'Toallas de Cocina 2 Rollos',
  '451462704829',
  '',
  'LIM-PAP',
  '2026-03-10T15:20:00Z',
  '2026-04-02T18:45:00Z',
  'acastro',
  'acastro',
];
const ROW_114 = [
  '114',
  'Nachos Queso 200g',
  '814893252886',
  'SNK',
  '',
  '2026-03-10T15:20:00Z',
  '2026-04-02T18:45:00Z',
  'mrivera',
  'mrivera',
];
const ROW_115 = [
  '115',
  'Pan Dulce Concha 4u',
  '911718227828',
  'PAN',
  'PAN-DUL',
  '2026-02-30T10:00:00Z',
  '2026-04-02T18:45:00Z',
  'kmartinez',
  'kmartinez',
];
const ROW_116 = [
  '116',
  'Croissant Mantequilla 2u',
  '489638346573',
  'PAN',
  'PAN-DUL',
  '15/03/2026 10:00',
  '2026-04-02T18:45:00Z',
  'kmartinez',
  'kmartinez',
];
const ROW_117 = [
  '117',
  'Bebida Energizante Mango 250ml',
  '871331509834',
  'BEB',
  'BEB-ENE',
  '2026-06-20T10:00:00Z',
  '2026-01-05T09:00:00Z',
  'dhernandez',
  'acastro',
];
// Id 118 has an unquoted comma in the description, so the parser yields 10 fields.
const ROW_118 = [
  '118',
  'Cereal Maíz Azucarado 500g',
  ' Pack 2',
  '930103105183',
  'SNK',
  'SNK-GAL',
  '2026-03-10T15:20:00Z',
  '2026-04-02T18:45:00Z',
  'jlopez',
  'jlopez',
];

const LINE = 32;

/** Copy of a field array with one column replaced (indexes follow the CSV header). */
function withField(fields: string[], index: number, value: string): string[] {
  return fields.map((f, i) => (i === index ? value : f));
}
const UPC = 2;
const UPDATED_DATE = 6;
const ADDED_BY = 7;

describe('CsvRowValidator', () => {
  let validator: CsvRowValidator;

  const run = (fields: string[]): RowValidationResult =>
    validator.validate(fields, LINE, fields.join(','));

  const expectValid = (
    result: RowValidationResult,
  ): { row: ValidatedRow; warnings: RowIssue[] } => {
    if (result.status !== 'valid') {
      throw new Error(`Expected valid row but got ${result.issue.reason}`);
    }
    return result;
  };

  const expectRejected = (result: RowValidationResult): RowIssue => {
    if (result.status !== 'rejected') {
      throw new Error('Expected rejected row but it was valid');
    }
    return result.issue;
  };

  beforeEach(() => {
    validator = new CsvRowValidator();
  });

  describe('valid rows', () => {
    it('accepts a clean row (Id 1) with normalized fields and no warnings', () => {
      // GIVEN
      const fields = ROW_1;

      // WHEN
      const { row, warnings } = expectValid(run(fields));

      // THEN
      expect(row.sourceId).toBe('1');
      expect(row.upcCode).toBe('795106933306');
      expect(row.upcDescription).toBe(
        'Bebida Energizante Sin Azúcar 473ml Pack 6',
      );
      expect(row.categoryCode).toBe('BEB');
      expect(row.subCategoryCode).toBe('BEB-ENE');
      expect(row.dateAdded.toISOString()).toBe('2025-11-26T17:03:38.000Z');
      expect(row.updatedDate.toISOString()).toBe('2025-11-30T17:03:38.000Z');
      expect(row.addedBy).toBe('dhernandez');
      expect(row.modifiedBy).toBe('kmartinez');
      expect(warnings).toEqual([]);
    });

    it('keeps the leading zero of UPC 010433218194 (Id 102)', () => {
      // GIVEN / WHEN
      const { row } = expectValid(run(ROW_102));

      // THEN
      expect(row.upcCode).toBe('010433218194');
      expect(row.upcCode).toHaveLength(12);
    });

    it('trims the spaces around the UPC (Id 107)', () => {
      // GIVEN / WHEN
      const { row } = expectValid(run(ROW_107));

      // THEN
      expect(row.upcCode).toBe('863794026546');
    });

    it('uppercases lowercase category and subcategory codes (Id 108)', () => {
      // GIVEN / WHEN
      const { row } = expectValid(run(ROW_108));

      // THEN
      expect(row.categoryCode).toBe('LAC');
      expect(row.subCategoryCode).toBe('LAC-YOG');
    });

    it('keeps a description containing a comma intact (Id 109)', () => {
      // GIVEN / WHEN
      const { row } = expectValid(run(ROW_109));

      // THEN
      expect(row.upcDescription).toBe('Galletas de Avena, Pasas y Miel 300g');
      expect(row.upcCode).toBe('310341316471');
    });

    it('keeps a description containing quotes intact (Id 110)', () => {
      // GIVEN / WHEN
      const { row } = expectValid(run(ROW_110));

      // THEN
      expect(row.upcDescription).toBe('Agua "Premium" Alcalina 600ml');
    });
  });

  describe('rejections', () => {
    it.each([
      ['103 (11 digits)', ROW_103, '103'],
      ['104 (scientific notation)', ROW_104, '104'],
      ['105 (letter O)', ROW_105, '105'],
    ])('rejects Id %s with UPC_INVALID_FORMAT', (_label, fields, id) => {
      // GIVEN
      const rawLine = fields.join(',');

      // WHEN
      const issue = expectRejected(validator.validate(fields, LINE, rawLine));

      // THEN
      expect(issue.severity).toBe('REJECTED');
      expect(issue.reason).toBe('UPC_INVALID_FORMAT');
      expect(issue.lineNumber).toBe(LINE);
      expect(issue.sourceId).toBe(id);
      expect(issue.rawLine).toBe(rawLine);
    });

    it('rejects an empty UPC with UPC_REQUIRED', () => {
      // GIVEN
      const fields = withField(ROW_1, UPC, '');

      // WHEN
      const issue = expectRejected(run(fields));

      // THEN
      expect(issue.severity).toBe('REJECTED');
      expect(issue.reason).toBe('UPC_REQUIRED');
      expect(issue.sourceId).toBe('1');
      expect(issue.lineNumber).toBe(LINE);
      expect(issue.rawLine).toBe(fields.join(','));
    });

    it('rejects Id 112 when the subcategory does not belong to the category', () => {
      // GIVEN / WHEN
      const issue = expectRejected(run(ROW_112));

      // THEN
      expect(issue.severity).toBe('REJECTED');
      expect(issue.reason).toBe('SUBCATEGORY_CATEGORY_MISMATCH');
      expect(issue.sourceId).toBe('112');
      expect(issue.lineNumber).toBe(LINE);
      expect(issue.rawLine).toBe(ROW_112.join(','));
    });

    it('rejects Id 113 with CATEGORY_REQUIRED', () => {
      // GIVEN / WHEN
      const issue = expectRejected(run(ROW_113));

      // THEN
      expect(issue.severity).toBe('REJECTED');
      expect(issue.reason).toBe('CATEGORY_REQUIRED');
      expect(issue.sourceId).toBe('113');
      expect(issue.rawLine).toBe(ROW_113.join(','));
    });

    it('rejects Id 114 with SUBCATEGORY_REQUIRED', () => {
      // GIVEN / WHEN
      const issue = expectRejected(run(ROW_114));

      // THEN
      expect(issue.severity).toBe('REJECTED');
      expect(issue.reason).toBe('SUBCATEGORY_REQUIRED');
      expect(issue.sourceId).toBe('114');
      expect(issue.rawLine).toBe(ROW_114.join(','));
    });

    it('rejects Id 115 (Feb 30) with INVALID_DATE_ADDED', () => {
      // GIVEN / WHEN
      const issue = expectRejected(run(ROW_115));

      // THEN
      expect(issue.severity).toBe('REJECTED');
      expect(issue.reason).toBe('INVALID_DATE_ADDED');
      expect(issue.sourceId).toBe('115');
      expect(issue.rawLine).toBe(ROW_115.join(','));
    });

    it('rejects Id 116 (dd/mm/yyyy) with INVALID_DATE_ADDED', () => {
      // GIVEN / WHEN
      const issue = expectRejected(run(ROW_116));

      // THEN
      expect(issue.severity).toBe('REJECTED');
      expect(issue.reason).toBe('INVALID_DATE_ADDED');
      expect(issue.sourceId).toBe('116');
      expect(issue.rawLine).toBe(ROW_116.join(','));
    });

    it('rejects an invalid UpdatedDate with INVALID_UPDATED_DATE', () => {
      // GIVEN
      const fields = withField(ROW_1, UPDATED_DATE, '2025-13-01T00:00:00Z');

      // WHEN
      const issue = expectRejected(run(fields));

      // THEN
      expect(issue.severity).toBe('REJECTED');
      expect(issue.reason).toBe('INVALID_UPDATED_DATE');
      expect(issue.sourceId).toBe('1');
      expect(issue.rawLine).toBe(fields.join(','));
    });

    it('rejects an empty AddedBy with AUDIT_USER_REQUIRED', () => {
      // GIVEN
      const fields = withField(ROW_1, ADDED_BY, '');

      // WHEN
      const issue = expectRejected(run(fields));

      // THEN
      expect(issue.severity).toBe('REJECTED');
      expect(issue.reason).toBe('AUDIT_USER_REQUIRED');
      expect(issue.sourceId).toBe('1');
      expect(issue.rawLine).toBe(fields.join(','));
    });

    it('rejects a row with 10 fields (Id 118) with INVALID_COLUMN_COUNT', () => {
      // GIVEN
      expect(ROW_118).toHaveLength(10);

      // WHEN
      const issue = expectRejected(run(ROW_118));

      // THEN
      expect(issue.severity).toBe('REJECTED');
      expect(issue.reason).toBe('INVALID_COLUMN_COUNT');
      expect(issue.sourceId).toBe('118');
      expect(issue.lineNumber).toBe(LINE);
      expect(issue.rawLine).toBe(ROW_118.join(','));
    });
  });

  describe('warnings (row is still loaded)', () => {
    it('warns UPC_CHECK_DIGIT_INVALID for Id 106 and stays valid', () => {
      // GIVEN / WHEN
      const { row, warnings } = expectValid(run(ROW_106));

      // THEN
      expect(row.upcCode).toBe('600133890832');
      expect(warnings.map((w) => w.reason)).toEqual([
        'UPC_CHECK_DIGIT_INVALID',
      ]);
      expect(warnings[0].severity).toBe('WARNING');
      expect(warnings[0].sourceId).toBe('106');
    });

    it('warns DESCRIPTION_EMPTY for Id 111 and stores a null description', () => {
      // GIVEN / WHEN
      const { row, warnings } = expectValid(run(ROW_111));

      // THEN
      expect(row.upcDescription).toBeNull();
      expect(warnings.map((w) => w.reason)).toEqual(['DESCRIPTION_EMPTY']);
      expect(warnings[0].severity).toBe('WARNING');
    });

    it('warns UPDATED_BEFORE_ADDED for Id 117 and stays valid', () => {
      // GIVEN / WHEN
      const { row, warnings } = expectValid(run(ROW_117));

      // THEN
      expect(row.sourceId).toBe('117');
      expect(warnings.map((w) => w.reason)).toEqual(['UPDATED_BEFORE_ADDED']);
      expect(warnings[0].severity).toBe('WARNING');
    });
  });

  describe('parseIsoDate', () => {
    it('parses a valid date', () => {
      // GIVEN / WHEN
      const date = validator.parseIsoDate('2025-11-26T17:03:38Z');

      // THEN
      expect(date?.toISOString()).toBe('2025-11-26T17:03:38.000Z');
    });

    it('accepts the leap day 2024-02-29', () => {
      // GIVEN / WHEN
      const date = validator.parseIsoDate('2024-02-29T00:00:00Z');

      // THEN
      expect(date?.toISOString()).toBe('2024-02-29T00:00:00.000Z');
    });

    it('returns null for the non-existent date 2026-02-30', () => {
      // GIVEN / WHEN
      const date = validator.parseIsoDate('2026-02-30T10:00:00Z');

      // THEN
      expect(date).toBeNull();
    });

    it('returns null when the trailing Z is missing', () => {
      // GIVEN / WHEN
      const date = validator.parseIsoDate('2025-11-26T17:03:38');

      // THEN
      expect(date).toBeNull();
    });
  });

  describe('hasValidCheckDigit', () => {
    it('returns true for a valid UPC-A from the CSV (Id 1)', () => {
      // GIVEN / WHEN / THEN
      expect(validator.hasValidCheckDigit('795106933306')).toBe(true);
    });

    it('returns false for 600133890832 (Id 106)', () => {
      // GIVEN / WHEN / THEN
      expect(validator.hasValidCheckDigit('600133890832')).toBe(false);
    });
  });
});
