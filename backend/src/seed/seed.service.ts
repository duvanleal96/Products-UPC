import { readFile } from 'fs/promises';
import { resolve } from 'path';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { parse } from 'csv-parse/sync';
import * as bcrypt from 'bcrypt';
import { DataSource, EntityManager } from 'typeorm';
import { ImportError } from './import-error.entity';
import { CSV_COLUMNS, CsvRowValidator } from './csv-row.validator';
import { InsertStats, RowIssue, SeedSummary, ValidatedRow } from './seed.types';
import { Role } from '../users/role.enum';
import { User } from '../users/user.entity';

const DEFAULT_CSV_PATH = '../data/productos.csv';
const BATCH_SIZE = 500;
const BCRYPT_COST = 10;

interface ParsedRecord {
  fields: string[];
  lineNumber: number;
  rawLine: string;
}

interface CsvInfoRecord {
  record: string[];
  info: { lines: number; raw?: string };
}

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly config: ConfigService,
    private readonly validator: CsvRowValidator,
  ) {}

  /** True when `products` has no rows (used by the conditional initial load). */
  async isCatalogEmpty(): Promise<boolean> {
    const result = await this.dataSource.query<Array<{ exists: boolean }>>(
      'SELECT EXISTS (SELECT 1 FROM products) AS "exists"',
    );
    return !result[0].exists;
  }

  async run(): Promise<SeedSummary> {
    const csvPath = resolve(
      process.cwd(),
      this.config.get<string>('CSV_PATH') ?? DEFAULT_CSV_PATH,
    );
    this.logger.log(`Reading CSV from ${csvPath}`);

    const records = await this.readRecords(csvPath);
    const issues: RowIssue[] = [];
    const validRows: ValidatedRow[] = [];
    const warningsByLine = new Map<number, RowIssue[]>();

    for (const rec of records) {
      const result = this.validator.validate(
        rec.fields,
        rec.lineNumber,
        rec.rawLine,
      );
      if (result.status === 'rejected') {
        issues.push(result.issue);
      } else {
        validRows.push(result.row);
        warningsByLine.set(rec.lineNumber, result.warnings);
      }
    }

    const { winners, duplicates } = this.resolveDuplicates(validRows);
    issues.push(...duplicates);

    const adminHash = await bcrypt.hash(
      this.requirePassword('SEED_ADMIN_PASSWORD'),
      BCRYPT_COST,
    );
    const managerHash = await bcrypt.hash(
      this.requirePassword('SEED_MANAGER_PASSWORD'),
      BCRYPT_COST,
    );

    const summary = await this.dataSource.transaction(async (manager) => {
      const categoryIds = await this.upsertCategories(manager, winners);
      const existingSubCategories = await this.loadSubCategoryOwners(manager);

      // Rule 3: an existing SubCategory must belong to the row's Category.
      const loadable: ValidatedRow[] = [];
      for (const row of winners) {
        const owner = existingSubCategories.get(row.subCategoryCode);
        if (owner !== undefined && owner !== row.categoryCode) {
          issues.push({
            lineNumber: row.lineNumber,
            sourceId: row.sourceId,
            severity: 'REJECTED',
            reason: 'SUBCATEGORY_CATEGORY_MISMATCH',
            detail: `SubCategory '${row.subCategoryCode}' already belongs to Category '${owner}'`,
            rawLine: row.rawLine,
          });
        } else {
          loadable.push(row);
        }
      }

      // Warnings only for rows that are actually loaded.
      for (const row of loadable)
        issues.push(...(warningsByLine.get(row.lineNumber) ?? []));

      const subCategories = await this.upsertSubCategories(
        manager,
        loadable,
        categoryIds,
      );
      const products = await this.upsertProducts(
        manager,
        loadable,
        subCategories.ids,
      );
      const users = await this.upsertUsers(manager, adminHash, managerHash);

      issues.sort((a, b) => a.lineNumber - b.lineNumber);
      await manager.query('DELETE FROM import_errors');
      for (let i = 0; i < issues.length; i += BATCH_SIZE) {
        await manager
          .createQueryBuilder()
          .insert()
          .into(ImportError)
          .values(
            issues.slice(i, i + BATCH_SIZE).map((issue) => ({
              lineNumber: issue.lineNumber,
              sourceId: issue.sourceId,
              severity: issue.severity,
              reason: issue.reason,
              detail: issue.detail,
              rawLine: issue.rawLine,
            })),
          )
          .execute();
      }

      return this.buildSummary(
        records.length,
        categoryIds.stats,
        subCategories.stats,
        products,
        users,
        issues,
      );
    });

    return summary;
  }

  /** Rule 5: one product per UPC; latest UpdatedDate wins, tie keeps first occurrence. */
  resolveDuplicates(rows: ValidatedRow[]): {
    winners: ValidatedRow[];
    duplicates: RowIssue[];
  } {
    const byUpc = new Map<string, ValidatedRow>();
    const duplicates: RowIssue[] = [];

    const discard = (row: ValidatedRow, reason: string, detail: string) =>
      duplicates.push({
        lineNumber: row.lineNumber,
        sourceId: row.sourceId,
        severity: 'DUPLICATE',
        reason,
        detail,
        rawLine: row.rawLine,
      });

    for (const row of rows) {
      const current = byUpc.get(row.upcCode);
      if (!current) {
        byUpc.set(row.upcCode, row);
      } else if (this.sameData(current, row)) {
        discard(
          row,
          'DUPLICATE_ROW_IDENTICAL',
          `Identical to line ${current.lineNumber} (UPC ${row.upcCode})`,
        );
      } else if (row.updatedDate.getTime() > current.updatedDate.getTime()) {
        discard(
          current,
          'DUPLICATE_UPC_OLDER',
          `UPC ${row.upcCode} replaced by line ${row.lineNumber} (more recent UpdatedDate)`,
        );
        byUpc.set(row.upcCode, row);
      } else {
        discard(
          row,
          'DUPLICATE_UPC_OLDER',
          `UPC ${row.upcCode} already loaded from line ${current.lineNumber} with an equal or more recent UpdatedDate`,
        );
      }
    }
    return { winners: [...byUpc.values()], duplicates };
  }

  private sameData(a: ValidatedRow, b: ValidatedRow): boolean {
    return (
      a.upcDescription === b.upcDescription &&
      a.categoryCode === b.categoryCode &&
      a.subCategoryCode === b.subCategoryCode &&
      a.dateAdded.getTime() === b.dateAdded.getTime() &&
      a.updatedDate.getTime() === b.updatedDate.getTime() &&
      a.addedBy === b.addedBy &&
      a.modifiedBy === b.modifiedBy
    );
  }

  private async readRecords(csvPath: string): Promise<ParsedRecord[]> {
    let content: string;
    try {
      content = await readFile(csvPath, 'utf8');
    } catch {
      throw new Error(`CSV file not found or unreadable: ${csvPath}`);
    }

    const parsed = parse(content, {
      bom: true,
      relax_column_count: true,
      skip_empty_lines: true,
      trim: false,
      info: true,
      raw: true,
    }) as unknown as CsvInfoRecord[];

    if (parsed.length === 0) throw new Error('CSV file is empty');
    const header = parsed[0].record.map((h) => h.trim());
    if (header.join(',') !== CSV_COLUMNS.join(',')) {
      throw new Error(`Unexpected CSV header: ${header.join(',')}`);
    }

    return parsed.slice(1).map(({ record, info }) => ({
      fields: record,
      lineNumber: info.lines,
      rawLine: (info.raw ?? record.join(',')).replace(/\r?\n$/, ''),
    }));
  }

  private requirePassword(key: string): string {
    const value = this.config.get<string>(key);
    if (!value) throw new Error(`${key} is not defined`);
    return value;
  }

  private async upsertCategories(
    manager: EntityManager,
    rows: ValidatedRow[],
  ): Promise<{ ids: Map<string, number>; stats: InsertStats }> {
    const codes = [...new Set(rows.map((r) => r.categoryCode))];
    const inserted = await this.insertIgnore(
      manager,
      'categories',
      ['code'],
      codes.map((c) => [c]),
    );
    const result = await manager.query<Array<{ id: number; code: string }>>(
      'SELECT id, code FROM categories WHERE code = ANY($1)',
      [codes],
    );
    return {
      ids: new Map(result.map((r) => [r.code, r.id])),
      stats: { inserted, existing: codes.length - inserted },
    };
  }

  private async loadSubCategoryOwners(
    manager: EntityManager,
  ): Promise<Map<string, string>> {
    const result = await manager.query<
      Array<{ code: string; category_code: string }>
    >(
      `SELECT s.code, c.code AS category_code
         FROM sub_categories s JOIN categories c ON c.id = s.category_id`,
    );
    return new Map(result.map((r) => [r.code, r.category_code]));
  }

  private async upsertSubCategories(
    manager: EntityManager,
    rows: ValidatedRow[],
    categoryIds: { ids: Map<string, number> },
  ): Promise<{ ids: Map<string, number>; stats: InsertStats }> {
    const byCode = new Map<string, number>();
    for (const r of rows)
      byCode.set(
        r.subCategoryCode,
        categoryIds.ids.get(r.categoryCode) as number,
      );
    const codes = [...byCode.keys()];
    const inserted = await this.insertIgnore(
      manager,
      'sub_categories',
      ['code', 'category_id'],
      codes.map((c) => [c, byCode.get(c)]),
    );
    const result = await manager.query<Array<{ id: number; code: string }>>(
      'SELECT id, code FROM sub_categories WHERE code = ANY($1)',
      [codes],
    );
    return {
      ids: new Map(result.map((r) => [r.code, r.id])),
      stats: { inserted, existing: codes.length - inserted },
    };
  }

  /** INSERT ... ON CONFLICT DO NOTHING in batches; returns the number of inserted rows. */
  private async insertIgnore(
    manager: EntityManager,
    table: 'categories' | 'sub_categories',
    columns: string[],
    values: unknown[][],
  ): Promise<number> {
    let inserted = 0;
    for (let i = 0; i < values.length; i += BATCH_SIZE) {
      const batch = values.slice(i, i + BATCH_SIZE);
      const placeholders = batch
        .map(
          (_, r) =>
            `(${columns.map((_c, c) => `$${r * columns.length + c + 1}`).join(', ')})`,
        )
        .join(', ');
      const res = await manager.query<Array<{ id: number }>>(
        `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${placeholders}
         ON CONFLICT (code) DO NOTHING RETURNING id`,
        batch.flat(),
      );
      inserted += res.length;
    }
    return inserted;
  }

  private async upsertProducts(
    manager: EntityManager,
    rows: ValidatedRow[],
    subCategoryIds: Map<string, number>,
  ): Promise<{ inserted: number; updated: number; unchanged: number }> {
    let inserted = 0;
    let updated = 0;
    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
      const batch = rows.slice(i, i + BATCH_SIZE);
      const params: unknown[] = [];
      const placeholders = batch
        .map((r, idx) => {
          params.push(
            r.upcCode,
            r.upcDescription,
            subCategoryIds.get(r.subCategoryCode),
            r.dateAdded,
            r.updatedDate,
            r.addedBy,
            r.modifiedBy,
          );
          const base = idx * 7;
          return `(${Array.from({ length: 7 }, (_, k) => `$${base + k + 1}`).join(', ')})`;
        })
        .join(', ');
      const res = await manager.query<Array<{ was_inserted: boolean }>>(
        `INSERT INTO products
           (upc_code, upc_description, sub_category_id, date_added, updated_date, added_by, modified_by)
         VALUES ${placeholders}
         ON CONFLICT (upc_code) DO UPDATE SET
           upc_description = EXCLUDED.upc_description,
           sub_category_id = EXCLUDED.sub_category_id,
           date_added = EXCLUDED.date_added,
           updated_date = EXCLUDED.updated_date,
           added_by = EXCLUDED.added_by,
           modified_by = EXCLUDED.modified_by
         WHERE products.updated_date < EXCLUDED.updated_date
         RETURNING (xmax = 0) AS was_inserted`,
        params,
      );
      inserted += res.filter((r) => r.was_inserted).length;
      updated += res.filter((r) => !r.was_inserted).length;
    }
    return { inserted, updated, unchanged: rows.length - inserted - updated };
  }

  private async upsertUsers(
    manager: EntityManager,
    adminHash: string,
    managerHash: string,
  ): Promise<InsertStats> {
    const seeds: Array<Pick<User, 'username' | 'passwordHash' | 'role'>> = [
      {
        username: 'admin@prueba.local',
        passwordHash: adminHash,
        role: Role.Admin,
      },
      {
        username: 'manager@prueba.local',
        passwordHash: managerHash,
        role: Role.Manager,
      },
    ];
    const res = await manager.query<Array<{ id: number }>>(
      `INSERT INTO users (username, password_hash, role)
       VALUES ($1, $2, $3), ($4, $5, $6)
       ON CONFLICT (username) DO NOTHING RETURNING id`,
      seeds.flatMap((u) => [u.username, u.passwordHash, u.role]),
    );
    return { inserted: res.length, existing: seeds.length - res.length };
  }

  private buildSummary(
    rowsRead: number,
    categories: InsertStats,
    subCategories: InsertStats,
    products: { inserted: number; updated: number; unchanged: number },
    users: InsertStats,
    issues: RowIssue[],
  ): SeedSummary {
    const count = (severity: RowIssue['severity']) =>
      issues.filter((i) => i.severity === severity).length;
    return {
      rowsRead,
      categories,
      subCategories,
      products,
      users,
      rejected: count('REJECTED'),
      duplicates: count('DUPLICATE'),
      warnings: count('WARNING'),
      issues: issues.map((i) => ({
        line: i.lineNumber,
        sourceId: i.sourceId,
        severity: i.severity,
        reason: i.reason,
        detail: i.detail,
      })),
    };
  }
}
