import { afterAll, afterEach, beforeEach, vi } from 'vitest';
import type { Pool } from 'pg';
import { cookieJar } from './cookie-jar';
import { prepareDatabase, truncateAll } from './database';
import { INTEGRATION_DB_ENV } from './test-env';

// Precisa rodar antes de qualquer import de `@/libs/db`, que lê o env ao ser carregado.
process.env.POSTGRES_DB = `${INTEGRATION_DB_ENV.POSTGRES_DB}_${process.env.VITEST_POOL_ID ?? '0'}`;

await prepareDatabase({ ...INTEGRATION_DB_ENV, POSTGRES_DB: process.env.POSTGRES_DB });

vi.mock('next/headers', async () => {
  const { cookieJar: jar } = await import('./cookie-jar');

  return { cookies: async () => jar.store() };
});

beforeEach(async () => {
  const { db } = await import('@/libs/db');

  cookieJar.clear();
  await truncateAll(db.$client as Pool);
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  const { db } = await import('@/libs/db');

  await (db.$client as Pool).end();
});
