import path from 'node:path';
import { Client, Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

type DbEnv = {
  POSTGRES_HOST: string;
  POSTGRES_PORT: string;
  POSTGRES_USER: string;
  POSTGRES_PASSWORD: string;
  POSTGRES_DB: string;
};

function connectionString(env: DbEnv, database = env.POSTGRES_DB) {
  return `postgres://${env.POSTGRES_USER}:${env.POSTGRES_PASSWORD}@${env.POSTGRES_HOST}:${env.POSTGRES_PORT}/${database}`;
}

// Cria o banco (se ainda não existir) e aplica todas as migrations de `db/migrations`.
// Rodar as migrations do zero também serve de teste delas.
export async function prepareDatabase(env: DbEnv) {
  const admin = new Client({ connectionString: connectionString(env, 'postgres') });

  try {
    await admin.connect();
  } catch (error) {
    throw new Error(`Postgres de teste indisponível em ${env.POSTGRES_HOST}:${env.POSTGRES_PORT}. Rode \`npm run test:db:up\` antes.\n${error}`);
  }

  const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [env.POSTGRES_DB]);

  if (!rowCount) await admin.query(`CREATE DATABASE "${env.POSTGRES_DB}"`);

  await admin.end();

  const pool = new Pool({ connectionString: connectionString(env) });

  await migrate(drizzle(pool), { migrationsFolder: path.join(process.cwd(), 'db', 'migrations') });
  await truncateAll(pool);
  await pool.end();
}

export async function truncateAll(pool: Pool) {
  await pool.query('TRUNCATE characters, table_zones, tables, character_templates RESTART IDENTITY CASCADE');
}
