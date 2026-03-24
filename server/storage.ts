import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { userRatings, type UserRating, type InsertUserRating } from "@shared/schema";
import { eq } from "drizzle-orm";

const sqlite = new Database("sqlite.db");
const db = drizzle(sqlite);

export interface IStorage {
  getAllRatings(): UserRating[];
  getRating(animeRank: number): UserRating | undefined;
  upsertRating(data: InsertUserRating): UserRating;
  deleteRating(animeRank: number): void;
}

export class DatabaseStorage implements IStorage {
  constructor() {
    sqlite.exec(`
      CREATE TABLE IF NOT EXISTS user_ratings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        anime_rank INTEGER NOT NULL UNIQUE,
        rating REAL NOT NULL
      )
    `);
  }

  getAllRatings(): UserRating[] {
    return db.select().from(userRatings).all();
  }

  getRating(animeRank: number): UserRating | undefined {
    return db.select().from(userRatings).where(eq(userRatings.animeRank, animeRank)).get();
  }

  upsertRating(data: InsertUserRating): UserRating {
    const existing = this.getRating(data.animeRank);
    if (existing) {
      db.update(userRatings)
        .set({ rating: data.rating })
        .where(eq(userRatings.animeRank, data.animeRank))
        .run();
      return db.select().from(userRatings).where(eq(userRatings.animeRank, data.animeRank)).get()!;
    }
    return db.insert(userRatings).values(data).returning().get();
  }

  deleteRating(animeRank: number): void {
    db.delete(userRatings).where(eq(userRatings.animeRank, animeRank)).run();
  }
}

export const storage = new DatabaseStorage();
