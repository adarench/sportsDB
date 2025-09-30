/**
 * SQL Safety Layer
 *
 * Validates and sanitizes SQL queries to prevent malicious operations.
 */

// Disallowed SQL keywords that could modify data or schema
const DISALLOWED_KEYWORDS = [
  'INSERT', 'UPDATE', 'DELETE', 'DROP', 'CREATE', 'ALTER', 'TRUNCATE',
  'GRANT', 'REVOKE', 'EXEC', 'EXECUTE', 'CALL',
  'PRAGMA', 'SHOW', 'SET', 'USE',
];

// Regex to detect multi-statements (semicolon followed by more SQL)
const MULTI_STATEMENT_REGEX = /;\s*\w/;

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Validates a SQL query for safety
 */
export function validateSQL(sql: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check for empty query
  if (!sql || sql.trim().length === 0) {
    errors.push('Query cannot be empty');
    return { isValid: false, errors, warnings };
  }

  const upperSQL = sql.toUpperCase();

  // Check for disallowed keywords
  for (const keyword of DISALLOWED_KEYWORDS) {
    const regex = new RegExp(`\\b${keyword}\\b`, 'i');
    if (regex.test(sql)) {
      errors.push(`Disallowed keyword: ${keyword}`);
    }
  }

  // Check for multi-statements
  if (MULTI_STATEMENT_REGEX.test(sql)) {
    errors.push('Multi-statement queries are not allowed');
  }

  // Must start with SELECT
  if (!upperSQL.trim().startsWith('SELECT') && !upperSQL.trim().startsWith('WITH')) {
    errors.push('Only SELECT queries are allowed (or WITH ... SELECT)');
  }

  // Check for comments that could hide malicious code
  if (sql.includes('/*') || sql.includes('--')) {
    warnings.push('Query contains SQL comments');
  }

  // Warn about missing LIMIT
  if (!upperSQL.includes('LIMIT')) {
    warnings.push('Consider adding LIMIT to prevent large result sets');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Sanitizes a SQL query by adding safety constraints
 */
export function sanitizeSQL(sql: string, maxRows: number = 1000): string {
  let sanitized = sql.trim();

  // Remove trailing semicolon if present
  if (sanitized.endsWith(';')) {
    sanitized = sanitized.slice(0, -1);
  }

  // Add LIMIT if not present
  const upperSQL = sanitized.toUpperCase();
  if (!upperSQL.includes('LIMIT')) {
    sanitized += ` LIMIT ${maxRows}`;
  }

  return sanitized;
}

/**
 * Executes a pre-flight EXPLAIN to estimate query cost
 */
export async function checkQueryPerformance(
  sql: string,
  executeFn: (sql: string) => Promise<any>
): Promise<{
  isExpensive: boolean;
  estimatedRows: number;
  planningTime: number;
}> {
  try {
    const explainSQL = `EXPLAIN (FORMAT JSON) ${sql}`;
    const result = await executeFn(explainSQL);

    const plan = result[0]?.['QUERY PLAN']?.[0];
    const estimatedRows = plan?.['Plan']?.['Plan Rows'] || 0;
    const planningTime = plan?.['Planning Time'] || 0;

    // Consider expensive if > 10k rows or planning time > 100ms
    const isExpensive = estimatedRows > 10000 || planningTime > 100;

    return {
      isExpensive,
      estimatedRows,
      planningTime,
    };
  } catch (error) {
    // If EXPLAIN fails, consider it potentially expensive
    return {
      isExpensive: true,
      estimatedRows: -1,
      planningTime: -1,
    };
  }
}