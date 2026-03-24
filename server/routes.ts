import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { insertUserRatingSchema } from "@shared/schema";

export function registerRoutes(server: Server, app: Express) {
  app.get("/api/ratings", (_req, res) => {
    const ratings = storage.getAllRatings();
    res.json(ratings);
  });

  app.post("/api/ratings", (req, res) => {
    const parsed = insertUserRatingSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.message });
    }
    const rating = storage.upsertRating(parsed.data);
    res.json(rating);
  });

  app.delete("/api/ratings/:animeRank", (req, res) => {
    const animeRank = parseInt(req.params.animeRank, 10);
    if (isNaN(animeRank)) {
      return res.status(400).json({ error: "Invalid anime rank" });
    }
    storage.deleteRating(animeRank);
    res.json({ success: true });
  });
}
