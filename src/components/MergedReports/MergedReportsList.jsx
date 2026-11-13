import React from 'react';
import { Download, FileSpreadsheet, Layers, Clock, Calendar, CheckCircle2, Trash2 } from 'lucide-react';

export default function MergedReportsList({
  reports = [],
  onDownload,
  onClearHistory,
}) {
  if (reports.length === 0) {
    return (
      <div className="bg-white rounded border border-graphite-250 shadow-subtle p-8 sm:p-12 text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-surface-200 border border-graphite-300 flex items-center justify-center text-graphite-500 mx-auto">
          <Layers className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-charcoal-900">No Consolidated Reports Yet</h3>
        <p className="text-sm text-graphite-500 max-w-md mx-auto">
          Go to <strong className="text-charcoal-800">Report Management</strong>, select your target date range and worksheets, and click "Merge & Consolidate Workbooks".
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded border border-graphite-250 shadow-subtle overflow-hidden space-y-0">
      {/* Header bar */}
      <div className="p-4 sm:p-5 border-b border-graphite-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-50">
        <div>
          <h2 className="text-base font-bold text-charcoal-900 tracking-wide uppercase flex items-center space-x-2">
            <Layers className="w-4 h-4 text-mutedgreen-700" />
            <span>Consolidated Operational Reports Repository</span>
          </h2>
          <p className="text-sm text-graphite-600 mt-0.5">
            Consolidated multi-sheet Excel files generated in active session.
          </p>
        </div>

        {reports.length > 0 && onClearHistory && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 text-xs text-graphite-600 hover:text-red-700 hover:bg-red-50 rounded border border-graphite-300 hover:border-red-200 font-mono transition-colors self-start sm:self-center"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {/* Reports Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse">
          <thead className="bg-surface-200 text-charcoal-800 font-bold border-b border-graphite-300 uppercase tracking-wider text-xs select-none">
            <tr>
              <th className="py-3 px-4">Workbook Filename</th>
              <th className="py-3 px-4 font-mono">Date Range</th>
              <th className="py-3 px-4 font-mono text-right">Merged Files</th>
              <th className="py-3 px-4 font-mono text-right">Total Rows</th>
              <th className="py-3 px-4">Included Worksheets</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-graphite-150 text-charcoal-900 font-normal">
            {reports.map((report) => (
              <tr key={report.id || report.workbookName || report.filename} className="hover:bg-surface-50 transition-colors">
                <td className="py-3 px-4 font-medium">
                  <div className="flex items-center space-x-2">
                    <FileSpreadsheet className="w-4 h-4 text-mutedgreen-700 flex-shrink-0" />
                    <span className="font-mono text-sm text-charcoal-900 truncate max-w-xs" title={report.workbookName || report.filename}>
                      {report.workbookName || report.filename}
                    </span>
                  </div>
                </td>
                <td className="py-3 px-4 font-mono text-xs">
                  <span className="px-2.5 py-1 rounded bg-surface-100 border border-graphite-250 text-charcoal-900 font-semibold">
                    {report.dateRange?.from || report.stats?.dateRange?.from || 'N/A'} to {report.dateRange?.to || report.stats?.dateRange?.to || 'N/A'}
                  </span>
                </td>
                <td className="py-3 px-4 font-mono text-right text-graphite-600 text-sm">
                  {report.totalFilesMerged || report.stats?.totalFiles || 0}
                </td>
                <td className="py-3 px-4 font-mono text-right font-bold text-charcoal-900 text-sm">
                  {(report.totalRows || report.stats?.totalRows || 0).toLocaleString()}
                </td>
                <td className="py-3 px-4">
                  <div className="flex flex-wrap gap-1 max-w-xs">
                    {(report.includedWorksheets || Object.keys(report.sheetStats || report.stats?.sheets || {})).map((ws) => (
                      <span
                        key={ws}
                        className="px-2 py-0.5 rounded text-xs bg-mutedgreen-50 border border-mutedgreen-300 text-mutedgreen-900 font-mono font-medium truncate max-w-[110px]"
                        title={ws}
                      >
                        {ws}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="py-3 px-4">
                  <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-mutedgreen-100 text-mutedgreen-800 border border-mutedgreen-300 font-mono">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Completed</span>
                  </span>
                </td>
                <td className="py-3 px-4 text-center">
                  <button
                    type="button"
                    onClick={() => onDownload(report.downloadUrl || report.blob, report.workbookName || report.filename)}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-mutedgreen-700 hover:bg-mutedgreen-800 text-white text-xs font-bold rounded shadow-sm transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
