import { QueryConsole } from '@/components/QueryConsole';
import { SchemaExplorer } from '@/components/SchemaExplorer';
import { UserMenu } from '@/components/UserMenu';
import { QueryHistory } from '@/components/QueryHistory';

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-byu-navy border-b border-gray-800">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">CougarData</h1>
              <p className="text-sm text-byu-tan">BYU Football Analytics Console</p>
            </div>
            <div className="flex items-center gap-4">
              <span className="px-3 py-1 bg-green-900/30 border border-green-700 rounded-full text-green-400 text-xs font-medium">
                DEV
              </span>
              <UserMenu />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex h-[calc(100vh-73px)]">
        {/* Left Sidebar - Schema Explorer */}
        <aside className="w-80 border-r border-gray-800 bg-gray-900 overflow-y-auto">
          <div className="p-4">
            <SchemaExplorer />
          </div>
        </aside>

        {/* Main Panel - Query Console */}
        <main className="flex-1 overflow-y-auto">
          <div className="container mx-auto px-6 py-6">
            <QueryConsole />
          </div>
        </main>
      </div>
    </div>
  );
}