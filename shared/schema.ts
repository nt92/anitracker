import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const userRatings = sqliteTable("user_ratings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  animeRank: integer("anime_rank").notNull().unique(),
  rating: real("rating").notNull(),
});

export const insertUserRatingSchema = createInsertSchema(userRatings).omit({ id: true });
export type InsertUserRating = z.infer<typeof insertUserRatingSchema>;
export type UserRating = typeof userRatings.$inferSelect;
