'use client';

import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, Key, Link2, Loader2 } from 'lucide-react';
import { useState } from 'react';
import clsx from 'clsx';

interface ColumnInfo {
  name: string;
  type: string;
  nullable: boolean;
  isPrimaryKey: boolean;
  isForeignKey: boolean;
  comment?: string;
}

interface TableInfo {
  name: string;
  columns: ColumnInfo[];
  rowCount: number;
  comment?: string;
}

interface SchemaInfo {
  tables: TableInfo[];
}

export function SchemaExplorer() {
  const [expandedTables, setExpandedTables] = useState<Set<string>>(
    new Set(['games', 'teams', 'team_game_stats'])
  );

  const { data, isLoading, error } = useQuery<SchemaInfo>({
    queryKey: ['schema'],
    queryFn: async () => {
      const response = await fetch('/api/schema');
      if (!response.ok) {
        throw new Error('Failed to fetch schema');
      }
      return response.json();
    },
  });

  const toggleTable = (tableName: string) => {
    setExpandedTables((prev) => {
      const next = new Set(prev);
      if (next.has(tableName)) {
        next.delete(tableName);
      } else {
        next.add(tableName);
      }
      return next;
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin text-byu-royal" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-red-400 text-sm">
        Failed to load schema: {error.message}
      </div>
    );
  }

  if (!data) {
    return null;
  }

  return (
    <div className="space-y-1">
      <h3 className="text-sm font-semibold text-gray-200 mb-3 px-2">
        Database Schema
      </h3>

      {data.tables.map((table) => {
        const isExpanded = expandedTables.has(table.name);

        return (
          <div key={table.name} className="text-sm">
            <button
              onClick={() => toggleTable(table.name)}
              className="w-full flex items-center gap-2 px-2 py-1.5 hover:bg-gray-800 rounded text-left"
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4 flex-shrink-0 text-gray-400" />
              ) : (
                <ChevronRight className="w-4 h-4 flex-shrink-0 text-gray-400" />
              )}
              <span className="font-medium text-gray-200">{table.name}</span>
              <span className="text-xs text-gray-500 ml-auto">
                {table.rowCount.toLocaleString()}
              </span>
            </button>

            {isExpanded && (
              <div className="ml-6 mt-1 space-y-0.5">
                {table.columns.map((col) => (
                  <div
                    key={col.name}
                    className="flex items-center gap-2 px-2 py-1 text-gray-300 hover:bg-gray-800 rounded"
                    title={col.comment}
                  >
                    <span className="flex-1 font-mono text-xs">{col.name}</span>
                    <div className="flex items-center gap-1">
                      {col.isPrimaryKey && (
                        <span title="Primary Key"><Key className="w-3 h-3 text-yellow-500" /></span>
                      )}
                      {col.isForeignKey && (
                        <span title="Foreign Key"><Link2 className="w-3 h-3 text-blue-500" /></span>
                      )}
                      <span className="text-xs text-gray-500">{col.type}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}