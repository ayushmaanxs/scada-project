import React from 'react';
import { Zap, GitMerge, RotateCcw } from 'lucide-react';

export default function AppleNavbar({
  activeTab,
  setActiveTab,
  filesCount = 0,
  mergedCount = 0,
  onResetSession,
  onQuickMerge,
  isMerging = false,
}) {
  const tabs = [
    { id: 'management', label: 'Upload & Merge', count: filesCount },
    { id: 'filter', label: 'Sort & Filter', count: null },
    { id: 'history', label: 'Merged Files', count: mergedCount },
  ];

  return (
    <header className="sticky top-0 z-50 h-[48px] apple-glass border-b border-[#d2d2d7]/80 select-none">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
        {/* Brand Name & Authority */}
        <div className="flex items-center space-x-2.5">
          <div className="w-6 h-6 rounded-full bg-[#1d1d1f] text-white flex items-center justify-center flex-shrink-0">
            <Zap className="w-3.5 h-3.5 fill-current text-white" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-[14px] font-semibold tracking-tight text-[#1d1d1f]">
              SCADA Report Manager
            </span>
            <span className="hidden lg:inline text-[11px] text-[#86868b] font-medium">
              SBPDCL PESU Patna
            </span>
          </div>
        </div>

        {/* Center iOS Segmented Tab Control */}
        <nav className="flex items-center p-1 bg-[#e5e5ea] rounded-apple-pill">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 sm:px-4 py-1 text-[12px] font-medium rounded-apple-pill transition-all ${
                  isActive
                    ? 'bg-white text-[#1d1d1f] shadow-xs'
                    : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== null && tab.count > 0 && (
                  <span
                    className={`ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] font-semibold ${
                      isActive ? 'bg-[#1d1d1f] text-white' : 'bg-[#d2d2d7] text-[#1d1d1f]'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Action Bar */}
        <div className="flex items-center space-x-2.5">
          {filesCount > 0 && (
            <button
              type="button"
              onClick={onResetSession}
              className="hidden sm:inline-flex items-center space-x-1 text-[12px] text-[#86868b] hover:text-[#ff3b30] transition-colors px-2 py-1"
              title="Reset loaded workbooks"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}

          {filesCount > 0 && (
            <button
              type="button"
              disabled={isMerging}
              onClick={onQuickMerge}
              className="inline-flex items-center space-x-1.5 px-3.5 py-1 text-[12px] font-medium text-white bg-[#0071e3] hover:bg-[#0077ed] rounded-apple-pill transition-all active:scale-[0.98] shadow-xs disabled:opacity-50"
            >
              <GitMerge className="w-3.5 h-3.5 stroke-[2]" />
              <span>Merge All ({filesCount})</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
