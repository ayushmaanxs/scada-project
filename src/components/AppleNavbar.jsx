import React from 'react';
import { Zap, GitMerge, RotateCcw, UploadCloud, Filter, FileSpreadsheet } from 'lucide-react';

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
    { id: 'management', label: 'Upload & Merge', mobileLabel: 'Merge', count: filesCount, icon: UploadCloud },
    { id: 'filter', label: 'Sort & Filter', mobileLabel: 'Filter', count: null, icon: Filter },
    { id: 'history', label: 'Merged Files', mobileLabel: 'Files', count: mergedCount, icon: FileSpreadsheet },
  ];

  return (
    <header className="sticky top-0 z-50 apple-glass border-b border-[#d2d2d7]/80 select-none">
      <div className="max-w-[1200px] mx-auto px-3 sm:px-6">
        {/* Top Row: Height 48px */}
        <div className="h-[48px] flex items-center justify-between">
          {/* Brand Logo & Name */}
          <div className="flex items-center space-x-2 sm:space-x-2.5 min-w-0">
            <div className="w-6 h-6 rounded-full bg-[#1d1d1f] text-white flex items-center justify-center flex-shrink-0">
              <Zap className="w-3.5 h-3.5 fill-current text-white" />
            </div>
            <div className="flex items-baseline space-x-1.5 sm:space-x-2 min-w-0">
              <span className="text-[13px] sm:text-[14px] font-semibold tracking-tight text-[#1d1d1f] truncate">
                <span className="inline sm:hidden">SCADA</span>
                <span className="hidden sm:inline">SCADA Report Manager</span>
              </span>
              <span className="hidden lg:inline text-[11px] text-[#86868b] font-medium">
                SBPDCL PESU Patna
              </span>
            </div>
          </div>

          {/* Desktop Segmented Tab Control (Hidden on mobile) */}
          <nav className="hidden sm:flex items-center p-1 bg-[#e5e5ea] rounded-apple-pill">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 sm:px-4 py-1 text-[12px] font-medium rounded-apple-pill transition-all ${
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
          <div className="flex items-center space-x-1.5 sm:space-x-2.5 flex-shrink-0">
            {filesCount > 0 && (
              <button
                type="button"
                onClick={onResetSession}
                className="inline-flex items-center space-x-1 text-[12px] text-[#86868b] hover:text-[#ff3b30] transition-colors p-1.5 sm:px-2 sm:py-1 rounded-apple-pill"
                title="Reset loaded workbooks"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset</span>
              </button>
            )}

            {filesCount > 0 && (
              <button
                type="button"
                disabled={isMerging}
                onClick={onQuickMerge}
                className="inline-flex items-center space-x-1 px-3 py-1.5 sm:px-3.5 sm:py-1 text-[12px] font-medium text-white bg-[#0071e3] hover:bg-[#0077ed] rounded-apple-pill transition-all active:scale-[0.98] shadow-xs disabled:opacity-50"
              >
                <GitMerge className="w-3.5 h-3.5 stroke-[2]" />
                <span className="hidden sm:inline">Merge All ({filesCount})</span>
                <span className="inline sm:hidden">Merge ({filesCount})</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Full-Width Segmented Tab Bar (Visible on mobile only) */}
        <div className="sm:hidden pb-2.5 pt-0.5">
          <nav className="grid grid-cols-3 p-1 bg-[#e5e5ea] rounded-apple-pill">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-center space-x-1 py-1.5 text-[12px] font-medium rounded-apple-pill transition-all ${
                    isActive
                      ? 'bg-white text-[#1d1d1f] shadow-xs'
                      : 'text-[#6e6e73]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 flex-shrink-0" />
                  <span className="truncate">{tab.mobileLabel}</span>
                  {tab.count !== null && tab.count > 0 && (
                    <span
                      className={`ml-1 px-1.5 py-0.2 rounded-full text-[9px] font-semibold ${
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
        </div>
      </div>
    </header>
  );
}
