import React from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Calendar,
  Layers,
  Clock,
  ArrowLeft,
  RotateCcw,
  Sparkles,
} from 'lucide-react';

export default function AppleDownload({
  mergeResult,
  mergedReports,
  onDownload,
  onExportFiltered,
  onStartNew,
  onBackToFilter,
}) {
  const latestReport = mergeResult || mergedReports[0];

  return (
    <div className="w-full max-w-[960px] mx-auto space-y-8 pb-14 animate-fadeIn">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToFilter}
          className="inline-flex items-center space-x-1.5 text-[13px] font-medium text-[#0071e3] hover:underline"
        >
          <ArrowLeft className="w-4 h-4 stroke-[2]" />
          <span>Back to Join & Filter</span>
        </button>

        <button
          type="button"
          onClick={onStartNew}
          className="inline-flex items-center space-x-1.5 text-[13px] font-medium text-[#6e6e73] hover:text-[#1d1d1f]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Start New Batch</span>
        </button>
      </div>

      {/* Main Apple Success Card (border-radius: 28px) */}
      <div className="bg-white rounded-apple-lg border border-[#d2d2d7] p-8 sm:p-12 text-center flex flex-col items-center select-none shadow-xs">
        {/* Apple Success Green Badge */}
        <div className="w-16 h-16 rounded-full bg-[#34c759]/10 text-[#34c759] flex items-center justify-center mb-6">
          <CheckCircle2 className="w-9 h-9 stroke-[2.2]" />
        </div>

        <h2 className="text-[28px] sm:text-[34px] font-semibold text-[#1d1d1f] tracking-tight mb-2">
          Consolidation Complete
        </h2>

        <p className="text-[16px] sm:text-[17px] text-[#6e6e73] max-w-[560px] mx-auto mb-8 leading-relaxed">
          Your daily interruption logs have been compiled into a single consolidated workbook with all original formulas and sheet schemas preserved.
        </p>

        {/* Primary Download Call to Action */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
          {latestReport && (
            <button
              type="button"
              onClick={() => onDownload(latestReport.blob, latestReport.filename)}
              className="inline-flex items-center space-x-2 px-7 py-3.5 bg-[#0071e3] hover:bg-[#0077ed] text-white text-[15px] font-medium rounded-apple-pill transition-all active:scale-[0.98] shadow-sm"
            >
              <Download className="w-4 h-4 stroke-[2]" />
              <span>Download Consolidated Excel</span>
            </button>
          )}

          <button
            type="button"
            onClick={onExportFiltered}
            className="inline-flex items-center space-x-2 px-6 py-3.5 bg-white hover:bg-[#f5f5f7] border border-[#d2d2d7] text-[#1d1d1f] text-[15px] font-medium rounded-apple-pill transition-all active:scale-[0.98]"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#6e6e73]" />
            <span>Export Filtered View</span>
          </button>
        </div>

        {/* Metrics Overview Cards */}
        {latestReport && (
          <div className="w-full max-w-[680px] grid grid-cols-2 sm:grid-cols-4 gap-3 text-left pt-6 border-t border-[#f5f5f7]">
            <div className="p-3.5 bg-[#f5f5f7] rounded-apple-sm">
              <span className="text-[11px] font-semibold text-[#86868b] uppercase tracking-wider block mb-1">
                Records
              </span>
              <span className="text-[20px] font-semibold text-[#1d1d1f]">
                {latestReport.totalRows?.toLocaleString() || 0}
              </span>
            </div>

            <div className="p-3.5 bg-[#f5f5f7] rounded-apple-sm">
              <span className="text-[11px] font-semibold text-[#86868b] uppercase tracking-wider block mb-1">
                Files Merged
              </span>
              <span className="text-[20px] font-semibold text-[#1d1d1f]">
                {latestReport.totalFilesMerged || 1}
              </span>
            </div>

            <div className="p-3.5 bg-[#f5f5f7] rounded-apple-sm">
              <span className="text-[11px] font-semibold text-[#86868b] uppercase tracking-wider block mb-1">
                Worksheets
              </span>
              <span className="text-[20px] font-semibold text-[#1d1d1f]">
                {latestReport.includedWorksheets?.length || 0}
              </span>
            </div>

            <div className="p-3.5 bg-[#f5f5f7] rounded-apple-sm">
              <span className="text-[11px] font-semibold text-[#86868b] uppercase tracking-wider block mb-1">
                Format
              </span>
              <span className="text-[20px] font-semibold text-[#1d1d1f]">
                .XLSX
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Merged Workbooks Repository History */}
      {mergedReports && mergedReports.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-[17px] font-semibold text-[#1d1d1f] tracking-tight">
              Session Merged Reports ({mergedReports.length})
            </h3>
            <span className="text-[12px] text-[#86868b]">Temporary In-Memory Storage</span>
          </div>

          <div className="bg-white rounded-apple-md border border-[#d2d2d7] overflow-hidden divide-y divide-[#f5f5f7]">
            {mergedReports.map((report) => (
              <div
                key={report.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#fbfbfd] transition-colors"
              >
                <div className="flex items-center space-x-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#f5f5f7] text-[#34c759] flex items-center justify-center flex-shrink-0">
                    <FileSpreadsheet className="w-5 h-5 stroke-[1.6]" />
                  </div>
                  <div className="min-w-0">
                    <h5 className="text-[14px] font-semibold text-[#1d1d1f] truncate">
                      {report.filename}
                    </h5>
                    <div className="flex items-center space-x-3 text-[12px] text-[#6e6e73] mt-0.5">
                      <span>{report.totalRows?.toLocaleString()} rows</span>
                      <span>•</span>
                      <span>{report.totalFilesMerged} workbooks</span>
                      <span>•</span>
                      <span>{report.includedWorksheets?.length || 0} sheets</span>
                      <span>•</span>
                      <span>{new Date(report.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => onDownload(report.blob, report.filename)}
                    className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[#1d1d1f] text-[13px] font-medium rounded-apple-pill transition-all active:scale-[0.98]"
                  >
                    <Download className="w-3.5 h-3.5 text-[#6e6e73]" />
                    <span>Download</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

