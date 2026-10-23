import { fileURLToPath } from 'node:url';
import { defineConfig, defineProject } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { INTEGRATION_DB_ENV } from './tests/support/test-env';

const root = fileURLToPath(new URL('./', import.meta.url));

// Mesmos aliases do tsconfig (`@/src/*` e `@/*` apontam para a raiz) + stub do
// `server-only`, que lança erro fora do bundler do Next.
const resolve = {
  alias: [
    { find: /^@\/src\//, replacement: root },
    { find: /^@\//, replacement: root },
    { find: /^server-only$/, replacement: `${root}tests/support/server-only.ts` },
  ],
};

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: [
        'app/api/**/*.ts',
        'components/**/*.{ts,tsx}',
        'libs/**/*.ts',
        'resources/**/*.{ts,tsx}',
        'shared/**/*.ts',
        'utils/**/*.ts',
      ],
      // Arquivos só de configuração/estilo, sem lógica — páginas (`app/**/page.tsx`)
      // são cobertas pelos testes E2E do Playwright (`tests/e2e`).
      exclude: [
        'libs/db.ts',
        'libs/fonts.ts',
        'libs/mantine-theme.ts',
        'libs/vilgard-colors.ts',
        'shared/constants/theme.ts',
        'shared/types/**',
        'components/form/types.ts',
        '**/models/{Character,CharacterTemplate,Table,TableZone}.ts',
      ],
      thresholds: {
        statements: 95,
        branches: 90,
        functions: 95,
        lines: 95,
      },
    },
    projects: [
      defineProject({
        resolve,
        test: {
          name: 'unit',
          environment: 'node',
          include: ['tests/unit/**/*.test.ts'],
        },
      }),
      defineProject({
        resolve,
        test: {
          name: 'integration',
          environment: 'node',
          include: ['tests/integration/**/*.test.ts'],
          env: INTEGRATION_DB_ENV,
          // Cada worker usa o próprio banco (`storyweaver_test_<VITEST_POOL_ID>`), então
          // os arquivos rodam em paralelo sem o TRUNCATE de um apagar os dados do outro.
          setupFiles: ['tests/support/integration-setup.ts'],
        },
      }),
      defineProject({
        resolve,
        plugins: [react()],
        test: {
          name: 'components',
          environment: 'jsdom',
          include: ['tests/components/**/*.test.{ts,tsx}'],
          setupFiles: ['tests/support/dom-setup.tsx'],
          css: false,
        },
      }),
    ],
  },
});
