'use client';

import { User } from 'lucide-react';

export function UserMenu() {
  // Temporarily disabled for static build
  // TODO: Re-enable Stack Auth after Firebase deployment
  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-gray-800 rounded-lg">
      <User className="w-4 h-4" />
      <span className="text-sm">Guest</span>
    </div>
  );
}