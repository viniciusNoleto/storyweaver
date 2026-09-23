import { integer, pgTable, serial, timestamp } from 'drizzle-orm/pg-core';
import { tables } from './tables';

export const tableZones = pgTable('table_zones', {
  id: serial('id').primaryKey(),
  table_id: integer('table_id').notNull().references(() => tables.id),
  position: integer('position').notNull(),
  created_at: timestamp('created_at'),
});
