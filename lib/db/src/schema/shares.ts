import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const sharesTable = pgTable("shares", {
  id: text("id").primaryKey(),
  originalDataUrl: text("original_data_url").notNull(),
  enhancedDataUrl: text("enhanced_data_url").notNull(),
  mode: text("mode").notNull(),
  model: text("model").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  expiresAt: timestamp("expires_at"),
});

export const insertShareSchema = createInsertSchema(sharesTable).omit({
  createdAt: true,
});
export type InsertShare = z.infer<typeof insertShareSchema>;
export type Share = typeof sharesTable.$inferSelect;
