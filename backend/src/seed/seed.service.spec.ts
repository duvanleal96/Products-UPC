import { resolve } from 'path';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource, EntityManager } from 'typeorm';
import { CsvRowValidator } from './csv-row.validator';
import { SeedService } from './seed.service';
import { SeedSummary, ValidatedRow } from './seed.types';

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hashed-password'),
}));

const CSV_PATH = resolve(__dirname, '../../../data/productos.csv');

/** Builds a ValidatedRow with sensible defaults; override only what the test cares about. */
function makeRow(overrides: Partial<ValidatedRow> = {}): ValidatedRow {
  return {
    lineNumber: 2,
    sourceId: '1',
    rawLine: 'raw',
    upcCode: '731135748917',
    upcDescription: 'Jugo de Naranja 1L Pack 6',
    categoryCode: 'BEB',
    subCategoryCode: 'BEB-JUG',
    dateAdded: new Date('2025-11-07T14:51:29Z'),
    updatedDate: new Date('2026-02-10T20:23:29Z'),
    addedBy: 'mrivera',
    modifiedBy: 'jlopez',
    ...overrides,
  };
}

describe('SeedService', () => {
  let service: SeedService;
  let dataSource: jest.Mocked<Pick<DataSource, 'transaction' | 'query'>>;
  let dataSourceQuery: jest.Mock;
  let queryBuilder: {
    insert: jest.Mock;
    into: jest.Mock;
    values: jest.Mock<unknown, [unknown[]]>;
    execute: jest.Mock;
  };
  let query: jest.Mock;
  let config: { get: jest.Mock };

  /** Fake DB: answers each SQL statement the service sends. `empty` simulates a DB already loaded. */
  const fakeDatabase =
    (empty: boolean) =>
    (sql: string, params: unknown[] = []): Promise<unknown> => {
      if (sql.includes('INSERT INTO categories')) {
        return Promise.resolve(
          empty ? [] : params.map((_, i) => ({ id: i + 1 })),
        );
      }
      if (sql.includes('INSERT INTO sub_categories')) {
        // two columns per row: code, category_id
        const rows = params.length / 2;
        return Promise.resolve(
          empty ? [] : Array.from({ length: rows }, (_, i) => ({ id: i + 1 })),
        );
      }
      if (sql.includes('INSERT INTO products')) {
        // seven columns per row
        const rows = params.length / 7;
        return Promise.resolve(
          empty
            ? []
            : Array.from({ length: rows }, () => ({ was_inserted: true })),
        );
      }
      if (sql.includes('INSERT INTO users')) {
        return Promise.resolve(empty ? [] : [{ id: 1 }, { id: 2 }]);
      }
      if (sql.includes('SELECT id, code')) {
        const codes = params[0] as string[];
        return Promise.resolve(codes.map((code, i) => ({ id: i + 1, code })));
      }
      // SELECT s.code ... (existing subcategory owners) and DELETE FROM import_errors
      return Promise.resolve([]);
    };

  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);

    query = jest.fn(fakeDatabase(false));
    queryBuilder = {
      insert: jest.fn().mockReturnThis(),
      into: jest.fn().mockReturnThis(),
      values: jest.fn<unknown, [unknown[]]>().mockReturnThis(),
      execute: jest.fn().mockResolvedValue(undefined),
    };
    const manager = {
      query,
      createQueryBuilder: jest.fn(() => queryBuilder),
    } as unknown as EntityManager;

    dataSourceQuery = jest.fn();
    dataSource = {
      query: dataSourceQuery,
      transaction: jest.fn((cb: (m: EntityManager) => Promise<unknown>) =>
        cb(manager),
      ),
    } as unknown as jest.Mocked<Pick<DataSource, 'transaction' | 'query'>>;

    const settings: Record<string, string> = {
      CSV_PATH,
      SEED_ADMIN_PASSWORD: 'Admin123!',
      SEED_MANAGER_PASSWORD: 'Manager123!',
    };
    config = { get: jest.fn((key: string) => settings[key]) };

    service = new SeedService(
      dataSource as unknown as DataSource,
      config as unknown as ConfigService,
      new CsvRowValidator(),
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('isCatalogEmpty', () => {
    it('should return true when the products existence query reports exists=false', async () => {
      // GIVEN
      dataSourceQuery.mockResolvedValue([{ exists: false }]);

      // WHEN
      const result = await service.isCatalogEmpty();

      // THEN
      expect(result).toBe(true);
      expect(dataSourceQuery).toHaveBeenCalledTimes(1);
      expect(dataSourceQuery).toHaveBeenCalledWith(
        expect.stringContaining('FROM products'),
      );
    });

    it('should return false when the products existence query reports exists=true', async () => {
      // GIVEN
      dataSourceQuery.mockResolvedValue([{ exists: true }]);

      // WHEN
      const result = await service.isCatalogEmpty();

      // THEN
      expect(result).toBe(false);
      expect(dataSourceQuery).toHaveBeenCalledTimes(1);
    });
  });

  describe('resolveDuplicates', () => {
    it('keeps one row and reports DUPLICATE_ROW_IDENTICAL for an identical later line (Id 2)', () => {
      // GIVEN
      const first = makeRow({ lineNumber: 3, sourceId: '2' });
      const second = makeRow({ lineNumber: 17, sourceId: '2' });

      // WHEN
      const { winners, duplicates } = service.resolveDuplicates([
        first,
        second,
      ]);

      // THEN
      expect(winners).toEqual([first]);
      expect(duplicates).toHaveLength(1);
      expect(duplicates[0].reason).toBe('DUPLICATE_ROW_IDENTICAL');
      expect(duplicates[0].severity).toBe('DUPLICATE');
      expect(duplicates[0].lineNumber).toBe(17);
    });

    it('lets the newer UpdatedDate win when it appears later (Id 9 vs 101)', () => {
      // GIVEN
      const older = makeRow({ lineNumber: 11, sourceId: '9' });
      const newer = makeRow({
        lineNumber: 12,
        sourceId: '101',
        upcDescription: 'Jugo de Naranja Natural 1L',
        updatedDate: new Date('2026-04-02T18:45:00Z'),
      });

      // WHEN
      const { winners, duplicates } = service.resolveDuplicates([older, newer]);

      // THEN
      expect(winners).toEqual([newer]);
      expect(duplicates).toHaveLength(1);
      expect(duplicates[0].reason).toBe('DUPLICATE_UPC_OLDER');
      expect(duplicates[0].sourceId).toBe('9');
      expect(duplicates[0].lineNumber).toBe(11);
    });

    it('keeps the first row when the later one has an older UpdatedDate', () => {
      // GIVEN
      const first = makeRow({
        lineNumber: 5,
        sourceId: '101',
        upcDescription: 'Jugo de Naranja Natural 1L',
        updatedDate: new Date('2026-04-02T18:45:00Z'),
      });
      const later = makeRow({ lineNumber: 9, sourceId: '9' });

      // WHEN
      const { winners, duplicates } = service.resolveDuplicates([first, later]);

      // THEN
      expect(winners).toEqual([first]);
      expect(duplicates).toHaveLength(1);
      expect(duplicates[0].reason).toBe('DUPLICATE_UPC_OLDER');
      expect(duplicates[0].lineNumber).toBe(9);
    });

    it('keeps the first row when UpdatedDate is equal but data differs', () => {
      // GIVEN
      const first = makeRow({ lineNumber: 5, sourceId: 'A' });
      const later = makeRow({
        lineNumber: 9,
        sourceId: 'B',
        upcDescription: 'Different description',
      });

      // WHEN
      const { winners, duplicates } = service.resolveDuplicates([first, later]);

      // THEN
      expect(winners).toEqual([first]);
      expect(duplicates).toHaveLength(1);
      expect(duplicates[0].reason).toBe('DUPLICATE_UPC_OLDER');
      expect(duplicates[0].lineNumber).toBe(9);
    });

    it('keeps both rows when the source Id repeats but the UPCs differ (Id 50)', () => {
      // GIVEN
      const a = makeRow({
        lineNumber: 54,
        sourceId: '50',
        upcCode: '779694383828',
      });
      const b = makeRow({
        lineNumber: 79,
        sourceId: '50',
        upcCode: '641395376723',
      });

      // WHEN
      const { winners, duplicates } = service.resolveDuplicates([a, b]);

      // THEN
      expect(winners).toEqual([a, b]);
      expect(duplicates).toEqual([]);
    });
  });

  describe('run', () => {
    it('loads the real CSV and builds the expected summary', async () => {
      // GIVEN: DB mocked, real validator, real CSV (see beforeEach)

      // WHEN
      const summary: SeedSummary = await service.run();

      // THEN
      expect(summary.rowsRead).toBe(120);
      expect(summary.rejected).toBe(9);
      expect(summary.duplicates).toBe(2);
      expect(summary.warnings).toBe(3);
      expect(summary.products.inserted).toBe(109);
      expect(summary.categories.inserted).toBe(5);
      expect(summary.subCategories.inserted).toBe(17);
      expect(summary.users.inserted).toBe(2);
      expect(dataSource.transaction).toHaveBeenCalledTimes(1);
    });

    it('lists exactly the nine rejected source ids with line and reason', async () => {
      // GIVEN: same setup as above

      // WHEN
      const summary = await service.run();

      // THEN
      const rejected = summary.issues
        .filter((i) => i.severity === 'REJECTED')
        .map((i) => ({ line: i.line, id: i.sourceId, reason: i.reason }));
      expect(rejected).toEqual([
        { line: 32, id: '103', reason: 'UPC_INVALID_FORMAT' },
        { line: 39, id: '104', reason: 'UPC_INVALID_FORMAT' },
        { line: 45, id: '105', reason: 'UPC_INVALID_FORMAT' },
        { line: 81, id: '112', reason: 'SUBCATEGORY_CATEGORY_MISMATCH' },
        { line: 86, id: '113', reason: 'CATEGORY_REQUIRED' },
        { line: 91, id: '114', reason: 'SUBCATEGORY_REQUIRED' },
        { line: 101, id: '115', reason: 'INVALID_DATE_ADDED' },
        { line: 106, id: '116', reason: 'INVALID_DATE_ADDED' },
        { line: 116, id: '118', reason: 'INVALID_COLUMN_COUNT' },
      ]);
    });

    it('reports the duplicates and warnings for the expected ids', async () => {
      // GIVEN: same setup as above

      // WHEN
      const summary = await service.run();

      // THEN
      const duplicateIds = summary.issues
        .filter((i) => i.severity === 'DUPLICATE')
        .map((i) => `${i.sourceId}:${i.reason}`);
      const warningIds = summary.issues
        .filter((i) => i.severity === 'WARNING')
        .map((i) => `${i.sourceId}:${i.reason}`);
      expect(duplicateIds.sort()).toEqual(
        ['2:DUPLICATE_ROW_IDENTICAL', '9:DUPLICATE_UPC_OLDER'].sort(),
      );
      expect(warningIds.sort()).toEqual(
        [
          '106:UPC_CHECK_DIGIT_INVALID',
          '111:DESCRIPTION_EMPTY',
          '117:UPDATED_BEFORE_ADDED',
        ].sort(),
      );
    });

    it('replaces import_errors with one record per issue', async () => {
      // GIVEN: same setup as above

      // WHEN
      await service.run();

      // THEN
      expect(query).toHaveBeenCalledWith('DELETE FROM import_errors');
      expect(queryBuilder.values).toHaveBeenCalledTimes(1);
      const [saved] = queryBuilder.values.mock.calls[0];
      expect(saved).toHaveLength(9 + 2 + 3);
    });

    it('reports 0 inserted and 109 unchanged when the database is already loaded', async () => {
      // GIVEN: every insert/upsert returns no rows (conflicts, nothing newer)
      query.mockImplementation(fakeDatabase(true));

      // WHEN
      const summary = await service.run();

      // THEN
      expect(summary.categories).toEqual({ inserted: 0, existing: 5 });
      expect(summary.subCategories).toEqual({ inserted: 0, existing: 17 });
      expect(summary.products).toEqual({
        inserted: 0,
        updated: 0,
        unchanged: 109,
      });
      expect(summary.users).toEqual({ inserted: 0, existing: 2 });
      expect(summary.rejected).toBe(9);
    });

    it('rejects with "CSV file not found" when CSV_PATH is unreadable', async () => {
      // GIVEN
      config.get.mockImplementation((key: string) =>
        key === 'CSV_PATH' ? '/nonexistent/dir/productos.csv' : 'secret',
      );

      // WHEN
      const result = service.run();

      // THEN
      await expect(result).rejects.toThrow(/CSV file not found/);
      expect(dataSource.transaction).not.toHaveBeenCalled();
    });
  });
});
