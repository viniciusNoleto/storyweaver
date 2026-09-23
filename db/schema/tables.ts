import { pgTable, serial, timestamp, varchar } from 'drizzle-orm/pg-core';

export const tables = pgTable('tables', {
  id: serial('id').primaryKey(),
  code: varchar('code', { length: 8 }).notNull().unique(),
  master_key_hash: varchar('master_key_hash', { length: 64 }).notNull(),
  name: varchar('name', { length: 100 }),
  status: varchar('status', { length: 20 }).notNull().default('active'),
  created_at: timestamp('created_at'),
});

export const tablePublicColumns = {
  id: tables.id,
  code: tables.code,
  name: tables.name,
  status: tables.status,
  created_at: tables.created_at,
};
