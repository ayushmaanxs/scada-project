import React from 'react';
import { UploadCloud, Layers, Filter, Trash2 } from 'lucide-react';

export default function Navigation({
  activeTab,
  setActiveTab,
  filesCount = 0,
  mergedCount = 0,
  onClearSession,
}) {
  const tabs = [
    {
      id: 'management',
      label: 'Report Management',
      icon: UploadCloud,
      badge: filesCount > 0 ? filesCount : null,
      description: 'Upload workbooks, validate dates, select worksheets and consolidate',
    },
    {
      id: 'merged',
      label: 'Merged Reports',
      icon: Layers,
      badge: mergedCount > 0 ? mergedCount : null,
      description: 'Download and inspect consolidated Excel workbooks',
    },
    {
      id: 'filter',
      label: 'Sort & Filter',
      icon: Filter,
      badge: null,
      description: 'Filter records across Feeder, PSS, Division, Type and export',
    },
  ];

  return (
    <nav className="bg-charcoal-900 border-b border-charcoal-800 shadow-md select-none sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between">
          {/* Main Navigation Tabs */}
          <div className="flex space-x-1 sm:space-x-2 overflow-x-auto py-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`group relative flex items-center space-x-2.5 px-4 py-3.5 text-sm font-medium tracking-wide transition-all whitespace-nowrap rounded-t ${
                    isActive
                      ? 'bg-charcoal-800 text-white border-b-2 border-mutedgreen-500 shadow-sm'
                      : 'text-graphite-300 hover:text-white hover:bg-charcoal-850/80 border-b-2 border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      isActive ? 'text-mutedgreen-400' : 'text-graphite-400 group-hover:text-graphite-200'
                    }`}
                  />
                  <span>{tab.label}</span>
                  {tab.badge !== null && (
                    <span
                      className={`ml-1 px-2 py-0.5 text-xs font-mono font-semibold rounded ${
                        isActive
                          ? 'bg-mutedgreen-900/60 text-mutedgreen-300 border border-mutedgreen-700/60'
                          : 'bg-charcoal-950 text-graphite-300 border border-charcoal-700'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick Action Controls in Navbar */}
          <div className="flex items-center space-x-2 py-2 md:py-0 border-t md:border-t-0 border-charcoal-800">
            {filesCount > 0 && onClearSession && (
              <button
                type="button"
                onClick={onClearSession}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-graphite-400 hover:text-red-300 text-xs font-medium rounded hover:bg-charcoal-800 border border-transparent hover:border-charcoal-700 transition-colors"
                title="Clear current files and start a fresh session"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Reset Workspace</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
