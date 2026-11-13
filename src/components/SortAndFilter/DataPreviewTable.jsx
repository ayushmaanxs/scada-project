import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Search,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  FileSpreadsheet,
} from 'lucide-react';

export default function DataPreviewTable({
  activeWorksheet,
  headers = [],
  records = [],
  totalCount = 0,
  page = 1,
  pageSize = 25,
  totalPages = 1,
  onPageChange,
  onPageSizeChange,
  searchQuery = '',
  onSearchChange,
  sortBy = '',
  sortOrder = 'asc',
  onColumnHeaderSort,
  isLoading = false,
}) {
  const [localSearch, setLocalSearch] = useState(searchQuery);

  // Sync incoming search query
  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  // Debounce search query to avoid stuttering
  useEffect(() => {
    const timer = setTimeout(() => {
      if (localSearch !== searchQuery) {
        onSearchChange(localSearch);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [localSearch, searchQuery, onSearchChange]);

  const startRow = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRow = Math.min(page * pageSize, totalCount);

  // Format cell contents cleanly
  const renderCellContent = (header, value) => {
    if (value === null || value === undefined || value === '' || value === 'NaN' || value === '#N/A') {
      return <span className="text-graphite-350 select-none">-</span>;
    }

    const s = String(value);

    // Badges for interruption types
    if (header === 'INTERRUPTION TYPE') {
      const up = s.toUpperCase();
      let badgeStyle = 'bg-surface-200 text-charcoal-800 border-graphite-300';
      if (up === 'BD' || up.includes('BD')) badgeStyle = 'bg-red-50 text-red-800 border-red-300 font-bold';
      else if (up === 'TRIP' || up.includes('TRIP')) badgeStyle = 'bg-amber-50 text-amber-800 border-amber-300 font-bold';
      else if (up === 'SD' || up.includes('SD')) badgeStyle = 'bg-surface-100 text-charcoal-800 border-graphite-300 font-semibold';
      else if (up === 'MO') badgeStyle = 'bg-mutedgreen-50 text-mutedgreen-800 border-mutedgreen-300 font-semibold';

      return (
        <span className={`inline-block px-2 py-0.5 rounded font-mono text-xs uppercase tracking-wide border ${badgeStyle}`}>
          {s}
        </span>
      );
    }

    // Monospace for Dates, Times, Durations, Numbers, Load MW
    if (
      header.includes('DATE') ||
      header.includes('TIME') ||
      header === 'DURATION' ||
      header === 'S.NO' ||
      header.includes(':00') ||
      header.includes('MW')
    ) {
      return <span className="font-mono text-sm text-charcoal-900">{s}</span>;
    }

    // Remarks and locations: clean truncated text with title tooltip
    if (header === 'REMARKS' || header === 'LOCATION') {
      return (
        <span className="truncate block max-w-[280px] text-charcoal-900 text-sm" title={s}>
          {s}
        </span>
      );
    }

    return <span className="text-sm text-charcoal-900">{s}</span>;
  };

  return (
    <div className="bg-white rounded border border-graphite-250 shadow-subtle overflow-hidden space-y-0">
      {/* Table Action Bar */}
      <div className="p-4 border-b border-graphite-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-50 text-sm select-none">
        <div className="flex items-center space-x-2.5 flex-wrap">
          <FileSpreadsheet className="w-4 h-4 text-mutedgreen-700" />
          <span className="font-bold text-charcoal-900 font-mono text-sm">{activeWorksheet}</span>
          <span className="text-graphite-400">|</span>
          <span className="text-xs text-graphite-600 font-mono">
            Showing <strong className="text-charcoal-900">{startRow}-{endRow}</strong> of{' '}
            <strong className="text-charcoal-900">{totalCount.toLocaleString()}</strong> records
          </span>
        </div>

        {/* Global Search and Page Size Selector */}
        <div className="flex items-center space-x-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-graphite-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search in table..."
              className="w-full pl-9 pr-3 py-1.5 bg-white border border-graphite-300 rounded text-sm text-charcoal-900 placeholder:text-graphite-400 focus:outline-none focus:border-graphite-600 font-mono shadow-inner"
            />
          </div>

          <div className="flex items-center space-x-2 whitespace-nowrap text-xs font-mono text-graphite-600">
            <span>Rows:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="px-2.5 py-1.5 border border-graphite-300 rounded bg-white text-charcoal-900 font-mono focus:outline-none shadow-inner"
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Grid with Sticky Headers */}
      <div className="relative overflow-x-auto overflow-y-auto max-h-[560px]">
        {isLoading && (
          <div className="absolute inset-0 bg-white/80 flex items-center justify-center z-20 backdrop-blur-xs font-mono text-sm text-charcoal-900">
            Loading operational records...
          </div>
        )}

        <table className="w-full text-left text-sm border-collapse">
          <thead className="bg-surface-200 text-charcoal-900 font-bold sticky top-0 z-10 border-b border-graphite-300 uppercase tracking-wider text-xs select-none">
            <tr>
              {headers.map((h) => {
                const isCurrentSort = sortBy === h;
                return (
                  <th
                    key={h}
                    onClick={() => onColumnHeaderSort && onColumnHeaderSort(h)}
                    className="py-3 px-3.5 whitespace-nowrap border-r border-graphite-250 last:border-r-0 hover:bg-surface-300/80 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center space-x-1.5">
                      <span>{h}</span>
                      <span className="text-graphite-600">
                        {isCurrentSort ? (
                          sortOrder === 'asc' ? (
                            <ArrowUp className="w-3.5 h-3.5 text-mutedgreen-700" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5 text-mutedgreen-700" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-30 group-hover:opacity-70" />
                        )}
                      </span>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-graphite-150 text-charcoal-900 font-normal">
            {records.length === 0 ? (
              <tr>
                <td colSpan={headers.length || 1} className="py-14 text-center text-graphite-500 text-sm italic">
                  No records match the current filter criteria or search query.
                </td>
              </tr>
            ) : (
              records.map((row, rIdx) => (
                <tr
                  key={row._id || rIdx}
                  className="hover:bg-surface-50 transition-colors even:bg-surface-50/50"
                >
                  {headers.map((h) => (
                    <td
                      key={h}
                      className="py-2.5 px-3.5 whitespace-nowrap border-r border-graphite-150 last:border-r-0"
                    >
                      {renderCellContent(h, row[h])}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="p-4 border-t border-graphite-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-50 text-sm select-none font-mono">
        <div className="text-xs text-graphite-600">
          Page <strong className="text-charcoal-900">{page}</strong> of{' '}
          <strong className="text-charcoal-900">{totalPages}</strong> ({totalCount.toLocaleString()} total rows)
        </div>

        {/* Navigation Buttons */}
        <div className="flex items-center space-x-1 self-end sm:self-center">
          <button
            type="button"
            onClick={() => onPageChange(1)}
            disabled={page <= 1}
            className="p-2 rounded border border-graphite-300 bg-white hover:bg-surface-100 text-charcoal-800 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
            title="First Page"
          >
            <ChevronsLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="p-2 rounded border border-graphite-300 bg-white hover:bg-surface-100 text-charcoal-800 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
            title="Previous Page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="px-3.5 py-1.5 bg-white border border-graphite-300 rounded text-sm text-charcoal-900 font-bold min-w-[40px] text-center shadow-inner">
            {page}
          </span>

          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            className="p-2 rounded border border-graphite-300 bg-white hover:bg-surface-100 text-charcoal-800 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
            title="Next Page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onPageChange(totalPages)}
            disabled={page >= totalPages}
            className="p-2 rounded border border-graphite-300 bg-white hover:bg-surface-100 text-charcoal-800 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
            title="Last Page"
          >
            <ChevronsRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
