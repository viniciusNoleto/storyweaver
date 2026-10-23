import { prepareDatabase } from '../support/database';
import { E2E_DB_ENV } from '../support/test-env';

export default async function globalSetup() {
  await prepareDatabase(E2E_DB_ENV);
}
