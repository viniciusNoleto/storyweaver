// Postgres efêmero de teste — ver `docker-compose.test.yml` (`npm run test:db:up`).
export const TEST_POSTGRES_PORT = process.env.TEST_POSTGRES_PORT ?? '5499';

function dbEnv(database: string) {
  return {
    POSTGRES_HOST: process.env.TEST_POSTGRES_HOST ?? 'localhost',
    POSTGRES_PORT: TEST_POSTGRES_PORT,
    POSTGRES_USER: 'postgres',
    POSTGRES_PASSWORD: 'postgres',
    POSTGRES_DB: database,
  };
}

// Bancos separados para Vitest e Playwright, para as duas suítes poderem rodar ao
// mesmo tempo sem uma truncar os dados da outra.
export const INTEGRATION_DB_ENV = dbEnv('storyweaver_test');

export const E2E_DB_ENV = dbEnv('storyweaver_e2e');
