import React from 'react';
import { Layers, Zap, Clock, Database, FileText } from 'lucide-react';

export default function WorksheetSelector({
  worksheets = [],
  selectedSheets = [],
  onToggleSheet,
  onSelectAll,
  onSelectInterruptionOnly,
  onClearAll,
}) {
  const getIconForType = (type) => {
    switch (type) {
      case 'interruption':
        return <Zap className="w-4 h-4 text-mutedgreen-700 flex-shrink-0" />;
      case 'load':
        return <Clock className="w-4 h-4 text-charcoal-700 flex-shrink-0" />;
      case 'reference':
        return <Database className="w-4 h-4 text-graphite-600 flex-shrink-0" />;
      default:
        return <FileText className="w-4 h-4 text-graphite-500 flex-shrink-0" />;
    }
  };

  return (
    <div className="bg-white rounded border border-graphite-250 shadow-subtle p-5 sm:p-6">
      {/* Title & Quick Selectors */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 mb-4 border-b border-graphite-200 gap-2.5">
        <div>
          <h2 className="text-base font-bold text-charcoal-900 tracking-wide uppercase flex items-center space-x-2">
            <Layers className="w-4 h-4 text-mutedgreen-700" />
            <span>Worksheet Selection ({selectedSheets.length} of {worksheets.length} Selected)</span>
          </h2>
          <p className="text-xs sm:text-sm text-graphite-600 mt-1">
            Choose specific worksheets to include in the consolidated multi-sheet Excel report.
          </p>
        </div>

        {/* Quick Select Actions */}
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
          <button
            type="button"
            onClick={onSelectInterruptionOnly}
            className="px-3 py-1.5 bg-surface-100 hover:bg-surface-200 text-charcoal-800 font-semibold rounded border border-graphite-300 transition-colors"
          >
            Interruption Sheets (4)
          </button>
          <button
            type="button"
            onClick={onSelectAll}
            className="px-3 py-1.5 bg-surface-100 hover:bg-surface-200 text-charcoal-800 font-semibold rounded border border-graphite-300 transition-colors"
          >
            All Worksheets ({worksheets.length})
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="px-3 py-1.5 text-graphite-600 hover:text-charcoal-900 font-medium transition-colors"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Grid of Worksheets */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {worksheets.map((ws) => {
          const isSelected = selectedSheets.includes(ws.name);
          return (
            <label
              key={ws.name}
              className={`flex items-start space-x-3.5 p-3.5 rounded border cursor-pointer select-none transition-all ${
                isSelected
                  ? 'border-mutedgreen-600 bg-mutedgreen-50/60 shadow-subtle'
                  : 'border-graphite-200 bg-surface-50/70 hover:bg-surface-100'
              }`}
            >
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => onToggleSheet(ws.name)}
                className="mt-1 rounded border-graphite-300 text-mutedgreen-700 focus:ring-0 cursor-pointer w-4 h-4"
              />

              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex items-center space-x-2 flex-wrap">
                  {getIconForType(ws.type)}
                  <span className="font-bold text-sm text-charcoal-900 tracking-wide font-mono truncate">
                    {ws.name}
                  </span>
                  <span
                    className={`text-xs uppercase px-2 py-0.5 rounded font-mono font-semibold ${
                      ws.type === 'interruption'
                        ? 'bg-mutedgreen-100 text-mutedgreen-800 border border-mutedgreen-300'
                        : 'bg-surface-200 text-graphite-700 border border-graphite-300'
                    }`}
                  >
                    {ws.type}
                  </span>
                  {ws.isCustom && (
                    <span
                      className="text-xs uppercase px-1.5 py-0.5 rounded font-mono font-semibold bg-amber-50 text-amber-800 border border-amber-300"
                      title="Detected dynamically from an uploaded workbook"
                    >
                      Custom Sheet
                    </span>
                  )}
                </div>
                <p className="text-xs text-graphite-600 leading-relaxed font-normal">
                  {ws.description}
                </p>
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}
