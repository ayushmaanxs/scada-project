import React from 'react';
import {
  Search,
  Filter,
  Download,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Table as TableIcon,
  FileSpreadsheet,
  MoveHorizontal,
} from 'lucide-react';

export default function AppleFilterPanel({
  worksheets = [],
  activeWorksheet,
  setActiveWorksheet,
  files = [],
  activeFileSource,
  setActiveFileSource,
  mergedReports = [],
  previewData,
  filters = {},
  onFilterChange,
  onResetFilters,
  sortBy,
  sortOrder,
  onColumnHeaderSort,
  page = 1,
  pageSize = 25,
  onPageChange,
  onPageSizeChange,
  searchQuery = '',
  onSearchChange,
  onExportFiltered,
  isExporting = false,
}) {
  // Format header to clean sentence case without uppercase
  const formatHeader = (col) => {
    if (!col) return '';
    const lower = col.toLowerCase();
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  };

  const isNumeric = (val) => {
    if (typeof val === 'number') return true;
    if (typeof val === 'string' && val.trim() !== '' && !isNaN(Number(val))) return true;
    return false;
  };

  return (
    <div className="space-y-3.5 sm:space-y-4 animate-fadeIn">
      {/* Worksheet Switcher & Source Selector */}
      <div className="bg-white rounded-apple-md border border-[#d2d2d7] p-3 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Worksheet Tabs: Horizontal Touch-Scroll */}
        <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none touch-scroll -mx-1 px-1">
          {worksheets.map((ws) => (
            <button
              key={ws.name}
              type="button"
              onClick={() => {
                setActiveWorksheet(ws.name);
                onResetFilters();
              }}
              className={`min-h-[34px] px-3.5 py-1 text-[12px] font-medium rounded-apple-pill whitespace-nowrap transition-all flex-shrink-0 ${
                activeWorksheet === ws.name
                  ? 'bg-[#1d1d1f] text-white shadow-xs'
                  : 'bg-[#f5f5f7] hover:bg-[#e5e5ea] active:bg-[#d2d2d7] text-[#6e6e73]'
              }`}
            >
              {ws.name}
            </button>
          ))}
        </div>

        {/* Data Source Selector */}
        <div className="flex items-center space-x-2 w-full md:w-auto flex-shrink-0 pt-1 md:pt-0 border-t md:border-t-0 border-[#f5f5f7]">
          <span className="text-[11px] font-medium text-[#86868b] uppercase tracking-wide flex-shrink-0">
            Source:
          </span>
          <select
            value={activeFileSource}
            onChange={(e) => setActiveFileSource(e.target.value)}
            className="w-full md:w-auto h-8 px-2.5 bg-white border border-[#d2d2d7] rounded-apple-sm text-[12px] text-[#1d1d1f] focus:outline-none focus:ring-1 focus:ring-[#0071e3]"
          >
            <option value="all">All Loaded Files ({files.length})</option>
            {mergedReports.map((m) => (
              <option key={m.id} value={m.id}>
                Merged: {m.filename}
              </option>
            ))}
            {files.map((f) => (
              <option key={f.id} value={f.id}>
                File: {f.filename}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick Filter Bar */}
      <div className="bg-white rounded-apple-md border border-[#d2d2d7] p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Spotlight Search Input */}
          <div className="relative w-full sm:w-[280px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#86868b]" />
            <input
              type="text"
              placeholder="Search in records..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full h-8 pl-8 pr-3 bg-white border border-[#d2d2d7] rounded-apple-pill text-[12px] text-[#1d1d1f] placeholder-[#86868b] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/30"
            />
          </div>

          {/* Action Buttons: Responsive for phones */}
          <div className="flex items-center justify-between sm:justify-end space-x-2 pt-1 sm:pt-0">
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center space-x-1 text-[12px] text-[#86868b] hover:text-[#ff3b30] px-2 py-1.5 rounded-apple-pill"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={onExportFiltered}
              className="inline-flex items-center space-x-1.5 px-4 py-1.5 sm:py-1.5 min-h-[34px] bg-[#0071e3] hover:bg-[#0077ed] text-white text-[12px] font-medium rounded-apple-pill transition-all active:scale-[0.98] shadow-xs disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                <span className="hidden sm:inline">Export Filtered </span>
                <span className="inline sm:hidden">Export </span>({previewData.totalCount.toLocaleString()})
              </span>
            </button>
          </div>
        </div>

        {/* Dynamic Column Filter Dropdowns: Responsive 2-col or 4-col */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#f5f5f7]">
          {/* Feeder Filter */}
          <div className="min-w-0">
            <label className="block text-[10px] font-medium text-[#86868b] uppercase tracking-wider mb-1 truncate">
              Feeder Name
            </label>
            <select
              value={filters['NAME OF FEEDER'] || ''}
              onChange={(e) => onFilterChange('NAME OF FEEDER', e.target.value)}
              className="w-full h-8 px-2 bg-white border border-[#d2d2d7] rounded-apple-sm text-[12px] text-[#1d1d1f] focus:outline-none focus:ring-1 focus:ring-[#0071e3] truncate"
            >
              <option value="">All Feeders</option>
              {previewData.filterOptions?.feeders?.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          {/* Substation PSS Filter */}
          <div className="min-w-0">
            <label className="block text-[10px] font-medium text-[#86868b] uppercase tracking-wider mb-1 truncate">
              Substation (PSS)
            </label>
            <select
              value={filters['NAME OF PSS/GSS'] || ''}
              onChange={(e) => onFilterChange('NAME OF PSS/GSS', e.target.value)}
              className="w-full h-8 px-2 bg-white border border-[#d2d2d7] rounded-apple-sm text-[12px] text-[#1d1d1f] focus:outline-none focus:ring-1 focus:ring-[#0071e3] truncate"
            >
              <option value="">All Substations</option>
              {previewData.filterOptions?.pss?.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {/* Division Filter */}
          <div className="min-w-0">
            <label className="block text-[10px] font-medium text-[#86868b] uppercase tracking-wider mb-1 truncate">
              Division
            </label>
            <select
              value={filters['NAME OF DIVISION'] || ''}
              onChange={(e) => onFilterChange('NAME OF DIVISION', e.target.value)}
              className="w-full h-8 px-2 bg-white border border-[#d2d2d7] rounded-apple-sm text-[12px] text-[#1d1d1f] focus:outline-none focus:ring-1 focus:ring-[#0071e3] truncate"
            >
              <option value="">All Divisions</option>
              {previewData.filterOptions?.divisions?.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          {/* Interruption Type Filter */}
          <div className="min-w-0">
            <label className="block text-[10px] font-medium text-[#86868b] uppercase tracking-wider mb-1 truncate">
              Interruption Type
            </label>
            <select
              value={filters['INTERRUPTION TYPE'] || ''}
              onChange={(e) => onFilterChange('INTERRUPTION TYPE', e.target.value)}
              className="w-full h-8 px-2 bg-white border border-[#d2d2d7] rounded-apple-sm text-[12px] text-[#1d1d1f] focus:outline-none focus:ring-1 focus:ring-[#0071e3] truncate"
            >
              <option value="">All Types</option>
              {previewData.filterOptions?.interruptionTypes?.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Apple Data Preview Table Card */}
      <div className="bg-white rounded-apple-md border border-[#d2d2d7] overflow-hidden shadow-xs">
        {/* Mobile Swipe Cue Banner */}
        <div className="sm:hidden px-3 py-1.5 bg-[#f5f5f7] border-b border-[#d2d2d7] text-[11px] text-[#86868b] flex items-center justify-between select-none">
          <span className="flex items-center space-x-1">
            <MoveHorizontal className="w-3.5 h-3.5 text-[#0071e3]" />
            <span>Swipe horizontally to view all columns</span>
          </span>
          <span className="font-semibold text-[#1d1d1f]">
            {previewData.headers?.length || 0} cols
          </span>
        </div>

        {/* Scroll Container with smooth touch momentum */}
        <div className="overflow-x-auto max-h-[500px] apple-scrollbar touch-scroll">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-[#f5f5f7] border-b border-[#d2d2d7]">
              <tr>
                <th className="py-2.5 px-3 text-[11px] sm:text-[12px] font-semibold text-[#6e6e73] select-none w-10 sm:w-12 sticky left-0 bg-[#f5f5f7] z-20 shadow-[1px_0_0_0_#d2d2d7]">
                  #
                </th>
                {previewData.headers?.map((header) => {
                  const isSorted = sortBy === header;
                  return (
                    <th
                      key={header}
                      onClick={() => onColumnHeaderSort(header)}
                      className="py-2.5 px-3 sm:px-3.5 text-[11px] sm:text-[12px] font-semibold text-[#6e6e73] cursor-pointer hover:text-[#1d1d1f] transition-colors select-none whitespace-nowrap"
                    >
                      <div className="inline-flex items-center space-x-1">
                        <span>{formatHeader(header)}</span>
                        <ArrowUpDown
                          className={`w-3 h-3 ${
                            isSorted ? 'text-[#0071e3]' : 'text-[#86868b]/50'
                          }`}
                        />
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-[#f5f5f7] text-[12px] sm:text-[13px] text-[#1d1d1f]">
              {previewData.records && previewData.records.length > 0 ? (
                previewData.records.map((row, idx) => {
                  const rowNum = (page - 1) * pageSize + idx + 1;
                  return (
                    <tr
                      key={row._uniqueKey || idx}
                      className="h-[40px] sm:h-[44px] hover:bg-[#fbfbfd] transition-colors"
                    >
                      <td className="py-2 px-3 text-[11px] font-mono text-[#86868b] sticky left-0 bg-white z-10 shadow-[1px_0_0_0_#f5f5f7]">
                        {rowNum}
                      </td>
                      {previewData.headers?.map((h) => {
                        const val = row[h];
                        const isNum = isNumeric(val);
                        return (
                          <td
                            key={`${idx}_${h}`}
                            className={`py-2 px-3 sm:px-3.5 whitespace-nowrap text-[12px] sm:text-[13px] ${
                              isNum ? 'text-right font-mono' : 'text-left'
                            }`}
                          >
                            {val !== undefined && val !== null && String(val).trim() !== '' ? (
                              String(val)
                            ) : (
                              <span className="text-[#86868b]/30 italic">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={Math.max(2, (previewData.headers?.length || 0) + 1)}
                    className="py-12 text-center"
                  >
                    <div className="flex flex-col items-center justify-center space-y-1.5">
                      <TableIcon className="w-7 h-7 text-[#86868b]/40 stroke-[1.2]" />
                      <p className="text-[14px] font-medium text-[#1d1d1f]">
                        No matching records found
                      </p>
                      <p className="text-[12px] text-[#6e6e73]">
                        Try clearing search terms or selecting another worksheet.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer with Apple Pagination: Mobile thumb friendly */}
        <div className="p-3 sm:p-3.5 bg-white border-t border-[#d2d2d7] flex flex-col sm:flex-row items-center justify-between gap-2.5 text-[12px]">
          <div className="text-[#6e6e73] text-center sm:text-left text-[11px] sm:text-[12px]">
            Showing{' '}
            <strong className="text-[#1d1d1f] font-semibold">
              {previewData.totalCount > 0 ? (page - 1) * pageSize + 1 : 0}
            </strong>
            –
            <strong className="text-[#1d1d1f] font-semibold">
              {Math.min(page * pageSize, previewData.totalCount)}
            </strong>{' '}
            of{' '}
            <strong className="text-[#1d1d1f] font-semibold">
              {previewData.totalCount.toLocaleString()}
            </strong>{' '}
            records
          </div>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="w-9 h-9 sm:w-8 sm:h-8 rounded-full border border-[#d2d2d7] flex items-center justify-center text-[#1d1d1f] hover:bg-[#f5f5f7] active:bg-[#e5e5ea] disabled:opacity-30 disabled:pointer-events-none transition-all"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="text-[12px] font-medium text-[#1d1d1f] px-2 select-none">
              Page {page} of {previewData.totalPages || 1}
            </span>

            <button
              type="button"
              disabled={page >= previewData.totalPages}
              onClick={() => onPageChange(page + 1)}
              className="w-9 h-9 sm:w-8 sm:h-8 rounded-full border border-[#d2d2d7] flex items-center justify-center text-[#1d1d1f] hover:bg-[#f5f5f7] active:bg-[#e5e5ea] disabled:opacity-30 disabled:pointer-events-none transition-all"
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
