import React, { useState, useMemo } from 'react';
import AppleNavbar from './components/AppleNavbar';
import AppleUploadPanel from './components/AppleUploadPanel';
import AppleMergePanel from './components/AppleMergePanel';
import AppleFilterPanel from './components/AppleFilterPanel';
import AppleHistoryPanel from './components/AppleHistoryPanel';
import AppleFooter from './components/AppleFooter';
import AppleToast from './components/AppleToast';

import {
  STANDARD_WORKSHEETS,
  parseWorkbookArrayBuffer,
  mergeWorkbooksClientSide,
  exportFilteredClientSide,
  downloadBlob,
  analyzeDateContinuity,
} from './services/clientExcelEngine';

export default function App() {
  // Navigation: 'management' (Upload & Merge) | 'filter' (Sort & Filter) | 'history' (Merged Files)
  const [activeTab, setActiveTab] = useState('management');

  // Files & Memory Data
  const [files, setFiles] = useState([]);
  const [selectedFileIds, setSelectedFileIds] = useState([]);
  const [dateAnalysis, setDateAnalysis] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  // Selected Worksheets for Merge
  const [selectedSheets, setSelectedSheets] = useState([
    'DAILY REPORT',
    'BD',
    '33KV SD,BD TRIP REPORT',
    'conductor snap',
  ]);

  // Merge Configuration
  const [selectionType, setSelectionType] = useState('all'); // 'all' | 'range' | 'month' | 'daily' | 'weekly'
  const [selectedDate, setSelectedDate] = useState('');
  const [weekStartDate, setWeekStartDate] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('2026-09');
  const [isMerging, setIsMerging] = useState(false);
  const [mergeResult, setMergeResult] = useState(null);
  const [mergedReports, setMergedReports] = useState([]);

  // Sort & Filter / Preview State
  const [activeWorksheet, setActiveWorksheet] = useState('DAILY REPORT');
  const [activeFileSource, setActiveFileSource] = useState('all');
  const [filters, setFilters] = useState({});
  const [sortBy, setSortBy] = useState('');
  const [sortOrder, setSortOrder] = useState('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [searchQuery, setSearchQuery] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  // Translucent Toast
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  // Derive dynamic list of worksheets (Standard 7 + any non-standard sheets found in files)
  const worksheets = useMemo(() => {
    const list = [...STANDARD_WORKSHEETS];
    const known = new Set(STANDARD_WORKSHEETS.map((w) => w.name.toLowerCase()));

    files.forEach((file) => {
      if (file.sheetNames && Array.isArray(file.sheetNames)) {
        file.sheetNames.forEach((name) => {
          if (!known.has(name.toLowerCase())) {
            known.add(name.toLowerCase());
            const summary = file.sheetSummaries?.find(
              (s) => s.sheetName.toLowerCase() === name.toLowerCase()
            );
            const cat = summary ? summary.category : 'generic';
            list.push({
              id: name,
              name,
              description: `Detected in "${file.filename}". Non-standard schema.`,
              type: cat.startsWith('interruption')
                ? 'interruption'
                : cat === 'load_sheet'
                ? 'load'
                : 'custom',
              isCustom: true,
            });
          }
        });
      }
    });

    return list;
  }, [files]);

  // Handle Upload of files or folders directly in browser
  const handleFilesSelected = async (fileList) => {
    if (!fileList || fileList.length === 0) return;
    setIsUploading(true);

    try {
      const newlyLoaded = [];
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        if (!file.name.match(/\.(xlsx|xls)$/i)) continue;
        const ab = await file.arrayBuffer();
        const parsed = await parseWorkbookArrayBuffer(ab, file.name);
        newlyLoaded.push(parsed);
      }

      if (newlyLoaded.length === 0) {
        showToast('No valid .xlsx or .xls Excel files selected.', 'error');
        setIsUploading(false);
        return;
      }

      const combined = [...files, ...newlyLoaded];

      // Flag duplicates
      const nameCounts = {};
      combined.forEach((f) => {
        nameCounts[f.filename] = (nameCounts[f.filename] || 0) + 1;
      });
      combined.forEach((f) => {
        f.isDuplicate = nameCounts[f.filename] > 1;
      });

      combined.sort((a, b) => {
        if (a.isoDate && b.isoDate) return a.isoDate.localeCompare(b.isoDate);
        return a.filename.localeCompare(b.filename);
      });

      setFiles(combined);
      setSelectedFileIds(combined.map((f) => f.id));

      const analysis = analyzeDateContinuity(combined);
      setDateAnalysis(analysis);

      if (analysis.dateRange && !startDate) {
        setStartDate(combined[0]?.isoDate || '');
        setEndDate(combined[combined.length - 1]?.isoDate || '');
        setSelectedDate(combined[0]?.isoDate || '');
        setWeekStartDate(combined[0]?.isoDate || '');
      }

      showToast(`Loaded ${newlyLoaded.length} Excel workbook(s) in-memory.`);
    } catch (e) {
      console.error('Upload parsing error:', e);
      showToast(`Error reading workbooks: ${e.message}`, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  // Remove File
  const handleRemoveFile = (id) => {
    const updated = files.filter((f) => f.id !== id);
    setFiles(updated);
    setSelectedFileIds((prev) => prev.filter((i) => i !== id));
    const analysis = analyzeDateContinuity(updated);
    setDateAnalysis(analysis);
    showToast('Workbook removed.');
  };

  // Clear Session Files
  const handleClearFiles = () => {
    if (files.length === 0 && mergedReports.length === 0) return;
    if (!window.confirm('Reset all loaded reports and start fresh?')) return;
    setFiles([]);
    setSelectedFileIds([]);
    setDateAnalysis(null);
    setMergeResult(null);
    showToast('Session reset.');
  };

  // Worksheet Selection Toggles
  const handleToggleSheet = (sheetName) => {
    setSelectedSheets((prev) =>
      prev.includes(sheetName) ? prev.filter((s) => s !== sheetName) : [...prev, sheetName]
    );
  };

  const handleSelectAllSheets = () => {
    setSelectedSheets(worksheets.map((w) => w.name));
  };

  const handleSelectInterruptionOnly = () => {
    setSelectedSheets(['DAILY REPORT', 'BD', '33KV SD,BD TRIP REPORT', 'conductor snap']);
  };

  const handleClearAllSheets = () => {
    setSelectedSheets([]);
  };

  // Core Merge Action (Multiple buttons trigger this with optional specific type)
  const handleMerge = async (overrideType) => {
    const typeToUse = overrideType || selectionType;
    if (files.length === 0) {
      showToast('Please upload daily Excel files first.', 'error');
      return;
    }

    if (selectedSheets.length === 0) {
      showToast('Please select at least one worksheet to include.', 'error');
      return;
    }

    setIsMerging(true);
    try {
      let targetFiles = [];
      if (typeToUse === 'daily' && selectedDate) {
        targetFiles = files.filter(
          (f) => f.isoDate === selectedDate || f.reportDate === selectedDate
        );
      } else if (typeToUse === 'weekly' && weekStartDate) {
        const start = new Date(`${weekStartDate}T00:00:00Z`);
        const end = new Date(start);
        end.setUTCDate(end.getUTCDate() + 6);
        const endIso = end.toISOString().split('T')[0];
        targetFiles = files.filter(
          (f) => f.isoDate && f.isoDate >= weekStartDate && f.isoDate <= endIso
        );
      } else if (typeToUse === 'range') {
        targetFiles = files.filter((f) => {
          if (!f.isoDate) return false;
          if (startDate && f.isoDate < startDate) return false;
          if (endDate && f.isoDate > endDate) return false;
          return true;
        });
      } else if (typeToUse === 'month' && selectedMonth) {
        targetFiles = files.filter((f) => f.isoDate && f.isoDate.startsWith(selectedMonth));
      } else {
        // 'all' files
        targetFiles = [...files];
      }

      if (targetFiles.length === 0) {
        showToast('No workbooks match the selected date or file criteria.', 'error');
        setIsMerging(false);
        return;
      }

      const result = await mergeWorkbooksClientSide(targetFiles, selectedSheets);

      const mergedRecord = {
        id: `merged_${Date.now()}`,
        workbookName: result.filename,
        filename: result.filename,
        blob: result.blob,
        totalFilesMerged: targetFiles.length,
        totalRows: result.stats.totalRows,
        sheetStats: result.stats.sheets,
        stats: result.stats,
        dateRange: result.stats.dateRange,
        includedWorksheets: selectedSheets,
        createdAt: new Date().toISOString(),
      };

      setMergedReports((prev) => [mergedRecord, ...prev]);
      setMergeResult(mergedRecord);

      // Auto download immediately
      downloadBlob(result.blob, result.filename);

      showToast(
        `Merged ${result.stats.totalRows.toLocaleString()} rows into ${result.filename}!`
      );
    } catch (e) {
      console.error('Merge error:', e);
      showToast(`Consolidation error: ${e.message}`, 'error');
    } finally {
      setIsMerging(false);
    }
  };

  // Preview Data, Filtering, Sorting and Pagination
  const previewData = useMemo(() => {
    let sourceRecords = [];
    let sourceHeaders = [];

    if (activeFileSource.startsWith('merged_')) {
      const merged = mergedReports.find((m) => (m.id || m.filename) === activeFileSource);
      if (merged) {
        files.forEach((f) => {
          const ps = f.parsedSheets?.[activeWorksheet];
          if (ps && ps.records) {
            if (sourceHeaders.length === 0 && ps.headers && ps.headers.length > 0) {
              sourceHeaders = ps.headers;
            }
            sourceRecords.push(...ps.records);
          }
        });
      }
    } else if (activeFileSource !== 'all') {
      const targetFile = files.find((f) => f.id === activeFileSource);
      if (targetFile && targetFile.parsedSheets && targetFile.parsedSheets[activeWorksheet]) {
        sourceRecords = targetFile.parsedSheets[activeWorksheet].records || [];
        sourceHeaders = targetFile.parsedSheets[activeWorksheet].headers || [];
      }
    } else {
      // 'all' files
      files.forEach((f) => {
        const ps = f.parsedSheets?.[activeWorksheet];
        if (ps && ps.records) {
          if (sourceHeaders.length === 0 && ps.headers && ps.headers.length > 0) {
            sourceHeaders = ps.headers;
          }
          sourceRecords.push(...ps.records);
        }
      });
    }

    if (sourceHeaders.length === 0 && sourceRecords.length > 0) {
      sourceHeaders = Object.keys(sourceRecords[0]).filter(
        (k) => !k.startsWith('_') && k !== 'sheetName'
      );
    }

    // Dynamic Filter Options
    const filterOptions = {
      feeders: Array.from(
        new Set(sourceRecords.map((r) => r['NAME OF FEEDER'] || r['Name of Feeder']).filter(Boolean))
      ).sort(),
      pss: Array.from(
        new Set(sourceRecords.map((r) => r['NAME OF PSS/GSS'] || r['Name of PSS/GSS']).filter(Boolean))
      ).sort(),
      divisions: Array.from(
        new Set(sourceRecords.map((r) => r['NAME OF DIVISION'] || r['Name of Division']).filter(Boolean))
      ).sort(),
      interruptionTypes: Array.from(
        new Set(sourceRecords.map((r) => r['INTERRUPTION TYPE']).filter(Boolean))
      ).sort(),
      circles: Array.from(
        new Set(sourceRecords.map((r) => r['CIRCLE'] || r['SD TAKEN BY-JEE/AEE/EEE']).filter(Boolean))
      ).sort(),
      reportDates: Array.from(
        new Set(sourceRecords.map((r) => r['Report Date']).filter(Boolean))
      ).sort(),
    };

    // Filter Logic
    let filtered = sourceRecords.filter((row) => {
      // Global Search
      if (searchQuery && searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matches = Object.values(row).some((v) =>
          String(v || '').toLowerCase().includes(q)
        );
        if (!matches) return false;
      }

      // Column Filters
      for (const [key, val] of Object.entries(filters)) {
        if (!val || !val.trim()) continue;
        const rowVal = String(row[key] || '').toLowerCase();
        if (!rowVal.includes(val.toLowerCase())) {
          return false;
        }
      }

      return true;
    });

    // Sort Logic
    if (sortBy) {
      filtered.sort((a, b) => {
        let va = a[sortBy] !== undefined ? a[sortBy] : '';
        let vb = b[sortBy] !== undefined ? b[sortBy] : '';

        const na = Number(va);
        const nb = Number(vb);
        if (!isNaN(na) && !isNaN(nb) && va !== '' && vb !== '') {
          return sortOrder === 'asc' ? na - nb : nb - na;
        }

        const cmp = String(va).localeCompare(String(vb));
        return sortOrder === 'asc' ? cmp : -cmp;
      });
    }

    const totalCount = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

    return {
      headers: sourceHeaders,
      records: paginated,
      allFiltered: filtered,
      totalCount,
      totalPages,
      filterOptions,
    };
  }, [
    files,
    mergedReports,
    activeFileSource,
    activeWorksheet,
    filters,
    searchQuery,
    sortBy,
    sortOrder,
    page,
    pageSize,
  ]);

  // Export Filtered Action (ExcelJS)
  const handleExportFiltered = async () => {
    setIsExporting(true);
    try {
      if (!previewData.allFiltered || previewData.allFiltered.length === 0) {
        showToast('No records match current filter to export.', 'error');
        setIsExporting(false);
        return;
      }

      const { blob, filename } = await exportFilteredClientSide(
        activeWorksheet,
        previewData.headers,
        previewData.allFiltered,
        JSON.stringify(filters)
      );

      downloadBlob(blob, filename);
      showToast(`Exported ${previewData.allFiltered.length.toLocaleString()} rows to ${filename}`);
    } catch (e) {
      console.error('Export error:', e);
      showToast(`Export failed: ${e.message}`, 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleFilterChange = (key, val) => {
    setFilters((prev) => ({
      ...prev,
      [key]: val,
    }));
    setPage(1);
  };

  const handleResetFilters = () => {
    setFilters({});
    setSearchQuery('');
    setSortBy('');
    setPage(1);
    showToast('Filters reset.');
  };

  const handleColumnHeaderSort = (column) => {
    if (sortBy === column) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };

  // Derive available months from loaded files
  const availableMonths = useMemo(() => {
    return Array.from(
      new Set(
        files
          .map((f) => f.isoDate && f.isoDate.substring(0, 7))
          .filter(Boolean)
      )
    )
      .sort()
      .map((m) => {
        const [year, month] = m.split('-');
        const dateObj = new Date(Number(year), Number(month) - 1, 1);
        const label = dateObj.toLocaleString('en-US', { month: 'long', year: 'numeric' });
        return { value: m, label };
      });
  }, [files]);

  const availableDates = useMemo(() => {
    return files
      .map((f) => f.isoDate)
      .filter(Boolean)
      .sort();
  }, [files]);

  return (
    <div className="min-h-screen bg-[#f5f5f7] flex flex-col font-sans text-[#1d1d1f] antialiased selection:bg-[#0071e3] selection:text-white">
      {/* 48px Apple Translucent Top Bar */}
      <AppleNavbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        filesCount={files.length}
        mergedCount={mergedReports.length}
        onResetSession={handleClearFiles}
        onQuickMerge={() => handleMerge('all')}
        isMerging={isMerging}
      />

      {/* Main Workspace Area */}
      <main className="flex-1 w-full max-w-[1200px] mx-auto px-3 sm:px-6 pt-3.5 sm:pt-6 pb-8 sm:pb-12">
        {/* ====================================================================
            TAB 1: UPLOAD & MERGE (Direct, Clean, Multiple Merge Buttons!)
            ==================================================================== */}
        {activeTab === 'management' && (
          <div className="space-y-4 sm:space-y-6">
            {/* Upload Area & Worksheets Selector */}
            <AppleUploadPanel
              files={files}
              onFilesSelected={handleFilesSelected}
              onRemoveFile={handleRemoveFile}
              onClearFiles={handleClearFiles}
              isUploading={isUploading}
              dateAnalysis={dateAnalysis}
              worksheets={worksheets}
              selectedSheets={selectedSheets}
              onToggleSheet={handleToggleSheet}
              onSelectAllSheets={handleSelectAllSheets}
              onSelectInterruptionOnly={handleSelectInterruptionOnly}
              onClearAllSheets={handleClearAllSheets}
            />

            {/* Clear Merge Panel with Multiple Distinct Merge Buttons */}
            <AppleMergePanel
              filesCount={files.length}
              selectedSheets={selectedSheets}
              selectionType={selectionType}
              setSelectionType={setSelectionType}
              selectedDate={selectedDate}
              setSelectedDate={setSelectedDate}
              weekStartDate={weekStartDate}
              setWeekStartDate={setWeekStartDate}
              startDate={startDate}
              setStartDate={setStartDate}
              endDate={endDate}
              setEndDate={setEndDate}
              selectedMonth={selectedMonth}
              setSelectedMonth={setSelectedMonth}
              availableMonths={availableMonths}
              availableDates={availableDates}
              onMerge={handleMerge}
              isMerging={isMerging}
              mergeResult={mergeResult}
              onDownloadMerged={(blob, name) => downloadBlob(blob, name)}
              onGoToFilter={() => setActiveTab('filter')}
            />
          </div>
        )}

        {/* ====================================================================
            TAB 2: SORT & FILTER (Worksheet Switcher, Filters & Apple Table)
            ==================================================================== */}
        {activeTab === 'filter' && (
          <AppleFilterPanel
            worksheets={worksheets}
            activeWorksheet={activeWorksheet}
            setActiveWorksheet={setActiveWorksheet}
            files={files}
            activeFileSource={activeFileSource}
            setActiveFileSource={setActiveFileSource}
            mergedReports={mergedReports}
            previewData={previewData}
            filters={filters}
            onFilterChange={handleFilterChange}
            onResetFilters={handleResetFilters}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onColumnHeaderSort={handleColumnHeaderSort}
            page={page}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onExportFiltered={handleExportFiltered}
            isExporting={isExporting}
          />
        )}

        {/* ====================================================================
            TAB 3: MERGED FILES (Session Merged Reports with 1-Click Downloads)
            ==================================================================== */}
        {activeTab === 'history' && (
          <AppleHistoryPanel
            reports={mergedReports}
            onDownload={(blob, name) => downloadBlob(blob, name)}
            onViewInFilter={(mergedId) => {
              setActiveFileSource(mergedId);
              setActiveTab('filter');
            }}
            onClearHistory={() => setMergedReports([])}
          />
        )}
      </main>

      {/* Clean 1-Line Apple Footer */}
      <AppleFooter />

      {/* Translucent Pill Toast */}
      {toast && (
        <AppleToast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
