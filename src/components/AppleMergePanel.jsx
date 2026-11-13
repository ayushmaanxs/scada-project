import React from 'react';
import {
  GitMerge,
  Calendar,
  Download,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  Layers,
  Sparkles,
} from 'lucide-react';

export default function AppleMergePanel({
  filesCount = 0,
  selectedSheets = [],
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
  onMerge,
  isMerging = false,
  mergeResult,
  onDownloadMerged,
  onGoToFilter,
}) {
  const canMerge = filesCount > 0 && selectedSheets.length > 0 && !isMerging;

  return (
    <div className="bg-white rounded-apple-md border border-[#d2d2d7] p-4 sm:p-6 space-y-5 sm:space-y-6">
      {/* Panel Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3.5 sm:pb-4 border-b border-[#f5f5f7]">
        <div>
          <h3 className="text-[16px] sm:text-[17px] font-semibold text-[#1d1d1f] tracking-tight flex items-center space-x-2">
            <GitMerge className="w-4 h-4 text-[#0071e3]" />
            <span>Consolidation & Merge Actions</span>
          </h3>
          <p className="text-[12px] sm:text-[13px] text-[#6e6e73] mt-0.5">
            Choose a merge strategy below. Each action compiles your selected worksheets into a single consolidated Excel file.
          </p>
        </div>

        <div className="text-[11px] sm:text-[12px] font-medium text-[#1d1d1f] bg-[#f5f5f7] px-3 py-1 rounded-apple-pill self-start sm:self-auto">
          {selectedSheets.length} worksheets selected
        </div>
      </div>

      {/* 3 Dedicated Merge Cards with Distinct Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
        {/* CARD 1: MERGE ALL FILES (QUICKEST ACTION) */}
        <div
          className={`p-4 rounded-apple-sm border transition-all flex flex-col justify-between ${
            selectionType === 'all'
              ? 'border-[#0071e3] bg-[#0071e3]/[0.02] shadow-xs'
              : 'border-[#d2d2d7] bg-[#fbfbfd]'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[13px] font-semibold text-[#1d1d1f]">
                1. Merge All Files
              </span>
              <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-[#0071e3]/10 text-[#0071e3]">
                Full Batch
              </span>
            </div>
            <p className="text-[12px] text-[#6e6e73] mb-4">
              Consolidate all {filesCount} loaded daily workbooks across all dates without filtering.
            </p>
          </div>

          <button
            type="button"
            disabled={!canMerge}
            onClick={() => {
              setSelectionType('all');
              onMerge('all');
            }}
            className="w-full min-h-[42px] inline-flex items-center justify-center space-x-2 px-4 py-2.5 bg-[#0071e3] hover:bg-[#0077ed] text-white text-[13px] font-medium rounded-apple-pill transition-all active:scale-[0.98] shadow-xs disabled:opacity-40"
          >
            {isMerging && selectionType === 'all' ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Consolidating...</span>
              </>
            ) : (
              <>
                <GitMerge className="w-3.5 h-3.5 stroke-[2]" />
                <span>Merge All ({filesCount} Files)</span>
              </>
            )}
          </button>
        </div>

        {/* CARD 2: DATE RANGE MERGE */}
        <div
          className={`p-4 rounded-apple-sm border transition-all flex flex-col justify-between ${
            selectionType === 'range'
              ? 'border-[#0071e3] bg-[#0071e3]/[0.02] shadow-xs'
              : 'border-[#d2d2d7] bg-[#fbfbfd]'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[13px] font-semibold text-[#1d1d1f]">
                2. Merge by Date Range
              </span>
              <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-[#34c759]/15 text-[#248a3d]">
                Custom Window
              </span>
            </div>
            <p className="text-[12px] text-[#6e6e73] mb-3">
              Only merge workbooks falling within the specified start and end dates.
            </p>

            <div className="grid grid-cols-2 gap-2 mb-4">
              <div className="min-w-0">
                <label className="block text-[10px] text-[#6e6e73] font-medium mb-1">
                  From:
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setSelectionType('range');
                    setStartDate(e.target.value);
                  }}
                  className="w-full h-8 sm:h-9 px-2 bg-white border border-[#d2d2d7] rounded-apple-sm text-[12px] text-[#1d1d1f] focus:outline-none focus:ring-1 focus:ring-[#0071e3] min-w-0"
                />
              </div>
              <div className="min-w-0">
                <label className="block text-[10px] text-[#6e6e73] font-medium mb-1">
                  To:
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setSelectionType('range');
                    setEndDate(e.target.value);
                  }}
                  className="w-full h-8 sm:h-9 px-2 bg-white border border-[#d2d2d7] rounded-apple-sm text-[12px] text-[#1d1d1f] focus:outline-none focus:ring-1 focus:ring-[#0071e3] min-w-0"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={!canMerge}
            onClick={() => {
              setSelectionType('range');
              onMerge('range');
            }}
            className="w-full min-h-[42px] inline-flex items-center justify-center space-x-2 px-4 py-2.5 bg-[#1d1d1f] hover:bg-black text-white text-[13px] font-medium rounded-apple-pill transition-all active:scale-[0.98] shadow-xs disabled:opacity-40"
          >
            {isMerging && selectionType === 'range' ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Consolidating...</span>
              </>
            ) : (
              <>
                <Calendar className="w-3.5 h-3.5" />
                <span>Merge Date Range</span>
              </>
            )}
          </button>
        </div>

        {/* CARD 3: MONTHLY MERGE */}
        <div
          className={`p-4 rounded-apple-sm border transition-all flex flex-col justify-between ${
            selectionType === 'month'
              ? 'border-[#0071e3] bg-[#0071e3]/[0.02] shadow-xs'
              : 'border-[#d2d2d7] bg-[#fbfbfd]'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[13px] font-semibold text-[#1d1d1f]">
                3. Merge Calendar Month
              </span>
              <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-purple-50 text-purple-700">
                Monthly Report
              </span>
            </div>
            <p className="text-[12px] text-[#6e6e73] mb-3">
              Consolidate all daily reports for a single calendar billing month.
            </p>

            <div className="mb-4">
              <label className="block text-[10px] text-[#6e6e73] font-medium mb-1">
                Month:
              </label>
              <select
                value={selectedMonth}
                onChange={(e) => {
                  setSelectionType('month');
                  setSelectedMonth(e.target.value);
                }}
                className="w-full h-8 sm:h-9 px-2 bg-white border border-[#d2d2d7] rounded-apple-sm text-[12px] text-[#1d1d1f] focus:outline-none focus:ring-1 focus:ring-[#0071e3]"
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
          </div>

          <button
            type="button"
            disabled={!canMerge}
            onClick={() => {
              setSelectionType('month');
              onMerge('month');
            }}
            className="w-full min-h-[42px] inline-flex items-center justify-center space-x-2 px-4 py-2.5 bg-white hover:bg-[#f5f5f7] border border-[#d2d2d7] text-[#1d1d1f] text-[13px] font-medium rounded-apple-pill transition-all active:scale-[0.98] disabled:opacity-40"
          >
            {isMerging && selectionType === 'month' ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Consolidating...</span>
              </>
            ) : (
              <>
                <Layers className="w-3.5 h-3.5 text-[#6e6e73]" />
                <span>Merge Selected Month</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* MERGE RESULT & DIRECT DOWNLOAD CARD: Full Mobile Thumb Friendly */}
      {mergeResult && (
        <div className="p-4 sm:p-5 rounded-apple-md bg-[#34c759]/[0.08] border border-[#34c759]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 animate-fadeIn">
          <div className="flex items-start sm:items-center space-x-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#34c759] text-white flex items-center justify-center flex-shrink-0 shadow-xs mt-0.5 sm:mt-0">
              <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-[14px] sm:text-[15px] font-semibold text-[#1d1d1f] truncate">
                {mergeResult.filename}
              </h4>
              <div className="flex items-center space-x-2 sm:space-x-3 text-[11px] sm:text-[12px] text-[#6e6e73] mt-0.5 flex-wrap">
                <span className="font-semibold text-[#1d1d1f]">
                  {(mergeResult.totalRows || 0).toLocaleString()} rows
                </span>
                <span>•</span>
                <span>{mergeResult.totalFilesMerged || 1} files</span>
                <span>•</span>
                <span>{mergeResult.includedWorksheets?.length || 0} sheets</span>
              </div>
            </div>
          </div>

          {/* Action Buttons for Merged Result */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 self-stretch sm:self-center">
            <button
              type="button"
              onClick={() => onDownloadMerged(mergeResult.blob, mergeResult.filename)}
              className="min-h-[40px] inline-flex items-center justify-center space-x-1.5 px-5 py-2.5 bg-[#0071e3] hover:bg-[#0077ed] text-white text-[13px] font-medium rounded-apple-pill transition-all active:scale-[0.98] shadow-xs"
            >
              <Download className="w-4 h-4 stroke-[2]" />
              <span>Download Excel</span>
            </button>

            {onGoToFilter && (
              <button
                type="button"
                onClick={onGoToFilter}
                className="min-h-[40px] inline-flex items-center justify-center space-x-1.5 px-4 py-2.5 bg-white hover:bg-[#f5f5f7] border border-[#d2d2d7] text-[#1d1d1f] text-[13px] font-medium rounded-apple-pill transition-all active:scale-[0.98]"
              >
                <span>Filter Records</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
