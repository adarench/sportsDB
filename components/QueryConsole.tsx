'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Loader2, Play, AlertCircle, RefreshCcw, Download } from 'lucide-react';
import clsx from 'clsx';

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

interface GenerateResponse {
  sql: string;
  explanation: string;
  validation: ValidationResult;
}

interface ExecuteResponse {
  rows: any[];
  rowCount: number;
  runtime: number;
  wasTruncated: boolean;
  sanitizedSQL?: string;
}

export function QueryConsole() {
  const [question, setQuestion] = useState('');
  const [generatedSQL, setGeneratedSQL] = useState('');
  const [explanation, setExplanation] = useState('');
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [results, setResults] = useState<any[] | null>(null);
  const [metadata, setMetadata] = useState<{
    rowCount: number;
    runtime: number;
    wasTruncated: boolean;
  } | null>(null);

  // Generate SQL mutation
  const generateMutation = useMutation({
    mutationFn: async (params: {
      question: string;
      previousSQL?: string;
      errors?: string[];
    }) => {
      const response = await fetch('/api/nl2sql/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to generate SQL');
      }

      return response.json() as Promise<GenerateResponse>;
    },
    onSuccess: (data) => {
      setGeneratedSQL(data.sql);
      setExplanation(data.explanation);
      setValidation(data.validation);
      setResults(null);
      setMetadata(null);
    },
  });

  // Execute SQL mutation
  const executeMutation = useMutation({
    mutationFn: async (sql: string) => {
      const response = await fetch('/api/query/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Query execution failed');
      }

      return response.json() as Promise<ExecuteResponse>;
    },
    onSuccess: async (data) => {
      setResults(data.rows);
      setMetadata({
        rowCount: data.rowCount,
        runtime: data.runtime,
        wasTruncated: data.wasTruncated,
      });

      // Save to history
      try {
        await fetch('/api/history', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: question,
            generatedSQL: generatedSQL,
            explanation,
            runtime: data.runtime,
            rowCount: data.rowCount,
          }),
        });
      } catch (e) {
        // Silently fail - history is not critical
        console.warn('Failed to save to history:', e);
      }
    },
  });

  const handleGenerate = () => {
    if (!question.trim()) return;
    generateMutation.mutate({ question });
  };

  const handleExecute = () => {
    if (!generatedSQL) return;
    executeMutation.mutate(generatedSQL);
  };

  const handleFixAndRetry = () => {
    if (!validation?.errors.length) return;
    generateMutation.mutate({
      question,
      previousSQL: generatedSQL,
      errors: validation.errors,
    });
  };

  const handleDownloadCSV = () => {
    if (!results || results.length === 0) return;

    // Create CSV content
    const headers = Object.keys(results[0]);
    const csvRows = [
      headers.join(','), // Header row
      ...results.map(row =>
        headers.map(header => {
          const value = row[header];
          // Escape commas and quotes
          if (value === null || value === undefined) return '';
          const stringValue = String(value);
          if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
            return `"${stringValue.replace(/"/g, '""')}"`;
          }
          return stringValue;
        }).join(',')
      ),
    ];

    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `byu-football-query-${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Question Input */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-200">
          Ask a question about BYU football
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleGenerate();
              }
            }}
            placeholder="Show BYU's offensive PPA for the first 3 games of 2025"
            className="flex-1 px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-byu-royal"
          />
          <button
            onClick={handleGenerate}
            disabled={!question.trim() || generateMutation.isPending}
            className="px-6 py-2 bg-byu-royal hover:bg-byu-blue disabled:bg-gray-700 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors flex items-center gap-2"
          >
            {generateMutation.isPending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating...
              </>
            ) : (
              'Generate SQL'
            )}
          </button>
        </div>
      </div>

      {/* Error Display */}
      {(generateMutation.isError || executeMutation.isError) && (
        <div className="p-4 bg-red-900/20 border border-red-700 rounded-lg">
          <div className="flex items-start gap-2 text-red-400">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Error</p>
              <p className="text-sm mt-1">
                {generateMutation.error?.message ||
                  executeMutation.error?.message}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SQL Display */}
      {generatedSQL && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-gray-200">
              Generated SQL
            </label>
            <div className="flex gap-2">
              {validation && !validation.isValid && (
                <button
                  onClick={handleFixAndRetry}
                  disabled={generateMutation.isPending}
                  className="px-3 py-1 text-sm bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-700 text-white rounded flex items-center gap-1"
                >
                  <RefreshCcw className="w-3 h-3" />
                  Fix and Retry
                </button>
              )}
              <button
                onClick={handleExecute}
                disabled={
                  !generatedSQL ||
                  executeMutation.isPending ||
                  (validation ? !validation.isValid : false)
                }
                className="px-4 py-1 text-sm bg-green-600 hover:bg-green-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white rounded flex items-center gap-1"
              >
                <Play className="w-3 h-3" />
                Execute
              </button>
            </div>
          </div>

          <pre className="p-4 bg-gray-900 border border-gray-700 rounded-lg text-green-400 text-sm overflow-x-auto">
            {generatedSQL}
          </pre>

          {/* Explanation */}
          <div className="p-3 bg-gray-800 border border-gray-700 rounded-lg text-gray-300 text-sm">
            <p className="font-medium text-gray-200 mb-1">Explanation:</p>
            <p>{explanation}</p>
          </div>

          {/* Validation Warnings/Errors */}
          {validation && (
            <>
              {validation.errors.length > 0 && (
                <div className="p-3 bg-red-900/20 border border-red-700 rounded-lg">
                  <p className="font-medium text-red-400 mb-1">Errors:</p>
                  <ul className="list-disc list-inside text-sm text-red-300 space-y-1">
                    {validation.errors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}
              {validation.warnings.length > 0 && (
                <div className="p-3 bg-yellow-900/20 border border-yellow-700 rounded-lg">
                  <p className="font-medium text-yellow-400 mb-1">Warnings:</p>
                  <ul className="list-disc list-inside text-sm text-yellow-300 space-y-1">
                    {validation.warnings.map((warn, i) => (
                      <li key={i}>{warn}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Results Display */}
      {executeMutation.isPending && (
        <div className="flex items-center justify-center p-8 bg-gray-800 border border-gray-700 rounded-lg">
          <Loader2 className="w-6 h-6 animate-spin text-byu-royal" />
          <span className="ml-2 text-gray-300">Executing query...</span>
        </div>
      )}

      {results && metadata && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-gray-200">
              Results
            </label>
            <div className="flex items-center gap-4">
              <button
                onClick={handleDownloadCSV}
                className="px-3 py-1 text-sm bg-byu-royal hover:bg-byu-blue text-white rounded flex items-center gap-1"
              >
                <Download className="w-3 h-3" />
                Download CSV
              </button>
              <div className="text-sm text-gray-400">
                {metadata.rowCount.toLocaleString()} rows • {metadata.runtime}ms
                {metadata.wasTruncated && (
                  <span className="ml-2 text-yellow-400">• Truncated</span>
                )}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto border border-gray-700 rounded-lg">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-800 text-gray-200">
                <tr>
                  {Object.keys(results[0] || {}).map((col) => (
                    <th key={col} className="px-4 py-2 font-medium">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-gray-900 divide-y divide-gray-700">
                {results.map((row, i) => (
                  <tr key={i} className="hover:bg-gray-800">
                    {Object.values(row).map((val: any, j) => (
                      <td key={j} className="px-4 py-2 text-gray-300">
                        {val === null
                          ? 'NULL'
                          : typeof val === 'number'
                          ? typeof val === 'number' &&
                            !Number.isInteger(val)
                            ? val.toFixed(3)
                            : val
                          : String(val)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}