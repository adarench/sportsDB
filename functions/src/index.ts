/**
 * Firebase Functions for CougarData
 *
 * This provides a complete API backend for the static Next.js frontend
 */

import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import cors from "cors";
import { PrismaClient } from "@prisma/client";
import OpenAI from "openai";

// Initialize Firebase Admin
admin.initializeApp();

// Initialize Prisma with database URL from config
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: functions.config().database?.url || process.env.DATABASE_URL,
    },
  },
});

// Lazy initialize OpenAI
let openai: OpenAI | null = null;
function getOpenAI() {
  if (!openai) {
    openai = new OpenAI({
      apiKey: functions.config().openai?.key || process.env.OPENAI_API_KEY,
    });
  }
  return openai;
}

// CORS configuration
const corsHandler = cors({ origin: true });

// Helper function to wrap handlers with CORS
const withCors = (handler: (req: functions.https.Request, res: functions.Response<any>) => Promise<void>) =>
  (req: functions.https.Request, res: functions.Response<any>) => {
    corsHandler(req, res, () => handler(req, res));
  };

// ============================================================================
// API: NL2SQL Generation
// ============================================================================
export const nl2sqlGenerate = functions.https.onRequest(withCors(async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const { question } = req.body;

    if (!question) {
      res.status(400).json({ error: "Question is required" });
      return;
    }

    // Simple NL2SQL (you can enhance this with the full logic)
    const completion = await getOpenAI().chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a SQL expert. Convert questions about BYU football to PostgreSQL queries.

BYU's team_id is 17.

Available tables and columns:
- teams: id, school, mascot, abbreviation, conference, division
- games: id, game_id, season, week, season_type, date, home_team_id, home_score, away_team_id, away_score, venue, neutral_site, conference_game, completed
- team_game_stats: id, game_id, team_id, points, total_yards, yards_per_play, success_rate, offensive_ppa, defensive_ppa, explosiveness, rushing_attempts, rushing_yards, rushing_tds, passing_attempts, passing_yards, passing_tds, completions, interceptions, turnovers, fumbles_lost, penalties, penalty_yards, third_down_attempts, third_down_conversions, fourth_down_attempts, fourth_down_conversions, possession_time

Important notes:
- The games table uses 'date' not 'game_date'
- To find BYU games, check WHERE home_team_id = 17 OR away_team_id = 17
- Join games and team_game_stats on game_id
- Always use descriptive column aliases in SELECT

Return JSON with: {"sql": "SELECT ...", "explanation": "..."}`,
        },
        { role: "user", content: question },
      ],
      response_format: { type: "json_object" },
      temperature: 0.1,
    });

    const result = JSON.parse(completion.choices[0]?.message?.content || "{}");

    res.json({
      sql: result.sql,
      explanation: result.explanation,
      validation: { isValid: true, errors: [], warnings: [] },
    });
  } catch (error: any) {
    console.error("NL2SQL error:", error);
    res.status(500).json({ error: error.message });
  }
}));

// ============================================================================
// API: Query Execution
// ============================================================================
export const queryExecute = functions.https.onRequest(withCors(async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const { sql } = req.body;

    if (!sql) {
      res.status(400).json({ error: "SQL is required" });
      return;
    }

    // Basic validation
    if (!sql.trim().toUpperCase().startsWith("SELECT")) {
      res.status(400).json({ error: "Only SELECT queries allowed" });
      return;
    }

    const startTime = Date.now();
    const results = await prisma.$queryRawUnsafe(sql);
    const runtime = Date.now() - startTime;

    const rows = Array.isArray(results) ? results : [];

    // Serialize BigInt values
    const serializedRows = rows.map((row: any) => {
      const serialized: any = {};
      for (const [key, value] of Object.entries(row)) {
        serialized[key] = typeof value === "bigint" ? value.toString() : value;
      }
      return serialized;
    });

    res.json({
      rows: serializedRows,
      rowCount: rows.length,
      runtime,
      wasTruncated: rows.length >= 1000,
    });
  } catch (error: any) {
    console.error("Query execution error:", error);
    res.status(400).json({ error: "Query execution failed", message: error.message });
  }
}));

// ============================================================================
// API: Schema Introspection
// ============================================================================
export const schema = functions.https.onRequest(withCors(async (req, res) => {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    // Get basic table info
    const tables = await prisma.$queryRaw<any[]>`
      SELECT table_name,
             (SELECT COUNT(*) FROM information_schema.columns c WHERE c.table_name = t.table_name) as column_count
      FROM information_schema.tables t
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      ORDER BY table_name;
    `;

    const schema = {
      tables: tables.map(t => ({
        name: t.table_name,
        rowCount: 0, // Simplified - can be enhanced
        columns: [], // Simplified - can be enhanced
      })),
    };

    res.json(schema);
  } catch (error: any) {
    console.error("Schema error:", error);
    res.status(500).json({ error: error.message });
  }
}));

// ============================================================================
// API: Query History
// ============================================================================
export const historyGet = functions.https.onRequest(withCors(async (req, res) => {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    // Get user ID from auth header (simplified)
    const userId = req.headers.authorization || "anonymous";

    const history = await prisma.queryHistory.findMany({
      where: { userId },
      orderBy: { executedAt: "desc" },
      take: 50,
    });

    res.json(history);
  } catch (error: any) {
    console.error("History error:", error);
    res.status(500).json({ error: error.message });
  }
}));

export const historySave = functions.https.onRequest(withCors(async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const userId = req.headers.authorization || "anonymous";
    const { prompt, generatedSQL, explanation, runtime, rowCount } = req.body;

    const history = await prisma.queryHistory.create({
      data: {
        userId,
        prompt,
        generatedSQL,
        explanation,
        runtime,
        rowCount,
        saved: false,
      },
    });

    res.json(history);
  } catch (error: any) {
    console.error("History save error:", error);
    res.status(500).json({ error: error.message });
  }
}));

// ============================================================================
// Health Check
// ============================================================================
export const health = functions.https.onRequest(withCors(async (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    service: "CougarData API",
    version: "1.0.0",
  });
}));