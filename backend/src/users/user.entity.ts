import { Check, Column, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Role } from './role.enum';

@Entity({ name: 'users' })
@Unique('UQ_users_username', ['username'])
@Check('CHK_users_role', `"role" IN ('admin', 'manager')`)
export class User {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'PK_users' })
  id!: number;

  @Column({ name: 'username', type: 'varchar', length: 150 })
  username!: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 100 })
  passwordHash!: string;

  @Column({ name: 'role', type: 'varchar', length: 20 })
  role!: Role;
}
