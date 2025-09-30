-- CreateTable
CREATE TABLE "public"."teams" (
    "id" SERIAL NOT NULL,
    "team_id" INTEGER NOT NULL,
    "school" TEXT NOT NULL,
    "conference" TEXT,
    "mascot" TEXT,
    "color" TEXT,
    "alt_color" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "teams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."games" (
    "id" SERIAL NOT NULL,
    "game_id" INTEGER NOT NULL,
    "season" INTEGER NOT NULL,
    "week" INTEGER NOT NULL,
    "season_type" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "home_team_id" INTEGER NOT NULL,
    "home_score" INTEGER,
    "away_team_id" INTEGER NOT NULL,
    "away_score" INTEGER,
    "venue" TEXT,
    "neutral_site" BOOLEAN NOT NULL DEFAULT false,
    "conference_game" BOOLEAN NOT NULL DEFAULT false,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "games_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."team_game_stats" (
    "id" SERIAL NOT NULL,
    "game_id" INTEGER NOT NULL,
    "team_id" INTEGER NOT NULL,
    "points" INTEGER,
    "total_yards" INTEGER,
    "yards_per_play" DOUBLE PRECISION,
    "success_rate" DOUBLE PRECISION,
    "offensive_ppa" DOUBLE PRECISION,
    "defensive_ppa" DOUBLE PRECISION,
    "explosiveness" DOUBLE PRECISION,
    "rushing_attempts" INTEGER,
    "rushing_yards" INTEGER,
    "rushing_tds" INTEGER,
    "passing_attempts" INTEGER,
    "passing_yards" INTEGER,
    "passing_tds" INTEGER,
    "completions" INTEGER,
    "interceptions" INTEGER,
    "turnovers" INTEGER,
    "fumbles_lost" INTEGER,
    "penalties" INTEGER,
    "penalty_yards" INTEGER,
    "third_down_attempts" INTEGER,
    "third_down_conversions" INTEGER,
    "fourth_down_attempts" INTEGER,
    "fourth_down_conversions" INTEGER,
    "possession_time" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "team_game_stats_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."query_history" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "generated_sql" TEXT NOT NULL,
    "explanation" TEXT,
    "executed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "runtime" INTEGER,
    "row_count" INTEGER,
    "saved" BOOLEAN NOT NULL DEFAULT false,
    "name" TEXT,

    CONSTRAINT "query_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."user_rate_limits" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "generation_count" INTEGER NOT NULL DEFAULT 0,
    "query_count" INTEGER NOT NULL DEFAULT 0,
    "reset_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_rate_limits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "teams_team_id_key" ON "public"."teams"("team_id");

-- CreateIndex
CREATE INDEX "teams_school_idx" ON "public"."teams"("school");

-- CreateIndex
CREATE UNIQUE INDEX "games_game_id_key" ON "public"."games"("game_id");

-- CreateIndex
CREATE INDEX "games_season_week_idx" ON "public"."games"("season", "week");

-- CreateIndex
CREATE INDEX "games_date_idx" ON "public"."games"("date");

-- CreateIndex
CREATE INDEX "games_home_team_id_idx" ON "public"."games"("home_team_id");

-- CreateIndex
CREATE INDEX "games_away_team_id_idx" ON "public"."games"("away_team_id");

-- CreateIndex
CREATE INDEX "team_game_stats_team_id_idx" ON "public"."team_game_stats"("team_id");

-- CreateIndex
CREATE UNIQUE INDEX "team_game_stats_game_id_team_id_key" ON "public"."team_game_stats"("game_id", "team_id");

-- CreateIndex
CREATE INDEX "query_history_user_id_executed_at_idx" ON "public"."query_history"("user_id", "executed_at");

-- CreateIndex
CREATE INDEX "query_history_saved_idx" ON "public"."query_history"("saved");

-- CreateIndex
CREATE UNIQUE INDEX "user_rate_limits_user_id_key" ON "public"."user_rate_limits"("user_id");

-- AddForeignKey
ALTER TABLE "public"."games" ADD CONSTRAINT "games_home_team_id_fkey" FOREIGN KEY ("home_team_id") REFERENCES "public"."teams"("team_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."games" ADD CONSTRAINT "games_away_team_id_fkey" FOREIGN KEY ("away_team_id") REFERENCES "public"."teams"("team_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."team_game_stats" ADD CONSTRAINT "team_game_stats_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "public"."games"("game_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."team_game_stats" ADD CONSTRAINT "team_game_stats_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("team_id") ON DELETE RESTRICT ON UPDATE CASCADE;
