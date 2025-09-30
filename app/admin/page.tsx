'use client';

import { useQuery } from '@tanstack/react-query';
import { Shield, Users, Activity, Clock } from 'lucide-react';
import Link from 'next/link';

export default function AdminDashboard() {
  const { data: auditData, isLoading: auditLoading } = useQuery({
    queryKey: ['admin-audit'],
    queryFn: async () => {
      const response = await fetch('/api/admin/audit');
      if (!response.ok) throw new Error('Failed to fetch audit logs');
      return response.json();
    },
  });

  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const response = await fetch('/api/admin/users');
      if (!response.ok) throw new Error('Failed to fetch users');
      return response.json();
    },
  });

  if (auditLoading || usersLoading) {
    return (
      <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-byu-navy border-b border-gray-800">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/" className="hover:opacity-80">
                <h1 className="text-2xl font-bold">CougarData</h1>
              </Link>
              <Shield className="w-5 h-5 text-yellow-400" />
              <span className="text-sm text-gray-300">Admin Dashboard</span>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-gray-800 border border-gray-700 rounded-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <Activity className="w-5 h-5 text-byu-royal" />
              <h3 className="text-sm font-medium text-gray-400">Total Queries</h3>
            </div>
            <p className="text-3xl font-bold text-white">
              {auditData?.stats.totalQueries || 0}
            </p>
          </div>

          <div className="bg-gray-800 border border-gray-700 rounded-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <Clock className="w-5 h-5 text-green-500" />
              <h3 className="text-sm font-medium text-gray-400">Avg Runtime</h3>
            </div>
            <p className="text-3xl font-bold text-white">
              {Math.round(auditData?.stats.avgRuntime || 0)}ms
            </p>
          </div>

          <div className="bg-gray-800 border border-gray-700 rounded-lg p-6">
            <div className="flex items-center gap-3 mb-2">
              <Users className="w-5 h-5 text-purple-500" />
              <h3 className="text-sm font-medium text-gray-400">Active Users</h3>
            </div>
            <p className="text-3xl font-bold text-white">
              {usersData?.userQueryCounts?.length || 0}
            </p>
          </div>
        </div>

        {/* Recent Queries */}
        <div className="bg-gray-800 border border-gray-700 rounded-lg overflow-hidden mb-8">
          <div className="p-4 border-b border-gray-700">
            <h2 className="text-lg font-semibold">Recent Queries</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-750">
                <tr>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">
                    User ID
                  </th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">
                    Prompt
                  </th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">
                    Executed At
                  </th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">
                    Runtime
                  </th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">
                    Rows
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {auditData?.logs.map((log: any) => (
                  <tr key={log.id} className="hover:bg-gray-750">
                    <td className="px-4 py-3 text-gray-300 font-mono text-xs">
                      {log.userId.slice(0, 8)}...
                    </td>
                    <td className="px-4 py-3 text-gray-200 max-w-md truncate">
                      {log.prompt}
                    </td>
                    <td className="px-4 py-3 text-gray-400">
                      {new Date(log.executedAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-gray-400">
                      {log.runtime}ms
                    </td>
                    <td className="px-4 py-3 text-gray-400">{log.rowCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* User Rate Limits */}
        <div className="bg-gray-800 border border-gray-700 rounded-lg overflow-hidden">
          <div className="p-4 border-b border-gray-700">
            <h2 className="text-lg font-semibold">User Rate Limits</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-750">
                <tr>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">
                    User ID
                  </th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">
                    Generations
                  </th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">
                    Queries
                  </th>
                  <th className="px-4 py-3 text-left text-gray-400 font-medium">
                    Resets At
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {usersData?.rateLimits.map((limit: any) => (
                  <tr key={limit.id} className="hover:bg-gray-750">
                    <td className="px-4 py-3 text-gray-300 font-mono text-xs">
                      {limit.userId.slice(0, 8)}...
                    </td>
                    <td className="px-4 py-3 text-gray-400">
                      {limit.generationCount} / 30
                    </td>
                    <td className="px-4 py-3 text-gray-400">
                      {limit.queryCount} / 60
                    </td>
                    <td className="px-4 py-3 text-gray-400">
                      {new Date(limit.resetAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}