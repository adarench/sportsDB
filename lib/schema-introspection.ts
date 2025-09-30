/**
 * Database Schema Introspection
 *
 * Dynamically introspects the database schema to provide context to the LLM.
 */

import { prisma } from './prisma';

export interface ColumnInfo {
  name: string;
  type: string;
  nullable: boolean;
  isPrimaryKey: boolean;
  isForeignKey: boolean;
  comment?: string;
}

export interface TableInfo {
  name: string;
  columns: ColumnInfo[];
  rowCount: number;
  comment?: string;
}

export interface SchemaInfo {
  tables: TableInfo[];
}

/**
 * Get complete schema information for all tables
 */
export async function getSchemaInfo(): Promise<SchemaInfo> {
  // Query information_schema to get table and column metadata
  const tablesQuery = `
    SELECT
      t.table_name,
      obj_description((t.table_schema||'.'||t.table_name)::regclass) as table_comment
    FROM information_schema.tables t
    WHERE t.table_schema = 'public'
      AND t.table_type = 'BASE TABLE'
    ORDER BY t.table_name;
  `;

  const columnsQuery = `
    SELECT
      c.table_name,
      c.column_name,
      c.data_type,
      c.is_nullable,
      CASE WHEN pk.column_name IS NOT NULL THEN true ELSE false END as is_primary_key,
      CASE WHEN fk.column_name IS NOT NULL THEN true ELSE false END as is_foreign_key,
      col_description((c.table_schema||'.'||c.table_name)::regclass, c.ordinal_position) as column_comment
    FROM information_schema.columns c
    LEFT JOIN (
      SELECT ku.table_name, ku.column_name
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage ku
        ON tc.constraint_name = ku.constraint_name
      WHERE tc.constraint_type = 'PRIMARY KEY'
    ) pk ON c.table_name = pk.table_name AND c.column_name = pk.column_name
    LEFT JOIN (
      SELECT ku.table_name, ku.column_name
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage ku
        ON tc.constraint_name = ku.constraint_name
      WHERE tc.constraint_type = 'FOREIGN KEY'
    ) fk ON c.table_name = fk.table_name AND c.column_name = fk.column_name
    WHERE c.table_schema = 'public'
    ORDER BY c.table_name, c.ordinal_position;
  `;

  const [tablesResult, columnsResult] = await Promise.all([
    prisma.$queryRawUnsafe<any[]>(tablesQuery),
    prisma.$queryRawUnsafe<any[]>(columnsQuery),
  ]);

  // Build table info
  const tables: TableInfo[] = [];

  for (const tableRow of tablesResult) {
    const tableName = tableRow.table_name;

    // Get columns for this table
    const columns: ColumnInfo[] = columnsResult
      .filter(col => col.table_name === tableName)
      .map(col => ({
        name: col.column_name,
        type: col.data_type,
        nullable: col.is_nullable === 'YES',
        isPrimaryKey: col.is_primary_key,
        isForeignKey: col.is_foreign_key,
        comment: col.column_comment,
      }));

    // Get row count
    const countResult = await prisma.$queryRawUnsafe<any[]>(
      `SELECT COUNT(*) as count FROM "${tableName}"`
    );
    const rowCount = Number(countResult[0]?.count || 0);

    tables.push({
      name: tableName,
      columns,
      rowCount,
      comment: tableRow.table_comment,
    });
  }

  return { tables };
}

/**
 * Generate a formatted schema string for LLM context
 */
export function formatSchemaForLLM(schemaInfo: SchemaInfo): string {
  let output = '# Database Schema\n\n';

  for (const table of schemaInfo.tables) {
    output += `## ${table.name}\n`;
    if (table.comment) {
      output += `${table.comment}\n`;
    }
    output += `**Rows:** ${table.rowCount.toLocaleString()}\n\n`;

    output += '| Column | Type | Nullable | Keys | Comment |\n';
    output += '|--------|------|----------|------|----------|\n';

    for (const col of table.columns) {
      const keys = [];
      if (col.isPrimaryKey) keys.push('PK');
      if (col.isForeignKey) keys.push('FK');
      const keyStr = keys.length > 0 ? keys.join(', ') : '-';

      output += `| ${col.name} | ${col.type} | ${col.nullable ? 'Yes' : 'No'} | ${keyStr} | ${col.comment || '-'} |\n`;
    }

    output += '\n';
  }

  return output;
}

/**
 * Get BYU-specific schema description
 */
export function getBYUSchemaDescription(): string {
  return `
# BYU Football Database Schema

This database contains comprehensive statistics for BYU football games from 2020 to present.

## Key Tables:

### teams
Contains all FBS teams, including BYU and all opponents.
- **team_id**: External ID from College Football Data API
- **school**: Team name (e.g., "BYU", "Utah", "Oklahoma")
- **conference**: Conference affiliation (e.g., "Big 12", "Pac-12")

### games
Records of all BYU football games.
- **season**: Year (2020-2025)
- **week**: Week number within the season
- **season_type**: "regular" or "postseason"
- **home_team_id / away_team_id**: References teams.team_id
- **home_score / away_score**: Final scores
- **conference_game**: TRUE if a conference matchup

### team_game_stats
Detailed statistics for each team in each game (two rows per game).
- **offensive_ppa**: Predicted Points Added on offense (higher is better)
- **defensive_ppa**: Predicted Points Added on defense (more negative is better)
- **success_rate**: % of plays that achieve "success" (0.0-1.0)
- **explosiveness**: Big play rate
- **yards_per_play**: Average yards gained per play
- Plus standard stats: rushing/passing yards, TDs, turnovers, 3rd/4th down conversions

## Common Query Patterns:

**BYU's offensive stats for a specific season:**
\`\`\`sql
SELECT g.season, g.week, t.school as opponent, s.offensive_ppa, s.success_rate
FROM team_game_stats s
JOIN games g ON s.game_id = g.game_id
JOIN teams t ON (CASE WHEN g.home_team_id = 252 THEN g.away_team_id ELSE g.home_team_id END) = t.team_id
WHERE s.team_id = 252 AND g.season = 2025
ORDER BY g.week;
\`\`\`

**Home vs Away splits:**
\`\`\`sql
SELECT
  CASE WHEN g.home_team_id = 252 THEN 'Home' ELSE 'Away' END as location,
  AVG(s.offensive_ppa) as avg_ppa
FROM team_game_stats s
JOIN games g ON s.game_id = g.game_id
WHERE s.team_id = 252 AND g.season = 2025
GROUP BY CASE WHEN g.home_team_id = 252 THEN 'Home' ELSE 'Away' END;
\`\`\`

**Note:** BYU's team_id is 252.
`;
}