import React, { useState, useMemo } from 'react';
import {
  Link2,
  GitMerge,
  Filter,
  Plus,
  Trash2,
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  ArrowLeft,
  Layers,
  Calendar,
  Check,
  Table as TableIcon,
  RefreshCw,
} from 'lucide-react';

export default function AppleJoinFilter({
  files,
  worksheets,
  selectedSheets,
  onToggleSheet,
  onSelectAllSheets,
  onSelectInterruptionOnly,
  onClearAllSheets,
  // Merge settings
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
  availableMonths,
  availableDates,
  onMerge,
  isMerging,
  // Data preview & filter
  activeWorksheet,
  setActiveWorksheet,
  activeFileSource,
  setActiveFileSource,
  previewData,
  filters,
  onFilterChange,
  onResetFilters,
  sortBy,
  sortOrder,
  onColumnHeaderSort,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  searchQuery,
  onSearchChange,
  onExportFiltered,
  isExporting,
  // Stepper navigation
  onBackToUpload,
}) {
  // Join Mode State (iOS Segmented Control)
  const [joinMode, setJoinMode] = useState('consolidate'); // 'consolidate' | 'feeders' | 'date_range' | 'unique'
  const [sourceColumn, setSourceColumn] = useState('NAME OF FEEDER');
  const [targetColumn, setTargetColumn] = useState('NAME OF FEEDER');

  // Filter Builder Rows
  // Each filter rule: { id, column, operator, value }
  const [filterRules, setFilterRules] = useState([
    { id: 1, column: 'INTERRUPTION TYPE', operator: 'contains', value: '' },
  ]);

  const joinModes = [
    { id: 'consolidate', label: 'Consolidate All' },
    { id: 'feeders', label: 'Matching Feeders' },
    { id: 'date_range', label: 'Date Window' },
    { id: 'unique', label: 'Unique Master' },
  ];

  const dateScopes = [
    { id: 'range', label: 'Custom Range' },
    { id: 'daily', label: 'Daily' },
    { id: 'weekly', label: 'Weekly' },
    { id: 'month', label: 'Monthly' },
    { id: 'all', label: 'All Dates' },
  ];

  // Helper to add filter rule
  const handleAddFilterRule = () => {
    const nextCol = previewData.headers?.[0] || 'NAME OF FEEDER';
    setFilterRules((prev) => [
      ...prev,
      { id: Date.now(), column: nextCol, operator: 'contains', value: '' },
    ]);
  };

  const handleUpdateFilterRule = (id, field, val) => {
    setFilterRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: val } : r))
    );
    // Also trigger parent filter if field is value
    const targetRule = filterRules.find((r) => r.id === id);
    if (targetRule) {
      const col = field === 'column' ? val : targetRule.column;
      const v = field === 'value' ? val : targetRule.value;
      onFilterChange(col, v);
    }
  };

  const handleRemoveFilterRule = (id) => {
    const targetRule = filterRules.find((r) => r.id === id);
    if (targetRule && targetRule.column) {
      onFilterChange(targetRule.column, '');
    }
    setFilterRules((prev) => prev.filter((r) => r.id !== id));
  };

  // Convert all-caps header string to clean sentence case for Apple minimal aesthetic
  const formatHeaderLabel = (colName) => {
    if (!colName) return '';
    // E.g. "NAME OF FEEDER" -> "Name of feeder", "INTERRUPTION DATE" -> "Interruption date"
    const lower = colName.toLowerCase();
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  };

  const isNumericValue = (val) => {
    if (typeof val === 'number') return true;
    if (typeof val === 'string' && val.trim() !== '' && !isNaN(Number(val))) return true;
    return false;
  };

  return (
    <div className="w-full max-w-[1100px] mx-auto space-y-8 pb-12 animate-fadeIn">
      {/* Top Breadcrumb & Step Navigation */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToUpload}
          className="inline-flex items-center space-x-1.5 text-[13px] font-medium text-[#0071e3] hover:underline"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2]" />
          <span>Back to Upload</span>
        </button>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            disabled={isExporting}
            onClick={onExportFiltered}
            className="inline-flex items-center space-x-1.5 px-4 py-2 bg-white hover:bg-[#f5f5f7] border border-[#d2d2d7] text-[#1d1d1f] text-[13px] font-medium rounded-apple-pill transition-all active:scale-[0.98]"
          >
            <Download className="w-3.5 h-3.5 text-[#6e6e73]" />
            <span>Export Filtered (.xlsx)</span>
          </button>

          <button
            type="button"
            disabled={isMerging}
            onClick={onMerge}
            className="inline-flex items-center space-x-1.5 px-5 py-2 bg-[#0071e3] hover:bg-[#0077ed] text-white text-[13px] font-medium rounded-apple-pill transition-all active:scale-[0.98] shadow-xs"
          >
            {isMerging ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Consolidating...</span>
              </>
            ) : (
              <>
                <GitMerge className="w-3.5 h-3.5 stroke-[2]" />
                <span>Consolidate & Download ›</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* SECTION 1: JOIN CONFIGURATION (SIDE-BY-SIDE APPLE CARDS) */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-[24px] sm:text-[28px] font-semibold text-[#1d1d1f] tracking-tight">
              Join & Consolidation Setup
            </h2>
            <p className="text-[14px] text-[#6e6e73]">
              Configure matching columns, join strategies, and workbook scopes.
            </p>
          </div>

          {/* iOS Segmented Control for Join Mode */}
          <div className="inline-flex p-1 bg-[#e5e5ea] rounded-apple-pill self-start sm:self-auto select-none">
            {joinModes.map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setJoinMode(mode.id)}
                className={`px-3.5 py-1 text-[12px] font-medium rounded-apple-pill transition-all ${
                  joinMode === mode.id
                    ? 'bg-white text-[#1d1d1f] shadow-xs'
                    : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {/* Two Side-By-Side Rounded Cards with Link Badge in Middle */}
        <div className="relative grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6 items-stretch">
          {/* Left Card: Primary Workbook / Source */}
          <div className="bg-white rounded-apple-md border border-[#d2d2d7] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#f5f5f7]">
              <div>
                <span className="text-[11px] font-semibold tracking-wider text-[#86868b] uppercase">
                  Source Data A
                </span>
                <h4 className="text-[16px] font-semibold text-[#1d1d1f]">
                  Primary Feeder Stream
                </h4>
              </div>
              <span className="text-[12px] text-[#0071e3] font-medium bg-[#0071e3]/10 px-2.5 py-0.5 rounded-full">
                {files[0]?.filename || 'Daily Interruption'}
              </span>
            </div>

            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-[12px] font-medium text-[#6e6e73] mb-1.5">
                  Join Key Column (Source)
                </label>
                <select
                  value={sourceColumn}
                  onChange={(e) => setSourceColumn(e.target.value)}
                  className="w-full h-10 px-3.5 bg-white border border-[#d2d2d7] rounded-apple-sm text-[13px] text-[#1d1d1f] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/30 transition-all"
                >
                  <option value="NAME OF FEEDER">NAME OF FEEDER</option>
                  <option value="NAME OF PSS/GSS">NAME OF PSS/GSS</option>
                  <option value="NAME OF DIVISION">NAME OF DIVISION</option>
                  <option value="INTERRUPTION DATE">INTERRUPTION DATE</option>
                  <option value="INTERRUPTION TYPE">INTERRUPTION TYPE</option>
                  {previewData.headers?.map((h) => (
                    <option key={`left_${h}`} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#6e6e73] mb-1.5">
                  Active Data Source
                </label>
                <select
                  value={activeFileSource}
                  onChange={(e) => setActiveFileSource(e.target.value)}
                  className="w-full h-10 px-3.5 bg-white border border-[#d2d2d7] rounded-apple-sm text-[13px] text-[#1d1d1f] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/30 transition-all"
                >
                  <option value="all">All Loaded Daily Workbooks ({files.length})</option>
                  {files.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.filename} ({f.reportDate || 'Date N/A'})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Central Connecting Link Badge (Floating between cards on desktop) */}
          <div className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white border border-[#d2d2d7] shadow-sm items-center justify-center text-[#0071e3]">
            <Link2 className="w-4 h-4 stroke-[2]" />
          </div>

          {/* Right Card: Target Workbook / Master Merge */}
          <div className="bg-white rounded-apple-md border border-[#d2d2d7] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#f5f5f7]">
              <div>
                <span className="text-[11px] font-semibold tracking-wider text-[#86868b] uppercase">
                  Consolidation Target B
                </span>
                <h4 className="text-[16px] font-semibold text-[#1d1d1f]">
                  Unified Multi-Day Target
                </h4>
              </div>
              <span className="text-[12px] text-[#34c759] font-medium bg-[#34c759]/10 px-2.5 py-0.5 rounded-full">
                Consolidate {files.length} Workbooks
              </span>
            </div>

            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-[12px] font-medium text-[#6e6e73] mb-1.5">
                  Join Key Column (Target)
                </label>
                <select
                  value={targetColumn}
                  onChange={(e) => setTargetColumn(e.target.value)}
                  className="w-full h-10 px-3.5 bg-white border border-[#d2d2d7] rounded-apple-sm text-[13px] text-[#1d1d1f] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/30 transition-all"
                >
                  <option value="NAME OF FEEDER">NAME OF FEEDER</option>
                  <option value="NAME OF PSS/GSS">NAME OF PSS/GSS</option>
                  <option value="NAME OF DIVISION">NAME OF DIVISION</option>
                  <option value="INTERRUPTION DATE">INTERRUPTION DATE</option>
                  <option value="INTERRUPTION TYPE">INTERRUPTION TYPE</option>
                  {previewData.headers?.map((h) => (
                    <option key={`right_${h}`} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#6e6e73] mb-1.5">
                  Merge Strategy
                </label>
                <div className="h-10 px-3.5 bg-[#f5f5f7] border border-[#d2d2d7] rounded-apple-sm text-[13px] text-[#1d1d1f] flex items-center justify-between">
                  <span className="font-medium">
                    {joinMode === 'consolidate'
                      ? 'Union & Append Standard Rows'
                      : joinMode === 'feeders'
                      ? 'Match By Feeder Telemetry'
                      : joinMode === 'date_range'
                      ? 'Date Window Constrained'
                      : 'Master Feeder Deduplication'}
                  </span>
                  <span className="text-[11px] text-[#86868b]">{files.length} sources</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: WORKSHEETS & DATE TIMELINE CONFIGURATION */}
      <div className="bg-white rounded-apple-md border border-[#d2d2d7] p-5 sm:p-6 space-y-6">
        {/* Worksheet Selector Pills */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
            <div>
              <h4 className="text-[15px] font-semibold text-[#1d1d1f]">
                Worksheet Selection
              </h4>
              <p className="text-[12px] text-[#6e6e73]">
                Select which daily sheets to include in the merged output.
              </p>
            </div>

            <div className="flex items-center space-x-2 text-[12px]">
              <button
                type="button"
                onClick={onSelectAllSheets}
                className="text-[#0071e3] hover:underline font-medium"
              >
                Select all
              </button>
              <span className="text-[#d2d2d7]">•</span>
              <button
                type="button"
                onClick={onSelectInterruptionOnly}
                className="text-[#0071e3] hover:underline font-medium"
              >
                Interruption only
              </button>
              <span className="text-[#d2d2d7]">•</span>
              <button
                type="button"
                onClick={onClearAllSheets}
                className="text-[#6e6e73] hover:underline"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {worksheets.map((sheet) => {
              const isSelected = selectedSheets.includes(sheet.name);
              return (
                <button
                  key={sheet.name}
                  type="button"
                  onClick={() => onToggleSheet(sheet.name)}
                  className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-apple-pill text-[12px] font-medium transition-all ${
                    isSelected
                      ? 'bg-[#1d1d1f] text-white'
                      : 'bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[#6e6e73]'
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
                  <span>{sheet.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Date Scope Selector */}
        <div className="pt-4 border-t border-[#f5f5f7]">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
            <h4 className="text-[15px] font-semibold text-[#1d1d1f]">
              Date Range & Period Scope
            </h4>

            {/* Segmented Control for Date Type */}
            <div className="inline-flex p-1 bg-[#e5e5ea] rounded-apple-pill self-start sm:self-auto select-none">
              {dateScopes.map((scope) => (
                <button
                  key={scope.id}
                  type="button"
                  onClick={() => setSelectionType(scope.id)}
                  className={`px-3 py-1 text-[12px] font-medium rounded-apple-pill transition-all ${
                    selectionType === scope.id
                      ? 'bg-white text-[#1d1d1f] shadow-xs'
                      : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                  }`}
                >
                  {scope.label}
                </button>
              ))}
            </div>
          </div>

          {/* Date Dynamic Input Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            {selectionType === 'range' && (
              <>
                <div>
                  <label className="block text-[11px] font-medium text-[#6e6e73] mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full h-9 px-3 bg-white border border-[#d2d2d7] rounded-apple-sm text-[13px] text-[#1d1d1f] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/30"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#6e6e73] mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full h-9 px-3 bg-white border border-[#d2d2d7] rounded-apple-sm text-[13px] text-[#1d1d1f] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/30"
                  />
                </div>
              </>
            )}

            {selectionType === 'daily' && (
              <div>
                <label className="block text-[11px] font-medium text-[#6e6e73] mb-1">
                  Specific Interruption Date
                </label>
                <select
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full h-9 px-3 bg-white border border-[#d2d2d7] rounded-apple-sm text-[13px] text-[#1d1d1f] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/30"
                >
                  {availableDates.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {selectionType === 'weekly' && (
              <div>
                <label className="block text-[11px] font-medium text-[#6e6e73] mb-1">
                  Week Start Date (7 Days)
                </label>
                <input
                  type="date"
                  value={weekStartDate}
                  onChange={(e) => setWeekStartDate(e.target.value)}
                  className="w-full h-9 px-3 bg-white border border-[#d2d2d7] rounded-apple-sm text-[13px] text-[#1d1d1f] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/30"
                />
              </div>
            )}

            {selectionType === 'month' && (
              <div>
                <label className="block text-[11px] font-medium text-[#6e6e73] mb-1">
                  Reporting Month
                </label>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="w-full h-9 px-3 bg-white border border-[#d2d2d7] rounded-apple-sm text-[13px] text-[#1d1d1f] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/30"
                >
                  {availableMonths.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {selectionType === 'all' && (
              <div className="sm:col-span-2 text-[13px] text-[#6e6e73] flex items-center pt-2">
                <span>All {files.length} uploaded workbooks will be consolidated sequentially.</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 3: STACKED FILTER BUILDER */}
      <div className="bg-white rounded-apple-md border border-[#d2d2d7] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-[#0071e3]" />
            <h3 className="text-[17px] font-semibold text-[#1d1d1f] tracking-tight">
              Filter Rows
            </h3>
          </div>

          <div className="flex items-center space-x-3 text-[12px]">
            <span className="text-[#6e6e73]">
              Active sheet:{' '}
              <strong className="text-[#1d1d1f] font-medium">{activeWorksheet}</strong>
            </span>
            <button
              type="button"
              onClick={onResetFilters}
              className="text-[#ff3b30] hover:underline font-medium"
            >
              Reset all
            </button>
          </div>
        </div>

        {/* Filter Rows Stack */}
        <div className="space-y-2.5">
          {filterRules.map((rule) => (
            <div
              key={rule.id}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2 bg-[#f5f5f7] rounded-apple-sm items-center"
            >
              {/* Column Dropdown */}
              <div className="sm:col-span-4">
                <select
                  value={rule.column}
                  onChange={(e) => handleUpdateFilterRule(rule.id, 'column', e.target.value)}
                  className="w-full h-9 px-3 bg-white border border-[#d2d2d7] rounded-apple-sm text-[13px] text-[#1d1d1f] focus:outline-none focus:ring-1 focus:ring-[#0071e3]"
                >
                  <option value="NAME OF FEEDER">NAME OF FEEDER</option>
                  <option value="NAME OF PSS/GSS">NAME OF PSS/GSS</option>
                  <option value="NAME OF DIVISION">NAME OF DIVISION</option>
                  <option value="INTERRUPTION TYPE">INTERRUPTION TYPE</option>
                  <option value="INTERRUPTION DATE">INTERRUPTION DATE</option>
                  <option value="CIRCLE">CIRCLE</option>
                  <option value="LOCATION">LOCATION</option>
                  <option value="REMARKS">REMARKS</option>
                  {previewData.headers?.map((h) => (
                    <option key={`rule_${h}`} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              </div>

              {/* Operator */}
              <div className="sm:col-span-3">
                <select
                  value={rule.operator}
                  onChange={(e) => handleUpdateFilterRule(rule.id, 'operator', e.target.value)}
                  className="w-full h-9 px-3 bg-white border border-[#d2d2d7] rounded-apple-sm text-[13px] text-[#1d1d1f] focus:outline-none focus:ring-1 focus:ring-[#0071e3]"
                >
                  <option value="contains">contains</option>
                  <option value="equals">equals</option>
                  <option value="starts_with">starts with</option>
                </select>
              </div>

              {/* Value Input */}
              <div className="sm:col-span-4">
                <input
                  type="text"
                  placeholder="Filter value..."
                  value={rule.value}
                  onChange={(e) => handleUpdateFilterRule(rule.id, 'value', e.target.value)}
                  className="w-full h-9 px-3 bg-white border border-[#d2d2d7] rounded-apple-sm text-[13px] text-[#1d1d1f] placeholder-[#86868b] focus:outline-none focus:ring-1 focus:ring-[#0071e3]"
                />
              </div>

              {/* Remove Button */}
              <div className="sm:col-span-1 flex justify-center">
                <button
                  type="button"
                  onClick={() => handleRemoveFilterRule(rule.id)}
                  className="p-1.5 text-[#86868b] hover:text-[#ff3b30] rounded-full hover:bg-white transition-colors"
                  title="Remove filter"
                >
                  <Trash2 className="w-4 h-4 stroke-[1.5]" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Add Filter Tertiary Button */}
        <div>
          <button
            type="button"
            onClick={handleAddFilterRule}
            className="inline-flex items-center space-x-1.5 text-[13px] font-medium text-[#0071e3] hover:underline py-1"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Add filter rule</span>
          </button>
        </div>
      </div>

      {/* SECTION 4: APPLE DATA PREVIEW TABLE */}
      <div className="space-y-3">
        {/* Table Top Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-1">
          {/* Worksheet Switcher Pills */}
          <div className="flex items-center space-x-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            {worksheets.map((ws) => (
              <button
                key={ws.name}
                type="button"
                onClick={() => {
                  setActiveWorksheet(ws.name);
                  onResetFilters();
                }}
                className={`px-3 py-1 text-[12px] font-medium rounded-apple-pill whitespace-nowrap transition-all ${
                  activeWorksheet === ws.name
                    ? 'bg-[#0071e3] text-white shadow-xs'
                    : 'bg-white text-[#6e6e73] hover:text-[#1d1d1f] border border-[#d2d2d7]'
                }`}
              >
                {ws.name}
              </button>
            ))}
          </div>

          {/* Quick Search Spotlight Input */}
          <div className="relative w-full sm:w-[260px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#86868b]" />
            <input
              type="text"
              placeholder="Search records..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full h-8 pl-8 pr-3 bg-white border border-[#d2d2d7] rounded-apple-pill text-[12px] text-[#1d1d1f] placeholder-[#86868b] focus:outline-none focus:ring-2 focus:ring-[#0071e3]/30"
            />
          </div>
        </div>

        {/* Data Table Card Container (border-radius: 20px) */}
        <div className="bg-white rounded-apple-md border border-[#d2d2d7] overflow-hidden shadow-xs">
          <div className="overflow-x-auto max-h-[520px] relative apple-scrollbar">
            <table className="w-full border-collapse text-left">
              {/* Sticky Headers: #f5f5f7 background, 12px semibold muted, NO UPPERCASE */}
              <thead className="sticky top-0 z-20 bg-[#f5f5f7] border-b border-[#d2d2d7]">
                <tr>
                  <th className="py-3 px-4 text-[12px] font-semibold text-[#6e6e73] tracking-normal select-none w-14">
                    #
                  </th>
                  {previewData.headers?.map((header) => {
                    const isSorted = sortBy === header;
                    return (
                      <th
                        key={header}
                        onClick={() => onColumnHeaderSort(header)}
                        className="py-3 px-4 text-[12px] font-semibold text-[#6e6e73] tracking-normal cursor-pointer hover:text-[#1d1d1f] transition-colors select-none whitespace-nowrap"
                      >
                        <div className="inline-flex items-center space-x-1.5">
                          <span>{formatHeaderLabel(header)}</span>
                          <ArrowUpDown
                            className={`w-3 h-3 ${
                              isSorted ? 'text-[#0071e3]' : 'text-[#86868b]/60'
                            }`}
                          />
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>

              {/* Table Rows: 44px height, light divider 1px #f5f5f7 */}
              <tbody className="divide-y divide-[#f5f5f7] text-[13px] text-[#1d1d1f]">
                {previewData.records && previewData.records.length > 0 ? (
                  previewData.records.map((row, idx) => {
                    const rowNumber = (page - 1) * pageSize + idx + 1;
                    return (
                      <tr
                        key={row._uniqueKey || idx}
                        className="h-[44px] hover:bg-[#fbfbfd] transition-colors"
                      >
                        <td className="py-2.5 px-4 text-[12px] text-[#86868b] font-mono">
                          {rowNumber}
                        </td>
                        {previewData.headers?.map((h) => {
                          const val = row[h];
                          const isNum = isNumericValue(val);
                          return (
                            <td
                              key={`${idx}_${h}`}
                              className={`py-2.5 px-4 whitespace-nowrap text-[13px] ${
                                isNum ? 'text-right font-mono' : 'text-left'
                              }`}
                            >
                              {val !== undefined && val !== null && String(val).trim() !== '' ? (
                                String(val)
                              ) : (
                                <span className="text-[#86868b]/40 italic">—</span>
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
                      className="py-14 text-center"
                    >
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <TableIcon className="w-8 h-8 text-[#86868b]/40 stroke-[1.2]" />
                        <p className="text-[14px] font-medium text-[#1d1d1f]">
                          No records match the current filters
                        </p>
                        <p className="text-[12px] text-[#6e6e73]">
                          Try adjusting search terms or clearing column filters.
                        </p>
                        <button
                          type="button"
                          onClick={onResetFilters}
                          className="mt-2 text-[12px] font-medium text-[#0071e3] hover:underline"
                        >
                          Clear all filters
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer: Row count indicator and Apple Pagination Pills */}
          <div className="p-4 bg-white border-t border-[#d2d2d7] flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px]">
            <div className="text-[#6e6e73] select-none">
              Showing{' '}
              <strong className="font-semibold text-[#1d1d1f]">
                {previewData.totalCount > 0
                  ? (page - 1) * pageSize + 1
                  : 0}
              </strong>
              –
              <strong className="font-semibold text-[#1d1d1f]">
                {Math.min(page * pageSize, previewData.totalCount)}
              </strong>{' '}
              of{' '}
              <strong className="font-semibold text-[#1d1d1f]">
                {previewData.totalCount.toLocaleString()}
              </strong>{' '}
              records
            </div>

            {/* Pagination Controls */}
            <div className="flex items-center space-x-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
                className="w-8 h-8 rounded-full border border-[#d2d2d7] flex items-center justify-center text-[#1d1d1f] hover:bg-[#f5f5f7] disabled:opacity-30 disabled:pointer-events-none transition-all"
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
                className="w-8 h-8 rounded-full border border-[#d2d2d7] flex items-center justify-center text-[#1d1d1f] hover:bg-[#f5f5f7] disabled:opacity-30 disabled:pointer-events-none transition-all"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

