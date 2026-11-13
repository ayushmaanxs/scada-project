import React from 'react';
import { Play, Download, CheckCircle, RefreshCw, Layers, Calendar, Sun, Clock } from 'lucide-react';

export default function MergeSection({
  selectionType,
  setSelectionType,
  selectedDate,
  setSelectedDate,
  weekStartDate,
  setWeekStartDate,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  selectedMonth,
  setSelectedMonth,
  availableMonths = [],
  availableDates = [],
  selectedSheets = [],
  filesCount = 0,
  onMerge,
  isMerging = false,
  mergeResult,
  onDownloadMerged,
}) {
  const canMerge = filesCount > 0 && selectedSheets.length > 0 && !isMerging;

  return (
    <div className="bg-white rounded border border-graphite-250 shadow-subtle p-5 sm:p-6 space-y-4">
      {/* Title & Sheet Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b border-graphite-200 gap-2.5">
        <div>
          <h2 className="text-base font-bold text-charcoal-900 tracking-wide uppercase flex items-center space-x-2">
            <Layers className="w-4 h-4 text-mutedgreen-700" />
            <span>Consolidation & Output Configuration</span>
          </h2>
          <p className="text-xs sm:text-sm text-graphite-600 mt-1">
            Consolidate daily workbooks using ExcelJS directly in your browser without 4.5 MB payload limits.
          </p>
        </div>

        {/* Selected Sheets count pill */}
        <div className="flex items-center space-x-2 self-start sm:self-center">
          <span className="text-xs text-graphite-500 font-mono">Worksheets:</span>
          <span className="px-2.5 py-1 rounded bg-surface-100 border border-graphite-300 text-charcoal-900 text-xs font-mono font-semibold">
            {selectedSheets.length} Selected
          </span>
        </div>
      </div>

      {/* Scope Selector Options: Daily, Weekly, Monthly, Custom Date Range, Individual, All */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 bg-surface-50 p-3 rounded border border-graphite-200 text-sm">
        {/* Option 1: Daily */}
        <label
          className={`flex items-start space-x-2 p-2.5 rounded cursor-pointer select-none transition-all ${
            selectionType === 'daily'
              ? 'bg-white shadow-subtle border border-mutedgreen-600 text-charcoal-900 font-semibold'
              : 'hover:bg-surface-100 text-graphite-700'
          }`}
        >
          <input
            type="radio"
            name="selectionType"
            value="daily"
            checked={selectionType === 'daily'}
            onChange={() => setSelectionType('daily')}
            className="mt-0.5 text-mutedgreen-700 focus:ring-0 cursor-pointer w-4 h-4"
          />
          <div>
            <span className="font-bold block text-xs uppercase tracking-wide">Daily</span>
            <span className="text-xs text-graphite-500 font-normal">Single day</span>
          </div>
        </label>

        {/* Option 2: Weekly */}
        <label
          className={`flex items-start space-x-2 p-2.5 rounded cursor-pointer select-none transition-all ${
            selectionType === 'weekly'
              ? 'bg-white shadow-subtle border border-mutedgreen-600 text-charcoal-900 font-semibold'
              : 'hover:bg-surface-100 text-graphite-700'
          }`}
        >
          <input
            type="radio"
            name="selectionType"
            value="weekly"
            checked={selectionType === 'weekly'}
            onChange={() => setSelectionType('weekly')}
            className="mt-0.5 text-mutedgreen-700 focus:ring-0 cursor-pointer w-4 h-4"
          />
          <div>
            <span className="font-bold block text-xs uppercase tracking-wide">Weekly</span>
            <span className="text-xs text-graphite-500 font-normal">7-day period</span>
          </div>
        </label>

        {/* Option 3: Monthly */}
        <label
          className={`flex items-start space-x-2 p-2.5 rounded cursor-pointer select-none transition-all ${
            selectionType === 'month'
              ? 'bg-white shadow-subtle border border-mutedgreen-600 text-charcoal-900 font-semibold'
              : 'hover:bg-surface-100 text-graphite-700'
          }`}
        >
          <input
            type="radio"
            name="selectionType"
            value="month"
            checked={selectionType === 'month'}
            onChange={() => setSelectionType('month')}
            className="mt-0.5 text-mutedgreen-700 focus:ring-0 cursor-pointer w-4 h-4"
          />
          <div>
            <span className="font-bold block text-xs uppercase tracking-wide">Monthly</span>
            <span className="text-xs text-graphite-500 font-normal">Calendar month</span>
          </div>
        </label>

        {/* Option 4: Custom Range */}
        <label
          className={`flex items-start space-x-2 p-2.5 rounded cursor-pointer select-none transition-all ${
            selectionType === 'range'
              ? 'bg-white shadow-subtle border border-mutedgreen-600 text-charcoal-900 font-semibold'
              : 'hover:bg-surface-100 text-graphite-700'
          }`}
        >
          <input
            type="radio"
            name="selectionType"
            value="range"
            checked={selectionType === 'range'}
            onChange={() => setSelectionType('range')}
            className="mt-0.5 text-mutedgreen-700 focus:ring-0 cursor-pointer w-4 h-4"
          />
          <div>
            <span className="font-bold block text-xs uppercase tracking-wide">Date Range</span>
            <span className="text-xs text-graphite-500 font-normal">Custom dates</span>
          </div>
        </label>

        {/* Option 5: Individual Selection */}
        <label
          className={`flex items-start space-x-2 p-2.5 rounded cursor-pointer select-none transition-all ${
            selectionType === 'individual'
              ? 'bg-white shadow-subtle border border-mutedgreen-600 text-charcoal-900 font-semibold'
              : 'hover:bg-surface-100 text-graphite-700'
          }`}
        >
          <input
            type="radio"
            name="selectionType"
            value="individual"
            checked={selectionType === 'individual'}
            onChange={() => setSelectionType('individual')}
            className="mt-0.5 text-mutedgreen-700 focus:ring-0 cursor-pointer w-4 h-4"
          />
          <div>
            <span className="font-bold block text-xs uppercase tracking-wide">Individual</span>
            <span className="text-xs text-graphite-500 font-normal">Checked rows</span>
          </div>
        </label>

        {/* Option 6: All Uploaded */}
        <label
          className={`flex items-start space-x-2 p-2.5 rounded cursor-pointer select-none transition-all ${
            selectionType === 'all'
              ? 'bg-white shadow-subtle border border-mutedgreen-600 text-charcoal-900 font-semibold'
              : 'hover:bg-surface-100 text-graphite-700'
          }`}
        >
          <input
            type="radio"
            name="selectionType"
            value="all"
            checked={selectionType === 'all'}
            onChange={() => setSelectionType('all')}
            className="mt-0.5 text-mutedgreen-700 focus:ring-0 cursor-pointer w-4 h-4"
          />
          <div>
            <span className="font-bold block text-xs uppercase tracking-wide">All Files</span>
            <span className="text-xs text-graphite-500 font-normal">Full repository</span>
          </div>
        </label>
      </div>

      {/* Dynamic Date Controls based on selectionType */}
      {selectionType === 'daily' && (
        <div className="p-4 bg-white rounded border border-graphite-200 flex flex-col sm:flex-row sm:items-center gap-3 text-sm">
          <span className="font-bold text-charcoal-900 flex items-center space-x-2">
            <Sun className="w-4 h-4 text-mutedgreen-700" />
            <span>Select Daily Report Date:</span>
          </span>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-2 border border-graphite-300 rounded text-sm text-charcoal-900 font-mono bg-white focus:outline-none focus:border-graphite-600 shadow-inner"
          />
        </div>
      )}

      {selectionType === 'weekly' && (
        <div className="p-4 bg-white rounded border border-graphite-200 flex flex-col sm:flex-row sm:items-center gap-3 text-sm">
          <span className="font-bold text-charcoal-900 flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-mutedgreen-700" />
            <span>Select Week Start Date:</span>
          </span>
          <input
            type="date"
            value={weekStartDate}
            onChange={(e) => setWeekStartDate(e.target.value)}
            className="px-3 py-2 border border-graphite-300 rounded text-sm text-charcoal-900 font-mono bg-white focus:outline-none focus:border-graphite-600 shadow-inner"
          />
          <span className="text-xs text-graphite-600 font-mono">
            Automatically consolidates the 7-day period starting from this date.
          </span>
        </div>
      )}

      {selectionType === 'range' && (
        <div className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-white rounded border border-graphite-200">
          <div className="w-full sm:w-auto flex-1 flex items-center space-x-2.5">
            <span className="text-sm font-bold text-charcoal-900 whitespace-nowrap">From Date:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 border border-graphite-300 rounded text-sm text-charcoal-900 font-mono focus:outline-none focus:border-graphite-600 shadow-inner"
            />
          </div>
          <div className="w-full sm:w-auto flex-1 flex items-center space-x-2.5">
            <span className="text-sm font-bold text-charcoal-900 whitespace-nowrap">To Date:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 border border-graphite-300 rounded text-sm text-charcoal-900 font-mono focus:outline-none focus:border-graphite-600 shadow-inner"
            />
          </div>
        </div>
      )}

      {selectionType === 'month' && (
        <div className="p-4 bg-white rounded border border-graphite-200 flex items-center space-x-3 text-sm">
          <span className="font-bold text-charcoal-900">Target Calendar Month:</span>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3.5 py-2 border border-graphite-300 rounded text-sm text-charcoal-900 font-mono focus:outline-none focus:border-graphite-600 bg-white shadow-inner"
          >
            {availableMonths.length > 0 ? (
              availableMonths.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))
            ) : (
              <option value="2026-09">September 2026</option>
            )}
          </select>
        </div>
      )}

      {/* Primary Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pt-2 gap-3 border-t border-graphite-150">
        <div className="text-sm text-graphite-600">
          <span className="font-semibold text-charcoal-900">Target Worksheets: </span>
          <span className="font-mono text-xs text-graphite-700">
            {selectedSheets.join(', ') || 'No worksheets selected'}
          </span>
        </div>

        <button
          type="button"
          onClick={onMerge}
          disabled={!canMerge}
          className="inline-flex items-center justify-center space-x-2.5 px-6 py-3 bg-charcoal-900 hover:bg-charcoal-950 active:bg-black text-white text-sm font-bold rounded shadow-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-wider font-sans"
        >
          {isMerging ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin text-mutedgreen-400" />
              <span>Consolidating In Browser (ExcelJS)...</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4 text-mutedgreen-400 fill-mutedgreen-400" />
              <span>Merge & Consolidate Workbooks</span>
            </>
          )}
        </button>
      </div>

      {/* Completion Banner */}
      {mergeResult && (
        <div className="mt-4 p-5 rounded border border-mutedgreen-400 bg-mutedgreen-50/80 space-y-3.5 shadow-subtle">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-2.5 text-mutedgreen-950 font-bold text-sm sm:text-base">
              <CheckCircle className="w-5 h-5 text-mutedgreen-700 flex-shrink-0" />
              <span>Consolidated Excel Workbook Generated Successfully</span>
            </div>

            <button
              type="button"
              onClick={() => onDownloadMerged(mergeResult.downloadUrl || mergeResult.blob, mergeResult.workbookName || mergeResult.filename)}
              className="inline-flex items-center space-x-2 px-5 py-2.5 bg-mutedgreen-700 hover:bg-mutedgreen-800 active:bg-mutedgreen-900 text-white text-sm font-bold rounded shadow-md transition-colors font-sans"
            >
              <Download className="w-4 h-4" />
              <span>Download Consolidated Excel</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono pt-3 border-t border-mutedgreen-200">
            <div>
              <span className="text-mutedgreen-900 block font-sans font-semibold">Filename:</span>
              <span className="font-semibold text-charcoal-900 truncate block text-xs" title={mergeResult.workbookName || mergeResult.filename}>
                {mergeResult.workbookName || mergeResult.filename}
              </span>
            </div>
            <div>
              <span className="text-mutedgreen-900 block font-sans font-semibold">Date Range:</span>
              <span className="font-semibold text-charcoal-900">
                {mergeResult.dateRange?.from || mergeResult.stats?.dateRange?.from} to {mergeResult.dateRange?.to || mergeResult.stats?.dateRange?.to}
              </span>
            </div>
            <div>
              <span className="text-mutedgreen-900 block font-sans font-semibold">Total Records:</span>
              <span className="font-semibold text-charcoal-900">
                {(mergeResult.totalRows || mergeResult.stats?.totalRows || 0).toLocaleString()} rows
              </span>
            </div>
            <div>
              <span className="text-mutedgreen-900 block font-sans font-semibold">Sheets Merged:</span>
              <span className="font-semibold text-charcoal-900">
                {mergeResult.includedWorksheets?.length || Object.keys(mergeResult.stats?.sheets || {}).length} sheets
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
