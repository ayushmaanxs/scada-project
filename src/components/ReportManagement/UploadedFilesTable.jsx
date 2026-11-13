import React, { useState } from 'react';
import { FileSpreadsheet, Trash2, AlertTriangle, CheckSquare, Square, Search } from 'lucide-react';

const STANDARD_SHEET_NAMES = [
  'DAILY REPORT',
  'BD',
  '33KV SD,BD TRIP REPORT',
  'conductor snap',
  'LOAD SHEET',
  'Sheet1',
  'MASTER DATA NEW',
];

export default function UploadedFilesTable({
  files = [],
  selectedFileIds = [],
  onToggleSelect,
  onSelectAll,
  onDeselectAll,
  onRemoveFile,
}) {
  const [filterQuery, setFilterQuery] = useState('');

  if (files.length === 0) return null;

  const filteredFiles = files.filter(f =>
    f.filename.toLowerCase().includes(filterQuery.toLowerCase()) ||
    (f.reportDate && f.reportDate.includes(filterQuery))
  );

  const allSelected = filteredFiles.length > 0 && filteredFiles.every(f => selectedFileIds.includes(f.id));

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div className="bg-white rounded border border-graphite-250 shadow-subtle overflow-hidden">
      {/* Table Toolbar */}
      <div className="p-4 border-b border-graphite-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-50">
        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={allSelected ? onDeselectAll : onSelectAll}
            className="inline-flex items-center space-x-2 text-sm text-charcoal-900 hover:text-charcoal-950 font-semibold"
          >
            {allSelected ? (
              <CheckSquare className="w-4 h-4 text-mutedgreen-700" />
            ) : (
              <Square className="w-4 h-4 text-graphite-400" />
            )}
            <span>{allSelected ? 'Deselect All' : 'Select All'}</span>
          </button>

          <span className="text-graphite-300">|</span>

          <span className="text-sm text-graphite-600 font-mono">
            <strong className="text-charcoal-900">{selectedFileIds.length}</strong> of {files.length} selected for merge
          </span>
        </div>

        {/* Search within files */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-graphite-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Search filenames or dates..."
            className="w-full pl-9 pr-3 py-1.5 bg-white border border-graphite-300 rounded text-sm text-charcoal-900 placeholder:text-graphite-400 focus:outline-none focus:border-graphite-600 shadow-inner"
          />
        </div>
      </div>

      {/* Grid Table */}
      <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
        <table className="w-full text-left text-sm border-collapse">
          <thead className="bg-surface-200 text-charcoal-800 font-bold sticky top-0 z-10 border-b border-graphite-300 uppercase tracking-wider text-xs select-none">
            <tr>
              <th className="py-3 px-3.5 w-12 text-center">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={allSelected ? onDeselectAll : onSelectAll}
                  className="rounded border-graphite-300 text-mutedgreen-700 focus:ring-0 cursor-pointer w-4 h-4"
                />
              </th>
              <th className="py-3 px-3.5">Filename</th>
              <th className="py-3 px-3.5 font-mono">Extracted Date</th>
              <th className="py-3 px-3.5 font-mono text-right">Size</th>
              <th className="py-3 px-3.5 font-mono text-right">Records</th>
              <th className="py-3 px-3.5">Worksheets Present</th>
              <th className="py-3 px-3.5">Status</th>
              <th className="py-3 px-3.5 w-14 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-graphite-150 text-charcoal-900 font-normal">
            {filteredFiles.map((file) => {
              const isSelected = selectedFileIds.includes(file.id);
              return (
                <tr
                  key={file.id}
                  className={`hover:bg-surface-50 transition-colors ${
                    isSelected ? 'bg-surface-50/90' : ''
                  }`}
                >
                  <td className="py-2.5 px-3.5 text-center">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onToggleSelect(file.id)}
                      className="rounded border-graphite-300 text-mutedgreen-700 focus:ring-0 cursor-pointer w-4 h-4"
                    />
                  </td>
                  <td className="py-2.5 px-3.5 font-medium">
                    <div className="flex items-center space-x-2">
                      <FileSpreadsheet className="w-4 h-4 text-mutedgreen-700 flex-shrink-0" />
                      <span className="truncate max-w-[260px] sm:max-w-xs text-sm" title={file.filename}>
                        {file.filename}
                      </span>
                      {file.isDuplicate && (
                        <span
                          className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded text-xs bg-amber-100 border border-amber-300 text-amber-900 font-semibold"
                          title="Warning: Duplicate filename detected in workspace"
                        >
                          <AlertTriangle className="w-3 h-3 text-amber-700" />
                          <span>DUPLICATE</span>
                        </span>
                      )}
                      {file.sheetNames && file.sheetNames.length > 0 && !file.sheetNames.some(s => STANDARD_SHEET_NAMES.includes(s)) && (
                        <span
                          className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-amber-50 border border-amber-300 text-amber-900 font-mono font-semibold"
                          title="This workbook contains non-standard worksheet names"
                        >
                          NON-STANDARD
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3.5 font-mono">
                    {file.reportDate ? (
                      <span className="px-2.5 py-1 rounded bg-surface-100 border border-graphite-250 text-charcoal-900 text-xs font-semibold">
                        {file.reportDate}
                      </span>
                    ) : (
                      <span className="text-graphite-400 italic text-xs">Not extracted</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3.5 font-mono text-right text-graphite-600 text-sm">
                    {formatFileSize(file.fileSize)}
                  </td>
                  <td className="py-2.5 px-3.5 font-mono text-right font-semibold text-charcoal-900 text-sm">
                    {file.totalRecords.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3.5">
                    <div className="flex flex-wrap gap-1 max-w-[240px]">
                      {file.sheetNames?.map((s) => {
                        const isStandard = STANDARD_SHEET_NAMES.includes(s);
                        return (
                          <span
                            key={s}
                            className={`px-1.5 py-0.5 rounded text-xs font-mono truncate max-w-[105px] ${
                              isStandard
                                ? 'bg-surface-100 border border-graphite-200 text-graphite-600'
                                : 'bg-amber-50 border border-amber-300 text-amber-900 font-medium'
                            }`}
                            title={isStandard ? s : `Non-standard worksheet: ${s}`}
                          >
                            {s}
                          </span>
                        );
                      })}
                    </div>
                  </td>
                  <td className="py-2.5 px-3.5">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-mutedgreen-100 text-mutedgreen-800 border border-mutedgreen-300 font-mono">
                      {file.status || 'Ready'}
                    </span>
                  </td>
                  <td className="py-2.5 px-3.5 text-center">
                    <button
                      type="button"
                      onClick={() => onRemoveFile(file.id)}
                      className="text-graphite-400 hover:text-red-700 p-1.5 rounded hover:bg-red-50 transition-colors"
                      title="Remove file"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
