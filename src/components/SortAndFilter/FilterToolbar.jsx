import React, { useState, useEffect } from 'react';
import { Filter, RotateCcw, Download, ArrowUpDown, RefreshCw } from 'lucide-react';

export default function FilterToolbar({
  activeWorksheet,
  availableHeaders = [],
  filterOptions = {},
  filters = {},
  onFilterChange,
  onResetFilters,
  sortBy,
  sortOrder,
  onSortChange,
  onOrderToggle,
  onExportFiltered,
  isExporting = false,
  totalMatchingRecords = 0,
}) {
  const [localLocation, setLocalLocation] = useState(filters['LOCATION'] || '');
  const [localRemarks, setLocalRemarks] = useState(filters['REMARKS'] || '');

  // Synchronize incoming filter props
  useEffect(() => {
    setLocalLocation(filters['LOCATION'] || '');
  }, [filters['LOCATION']]);

  useEffect(() => {
    setLocalRemarks(filters['REMARKS'] || '');
  }, [filters['REMARKS']]);

  // Debounced update for text inputs
  useEffect(() => {
    const timer = setTimeout(() => {
      if (localLocation !== (filters['LOCATION'] || '')) {
        onFilterChange('LOCATION', localLocation);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [localLocation, filters, onFilterChange]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (localRemarks !== (filters['REMARKS'] || '')) {
        onFilterChange('REMARKS', localRemarks);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [localRemarks, filters, onFilterChange]);

  const hasColumn = (colName) => {
    return availableHeaders.some(h => h.toUpperCase() === colName.toUpperCase());
  };

  const hasCircle = hasColumn('CIRCLE');
  const hasSdTaken = hasColumn('SD TAKEN BY-JEE/AEE/EEE');

  const activeFilterCount = Object.values(filters).filter(v => v !== '' && v !== null && v !== undefined).length;

  return (
    <div className="bg-white rounded border border-graphite-250 shadow-subtle p-4 sm:p-5 space-y-4">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-graphite-200 gap-3">
        <div className="flex items-center space-x-2.5 flex-wrap">
          <Filter className="w-4 h-4 text-mutedgreen-700" />
          <span className="text-sm font-bold text-charcoal-900 uppercase tracking-wide">
            Operational Record Filters ({activeFilterCount} Active)
          </span>
          <span className="text-xs font-mono text-charcoal-800 bg-surface-100 px-2.5 py-0.5 rounded border border-graphite-300 font-semibold">
            {totalMatchingRecords.toLocaleString()} Matching Rows
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2">
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs sm:text-sm text-graphite-700 hover:text-charcoal-900 bg-surface-100 hover:bg-surface-200 border border-graphite-300 rounded font-medium transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          )}

          <button
            type="button"
            onClick={onExportFiltered}
            disabled={isExporting || totalMatchingRecords === 0}
            className="inline-flex items-center space-x-2 px-4 py-1.5 bg-charcoal-900 hover:bg-charcoal-950 text-white text-xs sm:text-sm font-bold rounded shadow-sm transition-colors disabled:opacity-50"
          >
            {isExporting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-mutedgreen-400" />
                <span>Exporting...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 text-mutedgreen-400" />
                <span>Export Filtered Excel</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Filter Inputs Grid - strictly matching existing columns in active worksheet */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
        {/* Report Date Filter (if exists) */}
        {hasColumn('Report Date') && (
          <div>
            <label className="block text-xs font-bold text-charcoal-800 mb-1 uppercase tracking-wider font-mono">
              Report Date
            </label>
            <select
              value={filters['Report Date'] || ''}
              onChange={(e) => onFilterChange('Report Date', e.target.value)}
              className="w-full px-3 py-1.5 border border-graphite-300 rounded text-sm text-charcoal-900 font-mono bg-white focus:outline-none focus:border-graphite-600 shadow-inner"
            >
              <option value="">All Report Dates</option>
              {filterOptions.reportDates?.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Feeder Filter (if exists) */}
        {(hasColumn('NAME OF FEEDER') || hasColumn('Name of Feeder')) && (
          <div>
            <label className="block text-xs font-bold text-charcoal-800 mb-1 uppercase tracking-wider font-mono">
              Feeder Name
            </label>
            <select
              value={filters['NAME OF FEEDER'] || ''}
              onChange={(e) => onFilterChange('NAME OF FEEDER', e.target.value)}
              className="w-full px-3 py-1.5 border border-graphite-300 rounded text-sm text-charcoal-900 font-mono bg-white focus:outline-none focus:border-graphite-600 shadow-inner"
            >
              <option value="">All Feeders ({filterOptions.feeders?.length || 0})</option>
              {filterOptions.feeders?.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* PSS / GSS Filter (if exists) */}
        {(hasColumn('NAME OF PSS/GSS') || hasColumn('Name of PSS/GSS')) && (
          <div>
            <label className="block text-xs font-bold text-charcoal-800 mb-1 uppercase tracking-wider font-mono">
              PSS / GSS
            </label>
            <select
              value={filters['NAME OF PSS/GSS'] || ''}
              onChange={(e) => onFilterChange('NAME OF PSS/GSS', e.target.value)}
              className="w-full px-3 py-1.5 border border-graphite-300 rounded text-sm text-charcoal-900 font-mono bg-white focus:outline-none focus:border-graphite-600 shadow-inner"
            >
              <option value="">All PSS/GSS ({filterOptions.pss?.length || 0})</option>
              {filterOptions.pss?.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Division Filter (if exists) */}
        {(hasColumn('NAME OF DIVISION') || hasColumn('Name of Division')) && (
          <div>
            <label className="block text-xs font-bold text-charcoal-800 mb-1 uppercase tracking-wider font-mono">
              Division
            </label>
            <select
              value={filters['NAME OF DIVISION'] || ''}
              onChange={(e) => onFilterChange('NAME OF DIVISION', e.target.value)}
              className="w-full px-3 py-1.5 border border-graphite-300 rounded text-sm text-charcoal-900 font-mono bg-white focus:outline-none focus:border-graphite-600 shadow-inner"
            >
              <option value="">All Divisions ({filterOptions.divisions?.length || 0})</option>
              {filterOptions.divisions?.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Interruption Type Filter (if exists) */}
        {hasColumn('INTERRUPTION TYPE') && (
          <div>
            <label className="block text-xs font-bold text-charcoal-800 mb-1 uppercase tracking-wider font-mono">
              Interruption Type
            </label>
            <select
              value={filters['INTERRUPTION TYPE'] || ''}
              onChange={(e) => onFilterChange('INTERRUPTION TYPE', e.target.value)}
              className="w-full px-3 py-1.5 border border-graphite-300 rounded text-sm text-charcoal-900 font-mono bg-white focus:outline-none focus:border-graphite-600 shadow-inner"
            >
              <option value="">All Types (TRIP, BD, SD, MO...)</option>
              {filterOptions.interruptionTypes?.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Interruption Date Filter (if exists) */}
        {hasColumn('INTERRUPTION DATE') && (
          <div>
            <label className="block text-xs font-bold text-charcoal-800 mb-1 uppercase tracking-wider font-mono">
              Interruption Date
            </label>
            <input
              type="date"
              value={filters['INTERRUPTION DATE'] || ''}
              onChange={(e) => onFilterChange('INTERRUPTION DATE', e.target.value)}
              className="w-full px-3 py-1.5 border border-graphite-300 rounded text-sm text-charcoal-900 font-mono bg-white focus:outline-none focus:border-graphite-600 shadow-inner"
            />
          </div>
        )}

        {/* Circle Filter (if exists) */}
        {hasCircle && (
          <div>
            <label className="block text-xs font-bold text-charcoal-800 mb-1 uppercase tracking-wider font-mono">
              Circle
            </label>
            <select
              value={filters['CIRCLE'] || ''}
              onChange={(e) => onFilterChange('CIRCLE', e.target.value)}
              className="w-full px-3 py-1.5 border border-graphite-300 rounded text-sm text-charcoal-900 font-mono bg-white focus:outline-none focus:border-graphite-600 shadow-inner"
            >
              <option value="">All Circles</option>
              {filterOptions.circles?.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* SD Taken By (if exists) */}
        {hasSdTaken && (
          <div>
            <label className="block text-xs font-bold text-charcoal-800 mb-1 uppercase tracking-wider truncate font-mono" title="SD TAKEN BY-JEE/AEE/EEE">
              SD Taken By Authority
            </label>
            <select
              value={filters['SD TAKEN BY-JEE/AEE/EEE'] || ''}
              onChange={(e) => onFilterChange('SD TAKEN BY-JEE/AEE/EEE', e.target.value)}
              className="w-full px-3 py-1.5 border border-graphite-300 rounded text-sm text-charcoal-900 font-mono bg-white focus:outline-none focus:border-graphite-600 shadow-inner"
            >
              <option value="">All Authorities</option>
              {filterOptions.circles?.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Location Filter (if exists) */}
        {hasColumn('LOCATION') && (
          <div>
            <label className="block text-xs font-bold text-charcoal-800 mb-1 uppercase tracking-wider font-mono">
              Location Search
            </label>
            <input
              type="text"
              value={localLocation}
              onChange={(e) => setLocalLocation(e.target.value)}
              placeholder="Search location..."
              className="w-full px-3 py-1.5 border border-graphite-300 rounded text-sm text-charcoal-900 bg-white focus:outline-none focus:border-graphite-600 shadow-inner"
            />
          </div>
        )}

        {/* Remarks Filter (if exists) */}
        {hasColumn('REMARKS') && (
          <div>
            <label className="block text-xs font-bold text-charcoal-800 mb-1 uppercase tracking-wider font-mono">
              Remarks Search
            </label>
            <input
              type="text"
              value={localRemarks}
              onChange={(e) => setLocalRemarks(e.target.value)}
              placeholder="Search fault, cause, cable..."
              className="w-full px-3 py-1.5 border border-graphite-300 rounded text-sm text-charcoal-900 bg-white focus:outline-none focus:border-graphite-600 shadow-inner"
            />
          </div>
        )}

        {/* Grid/GSS for LOAD SHEET (if exists) */}
        {hasColumn('Grid/GSS') && (
          <div>
            <label className="block text-xs font-bold text-charcoal-800 mb-1 uppercase tracking-wider font-mono">
              Grid / GSS Station
            </label>
            <input
              type="text"
              value={filters['NAME OF PSS/GSS'] || ''}
              onChange={(e) => onFilterChange('NAME OF PSS/GSS', e.target.value)}
              placeholder="Search substation..."
              className="w-full px-3 py-1.5 border border-graphite-300 rounded text-sm text-charcoal-900 bg-white focus:outline-none focus:border-graphite-600 shadow-inner"
            />
          </div>
        )}
      </div>

      {/* Sorting Control Bar */}
      <div className="pt-3 border-t border-graphite-200 flex flex-wrap items-center justify-between gap-3 text-sm bg-surface-50 p-3 rounded">
        <div className="flex items-center space-x-2.5 flex-wrap">
          <ArrowUpDown className="w-4 h-4 text-graphite-600" />
          <span className="font-bold text-charcoal-900">Sort Column:</span>
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            className="px-3 py-1 border border-graphite-300 rounded text-sm text-charcoal-900 font-mono bg-white focus:outline-none shadow-inner"
          >
            <option value="">Default Order (Original)</option>
            {hasColumn('INTERRUPTION DATE') && <option value="INTERRUPTION DATE">Interruption Date</option>}
            {hasColumn('INTERRUPTION TIME') && <option value="INTERRUPTION TIME">Interruption Time</option>}
            {hasColumn('DURATION') && <option value="DURATION">Interruption Duration</option>}
            {(hasColumn('NAME OF FEEDER') || hasColumn('Name of Feeder')) && <option value="NAME OF FEEDER">Feeder Name</option>}
            {hasColumn('LOCATION') && <option value="LOCATION">Location</option>}
            {hasColumn('Report Date') && <option value="Report Date">Report Date</option>}
            {hasColumn('S.NO') && <option value="S.NO">Sequential S.NO</option>}
          </select>

          {sortBy && (
            <button
              type="button"
              onClick={onOrderToggle}
              className="px-2.5 py-1 bg-white border border-graphite-300 rounded font-mono text-xs font-bold uppercase hover:bg-surface-100 shadow-sm"
            >
              {sortOrder === 'asc' ? '▲ Ascending' : '▼ Descending'}
            </button>
          )}
        </div>

        <span className="text-xs text-graphite-600 font-mono">
          Strict industrial sorting: dates, times, durations, feeders & locations
        </span>
      </div>
    </div>
  );
}
