import React from 'react';
import { Layers, FileSpreadsheet, Database } from 'lucide-react';

export default function WorksheetTabs({
  worksheets = [],
  activeWorksheet,
  setActiveWorksheet,
  fileSources = [],
  activeFileSource,
  setActiveFileSource,
  mergedReports = [],
}) {
  return (
    <div className="bg-white rounded border border-graphite-250 shadow-subtle p-4 sm:p-5 space-y-4">
      {/* Top row: Data Source Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b border-graphite-200 gap-3">
        <div className="flex items-center space-x-2.5 flex-wrap">
          <Database className="w-4 h-4 text-mutedgreen-700" />
          <span className="text-xs sm:text-sm font-bold text-charcoal-900 uppercase tracking-wide">
            Data Source Scope:
          </span>
          <select
            value={activeFileSource}
            onChange={(e) => setActiveFileSource(e.target.value)}
            className="px-3 py-1.5 text-xs sm:text-sm border border-graphite-300 rounded font-mono text-charcoal-900 bg-surface-50 focus:outline-none focus:border-graphite-600 shadow-inner"
          >
            <option value="all">All Uploaded Files Combined</option>
            {mergedReports.length > 0 && (
              <optgroup label="Consolidated Merged Reports">
                {mergedReports.map((m) => (
                  <option key={m.id || m.workbookName || m.filename} value={m.id || m.workbookName || m.filename}>
                    {m.workbookName || m.filename}
                  </option>
                ))}
              </optgroup>
            )}
            {fileSources.length > 0 && (
              <optgroup label="Individual Daily Workbooks">
                {fileSources.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.filename} {f.reportDate ? `(${f.reportDate})` : ''}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>

        <span className="text-xs text-graphite-500 font-mono">
          Each worksheet schema preserves its original column headers
        </span>
      </div>

      {/* Worksheet Tab Buttons */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1">
        {worksheets.map((ws) => {
          const isActive = activeWorksheet === ws.name;
          return (
            <button
              key={ws.name}
              type="button"
              onClick={() => setActiveWorksheet(ws.name)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded border whitespace-nowrap font-mono transition-all flex items-center space-x-2 ${
                isActive
                  ? 'bg-charcoal-900 text-white border-charcoal-950 shadow-sm'
                  : 'bg-surface-50 text-graphite-700 border-graphite-250 hover:bg-surface-100 hover:text-charcoal-900'
              }`}
            >
              <FileSpreadsheet
                className={`w-4 h-4 ${isActive ? 'text-mutedgreen-400' : 'text-graphite-500'}`}
              />
              <span>{ws.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
