import React from 'react';
import { FileSpreadsheet, Download, Filter, Trash2, ArrowRight } from 'lucide-react';

export default function AppleHistoryPanel({
  reports = [],
  onDownload,
  onViewInFilter,
  onClearHistory,
}) {
  return (
    <div className="bg-white rounded-apple-md border border-[#d2d2d7] p-5 space-y-4 animate-fadeIn">
      <div className="flex items-center justify-between pb-3 border-b border-[#f5f5f7]">
        <div>
          <h3 className="text-[16px] font-semibold text-[#1d1d1f] tracking-tight">
            Merged Workbooks ({reports.length})
          </h3>
          <p className="text-[12px] text-[#6e6e73]">
            Workbooks generated in your active session. Ready for instant download.
          </p>
        </div>

        {reports.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="text-[12px] text-[#ff3b30] hover:underline"
          >
            Clear history
          </button>
        )}
      </div>

      {reports.length === 0 ? (
        <div className="py-12 text-center text-[#6e6e73]">
          <FileSpreadsheet className="w-8 h-8 text-[#86868b]/40 mx-auto mb-2 stroke-[1.3]" />
          <p className="text-[14px] font-medium text-[#1d1d1f]">No merged files yet</p>
          <p className="text-[12px] text-[#6e6e73] mt-0.5">
            Go to the Upload & Merge tab to merge your daily Excel reports.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#f5f5f7]">
          {reports.map((report) => (
            <div
              key={report.id}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#fbfbfd] px-2 rounded-apple-sm transition-colors"
            >
              <div className="flex items-center space-x-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#f5f5f7] text-[#0071e3] flex items-center justify-center flex-shrink-0">
                  <FileSpreadsheet className="w-4 h-4 stroke-[1.8]" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-[14px] font-medium text-[#1d1d1f] truncate">
                    {report.filename}
                  </h4>
                  <div className="flex items-center space-x-2.5 text-[12px] text-[#6e6e73] mt-0.5">
                    <span className="font-semibold text-[#1d1d1f]">
                      {(report.totalRows || 0).toLocaleString()} rows
                    </span>
                    <span>•</span>
                    <span>{report.totalFilesMerged} files</span>
                    <span>•</span>
                    <span>{report.includedWorksheets?.length || 0} sheets</span>
                    <span>•</span>
                    <span>
                      {new Date(report.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2 self-start sm:self-center">
                <button
                  type="button"
                  onClick={() => onViewInFilter(report.id)}
                  className="inline-flex items-center space-x-1 px-3 py-1.5 bg-[#f5f5f7] hover:bg-[#e5e5ea] text-[#1d1d1f] text-[12px] font-medium rounded-apple-pill transition-all"
                >
                  <Filter className="w-3 h-3 text-[#6e6e73]" />
                  <span>View Records</span>
                </button>

                <button
                  type="button"
                  onClick={() => onDownload(report.blob, report.filename)}
                  className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 bg-[#0071e3] hover:bg-[#0077ed] text-white text-[12px] font-medium rounded-apple-pill transition-all active:scale-[0.98] shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

