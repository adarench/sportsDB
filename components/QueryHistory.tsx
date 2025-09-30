'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { History, Star, Trash2, Copy, Share2 } from 'lucide-react';
import { useState } from 'react';
import clsx from 'clsx';

interface QueryHistoryItem {
  id: string;
  prompt: string;
  generatedSQL: string;
  explanation: string | null;
  executedAt: Date;
  runtime: number | null;
  rowCount: number | null;
  saved: boolean;
  name: string | null;
}

interface Props {
  onSelectQuery: (item: QueryHistoryItem) => void;
}

export function QueryHistory({ onSelectQuery }: Props) {
  const [showHistory, setShowHistory] = useState(false);
  const queryClient = useQueryClient();

  const { data: history, isLoading } = useQuery<QueryHistoryItem[]>({
    queryKey: ['history'],
    queryFn: async () => {
      const response = await fetch('/api/history');
      if (!response.ok) {
        if (response.status === 401) {
          return []; // User not authenticated
        }
        throw new Error('Failed to fetch history');
      }
      return response.json();
    },
  });

  const saveMutation = useMutation({
    mutationFn: async ({ id, saved }: { id: string; saved: boolean }) => {
      const response = await fetch(`/api/history/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ saved }),
      });
      if (!response.ok) throw new Error('Failed to save query');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['history'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/history/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete query');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['history'] });
    },
  });

  const handleShare = (item: QueryHistoryItem) => {
    const url = new URL(window.location.href);
    url.searchParams.set('q', item.prompt);
    navigator.clipboard.writeText(url.toString());
    alert('Link copied to clipboard!');
  };

  if (!history || history.length === 0) {
    return null;
  }

  return (
    <div className="relative">
      <button
        onClick={() => setShowHistory(!showHistory)}
        className="flex items-center gap-2 px-3 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
      >
        <History className="w-4 h-4" />
        <span className="text-sm">History</span>
        {history.filter(h => h.saved).length > 0 && (
          <span className="px-2 py-0.5 bg-byu-royal rounded-full text-xs">
            {history.filter(h => h.saved).length}
          </span>
        )}
      </button>

      {showHistory && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setShowHistory(false)}
          />
          <div className="absolute right-0 mt-2 w-96 max-h-[500px] overflow-y-auto bg-gray-800 border border-gray-700 rounded-lg shadow-lg z-20">
            <div className="p-3 border-b border-gray-700">
              <h3 className="font-medium text-gray-200">Query History</h3>
            </div>

            {isLoading && (
              <div className="p-4 text-center text-gray-400">Loading...</div>
            )}

            {history && history.length === 0 && (
              <div className="p-4 text-center text-gray-400">
                No queries yet
              </div>
            )}

            <div className="divide-y divide-gray-700">
              {history?.map((item) => (
                <div
                  key={item.id}
                  className="p-3 hover:bg-gray-750 cursor-pointer group"
                >
                  <div onClick={() => onSelectQuery(item)}>
                    <p className="text-sm text-gray-200 line-clamp-2 mb-1">
                      {item.name || item.prompt}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <span>
                        {new Date(item.executedAt).toLocaleDateString()}
                      </span>
                      {item.runtime && <span>• {item.runtime}ms</span>}
                      {item.rowCount !== null && (
                        <span>• {item.rowCount} rows</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        saveMutation.mutate({
                          id: item.id,
                          saved: !item.saved,
                        });
                      }}
                      className={clsx(
                        'p-1 rounded hover:bg-gray-700',
                        item.saved ? 'text-yellow-400' : 'text-gray-400'
                      )}
                      title={item.saved ? 'Unsave' : 'Save'}
                    >
                      <Star className="w-3 h-3" fill={item.saved ? 'currentColor' : 'none'} />
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectQuery(item);
                      }}
                      className="p-1 rounded hover:bg-gray-700 text-gray-400"
                      title="Fork"
                    >
                      <Copy className="w-3 h-3" />
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleShare(item);
                      }}
                      className="p-1 rounded hover:bg-gray-700 text-gray-400"
                      title="Share"
                    >
                      <Share2 className="w-3 h-3" />
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (
                          confirm('Are you sure you want to delete this query?')
                        ) {
                          deleteMutation.mutate(item.id);
                        }
                      }}
                      className="p-1 rounded hover:bg-gray-700 text-red-400"
                      title="Delete"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}