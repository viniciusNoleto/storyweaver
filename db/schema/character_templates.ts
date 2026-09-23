import { boolean, integer, pgTable, serial, timestamp, varchar } from 'drizzle-orm/pg-core';

export const characterTemplates = pgTable('character_templates', {
  id: serial('id').primaryKey(),
  kind: varchar('kind', { length: 20 }).notNull(),
  name: varchar('name', { length: 100 }).notNull(),
  image_url: varchar('image_url', { length: 500 }),
  hp_max: integer('hp_max').notNull().default(1),
  has_mana: boolean('has_mana').notNull().default(false),
  mana_max: integer('mana_max').notNull().default(0),
  created_at: timestamp('created_at'),
});
