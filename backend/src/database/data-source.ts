import 'dotenv/config';
import { DataSource } from 'typeorm';
import { buildTypeOrmOptions } from '../config/typeorm.config';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error(
    'DATABASE_URL is not defined (set it in backend/.env or the environment)',
  );
}

export default new DataSource(buildTypeOrmOptions(databaseUrl));
