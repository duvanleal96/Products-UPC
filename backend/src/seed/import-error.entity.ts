import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type ImportSeverity = 'REJECTED' | 'DUPLICATE' | 'WARNING';

@Entity({ name: 'import_errors' })
export class ImportError {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'PK_import_errors' })
  id!: number;

  @Column({ name: 'line_number', type: 'int' })
  lineNumber!: number;

  @Column({ name: 'source_id', type: 'varchar', length: 50, nullable: true })
  sourceId!: string | null;

  @Column({ name: 'severity', type: 'varchar', length: 20 })
  severity!: ImportSeverity;

  @Column({ name: 'reason', type: 'varchar', length: 60 })
  reason!: string;

  @Column({ name: 'detail', type: 'text', nullable: true })
  detail!: string | null;

  @Column({ name: 'raw_line', type: 'text' })
  rawLine!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
