import 'server-only';

import { createHash } from 'crypto';
import { eq } from 'drizzle-orm';
import { db } from './db';
import { tables } from '@/db/schema';
import { getMasterSessionToken } from './session';

export function hashMasterKey(masterKey: string): string {
  return createHash('sha256').update(masterKey).digest('hex');
}

export async function getCurrentMaster(tableCode: string, tableId: number): Promise<boolean> {
  const token = await getMasterSessionToken(tableCode);

  if (!token) return false;

  const [table] = await db
    .select({ master_key_hash: tables.master_key_hash })
    .from(tables)
    .where(eq(tables.id, tableId));

  if (!table) return false;

  return hashMasterKey(token) === table.master_key_hash;
}
