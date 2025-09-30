/**
 * Natural Language to SQL Conversion
 *
 * Uses OpenAI to convert natural language queries to SQL.
 */

import OpenAI from 'openai';
import { getSchemaInfo, formatSchemaForLLM, getBYUSchemaDescription } from './schema-introspection';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface NL2SQLResult {
  sql: string;
  explanation: string;
}

/**
 * Few-shot examples for BYU football queries
 */
const FEW_SHOT_EXAMPLES = [
  {
    question: "Show BYU's offensive PPA for the first 3 games of 2025",
    sql: `SELECT
  g.week,
  g.date,
  CASE WHEN g.home_team_id = 252 THEN opp.school || ' (H)' ELSE opp.school || ' (A)' END as opponent,
  s.offensive_ppa,
  s.success_rate
FROM team_game_stats s
JOIN games g ON s.game_id = g.game_id
JOIN teams opp ON (CASE WHEN g.home_team_id = 252 THEN g.away_team_id ELSE g.home_team_id END) = opp.team_id
WHERE s.team_id = 252
  AND g.season = 2025
  AND g.week <= 3
ORDER BY g.week
LIMIT 3;`,
    explanation: "Queries team_game_stats for BYU (team_id = 252), joins with games to filter for 2025 season and first 3 weeks, and joins with teams to get opponent names. Shows offensive PPA and success rate for each game."
  },
  {
    question: "What is BYU's season-to-date offensive PPA and success rate for 2025?",
    sql: `SELECT
  COUNT(*) as games_played,
  AVG(s.offensive_ppa) as avg_offensive_ppa,
  AVG(s.success_rate) as avg_success_rate,
  SUM(CASE WHEN (g.home_team_id = 252 AND g.home_score > g.away_score)
             OR (g.away_team_id = 252 AND g.away_score > g.home_score)
        THEN 1 ELSE 0 END) as wins
FROM team_game_stats s
JOIN games g ON s.game_id = g.game_id
WHERE s.team_id = 252
  AND g.season = 2025
  AND g.completed = true;`,
    explanation: "Aggregates all 2025 completed games for BYU, calculating average offensive PPA, average success rate, total games played, and wins."
  },
  {
    question: "Compare BYU's home vs away performance in the first 3 games of 2025",
    sql: `SELECT
  CASE WHEN g.home_team_id = 252 THEN 'Home' ELSE 'Away' END as location,
  COUNT(*) as games,
  AVG(s.offensive_ppa) as avg_offensive_ppa,
  AVG(s.defensive_ppa) as avg_defensive_ppa,
  AVG(s.success_rate) as avg_success_rate
FROM team_game_stats s
JOIN games g ON s.game_id = g.game_id
WHERE s.team_id = 252
  AND g.season = 2025
  AND g.week <= 3
GROUP BY CASE WHEN g.home_team_id = 252 THEN 'Home' ELSE 'Away' END;`,
    explanation: "Groups BYU's first 3 games by home/away location and calculates average offensive PPA, defensive PPA, and success rate for each location."
  },
];

/**
 * Build the system prompt for the LLM
 */
async function buildSystemPrompt(): Promise<string> {
  const schemaInfo = await getSchemaInfo();
  const schemaDescription = formatSchemaForLLM(schemaInfo);
  const byuContext = getBYUSchemaDescription();

  return `You are a SQL expert helping analysts query a BYU football statistics database.

${byuContext}

${schemaDescription}

## Your Task:
1. Convert natural language questions into valid PostgreSQL SELECT queries
2. Provide a clear explanation of what the query does
3. Follow these rules:
   - ONLY generate SELECT queries (no INSERT, UPDATE, DELETE, etc.)
   - BYU's team_id is 252 - use this for filtering BYU-specific stats
   - Use table aliases for readability
   - Include appropriate JOINs to get human-readable names
   - Add ORDER BY for time-series data
   - Do NOT add LIMIT unless specifically requested
   - Use CASE statements to distinguish home vs away games
   - Do NOT use ROUND() function - return raw decimal values
   - If you need to round, cast to NUMERIC first: ROUND(value::NUMERIC, 3)

## Few-Shot Examples:

${FEW_SHOT_EXAMPLES.map(
  (ex, i) =>
    `### Example ${i + 1}:
**Question:** ${ex.question}
**SQL:**
\`\`\`sql
${ex.sql}
\`\`\`
**Explanation:** ${ex.explanation}
`
).join('\n')}

## Output Format:
Respond ONLY with valid JSON in this exact format:
{
  "sql": "SELECT ...",
  "explanation": "This query ..."
}

Do not include any other text, markdown formatting, or code blocks - just the raw JSON object.`;
}

/**
 * Convert a natural language question to SQL
 */
export async function nl2sql(
  question: string,
  model: string = 'gpt-4o-mini'
): Promise<NL2SQLResult> {
  const systemPrompt = await buildSystemPrompt();

  const completion = await openai.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: question },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.1, // Low temperature for consistency
  });

  const response = completion.choices[0]?.message?.content;
  if (!response) {
    throw new Error('No response from OpenAI');
  }

  try {
    const result = JSON.parse(response) as NL2SQLResult;

    if (!result.sql || !result.explanation) {
      throw new Error('Invalid response format from OpenAI');
    }

    return result;
  } catch (error) {
    throw new Error(`Failed to parse OpenAI response: ${error}`);
  }
}

/**
 * Regenerate SQL with error context (for "Fix and Retry")
 */
export async function nl2sqlWithErrors(
  question: string,
  previousSQL: string,
  errors: string[],
  model: string = 'gpt-4o-mini'
): Promise<NL2SQLResult> {
  const systemPrompt = await buildSystemPrompt();

  const userPrompt = `Original question: "${question}"

The previous SQL query had errors:
\`\`\`sql
${previousSQL}
\`\`\`

Errors:
${errors.map(e => `- ${e}`).join('\n')}

Please generate a corrected SQL query that fixes these errors.`;

  const completion = await openai.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.1,
  });

  const response = completion.choices[0]?.message?.content;
  if (!response) {
    throw new Error('No response from OpenAI');
  }

  try {
    const result = JSON.parse(response) as NL2SQLResult;

    if (!result.sql || !result.explanation) {
      throw new Error('Invalid response format from OpenAI');
    }

    return result;
  } catch (error) {
    throw new Error(`Failed to parse OpenAI response: ${error}`);
  }
}