import React, { useRef, useState, useEffect } from 'react';
import {
  UploadCloud,
  FolderUp,
  FileSpreadsheet,
  Trash2,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Layers,
  ArrowRight,
} from 'lucide-react';

export default function AppleHeroUpload({
  files,
  onFilesSelected,
  onRemoveFile,
  onClearFiles,
  isUploading,
  dateAnalysis,
  onProceedToStep2,
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);
  const folderInputRef = useRef(null);

  // Set webkitdirectory dynamically on folder input ref to guarantee cross-browser folder selection
  useEffect(() => {
    if (folderInputRef.current) {
      folderInputRef.current.setAttribute('webkitdirectory', '');
      folderInputRef.current.setAttribute('directory', '');
      folderInputRef.current.setAttribute('mozdirectory', '');
    }
  }, []);

  // Format file size
  const formatSize = (bytes) => {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  // Helper to extract all files recursively from drop event
  const getFilesFromDataTransfer = async (dataTransfer) => {
    const fileList = [];
    const items = dataTransfer.items;

    if (items && items.length > 0 && items[0].webkitGetAsEntry) {
      const readEntry = async (entry) => {
        if (!entry) return;
        if (entry.isFile) {
          const file = await new Promise((resolve) => entry.file(resolve));
          if (file && file.name.match(/\.(xlsx|xls)$/i)) {
            fileList.push(file);
          }
        } else if (entry.isDirectory) {
          const dirReader = entry.createReader();
          const readAllEntries = async () => {
            const entries = await new Promise((resolve) => dirReader.readEntries(resolve));
            if (entries.length > 0) {
              for (const child of entries) {
                await readEntry(child);
              }
              await readAllEntries();
            }
          };
          await readAllEntries();
        }
      };

      for (let i = 0; i < items.length; i++) {
        const entry = items[i].webkitGetAsEntry();
        if (entry) await readEntry(entry);
      }
    } else {
      // Fallback for standard files transfer
      for (let i = 0; i < dataTransfer.files.length; i++) {
        const file = dataTransfer.files[i];
        if (file.name.match(/\.(xlsx|xls)$/i)) {
          fileList.push(file);
        }
      }
    }

    return fileList;
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const extractedFiles = await getFilesFromDataTransfer(e.dataTransfer);
    if (extractedFiles.length > 0) {
      onFilesSelected(extractedFiles);
    }
  };

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected(Array.from(e.target.files));
      e.target.value = '';
    }
  };

  const totalLoadedRecords = files.reduce(
    (sum, f) =>
      sum +
      (f.sheetSummaries
        ? f.sheetSummaries.reduce((sSum, s) => sSum + (s.dataRowCount || 0), 0)
        : 0),
    0
  );

  return (
    <section className="w-full flex flex-col items-center">
      {/* Hero Header Typography */}
      <div className="text-center max-w-[820px] mx-auto pt-6 sm:pt-10 pb-8 px-4">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-apple-pill bg-white border border-[#d2d2d7] text-[12px] font-medium text-[#6e6e73] mb-5 shadow-xs">
          <span>SBPDCL PESU Patna</span>
          <span className="w-1 h-1 rounded-full bg-[#86868b]" />
          <span>In-Memory Client Engine</span>
        </div>

        <h1 className="text-[40px] sm:text-[54px] lg:text-[64px] font-semibold text-[#1d1d1f] tracking-[-0.025em] leading-[1.05] mb-4">
          SCADA Report Manager
        </h1>

        <p className="text-[17px] sm:text-[19px] text-[#6e6e73] font-normal leading-[1.4] max-w-[640px] mx-auto">
          Daily Interruption Report Management System for South Bihar Power Distribution Co. Ltd.
          Consolidate workbooks, inspect feeder telemetry, and export unified reports directly in your browser.
        </p>
      </div>

      {/* Upload Dropzone Container */}
      <div className="w-full max-w-[720px] px-4">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`relative w-full min-h-[280px] bg-white rounded-apple-lg border-[1.5px] transition-all duration-200 p-8 sm:p-10 flex flex-col items-center justify-center text-center select-none ${
            isDragOver
              ? 'border-[#0071e3] bg-[#0071e3]/[0.03] scale-[1.005]'
              : 'border-dashed border-[#d2d2d7] hover:border-[#86868b]'
          }`}
        >
          {/* Subtle Loading Progress Bar on Top */}
          {isUploading && (
            <div className="absolute top-0 left-0 right-0 h-[3px] bg-[#f5f5f7] overflow-hidden rounded-t-apple-lg">
              <div className="h-full bg-[#0071e3] animate-pulse w-full" />
            </div>
          )}

          {/* Thin-line Upload Icon */}
          <div className="w-16 h-16 rounded-full bg-[#f5f5f7] flex items-center justify-center mb-5 text-[#0071e3]">
            <UploadCloud className="w-8 h-8 stroke-[1.4]" />
          </div>

          <h3 className="text-[19px] font-semibold text-[#1d1d1f] tracking-tight mb-1.5">
            {isUploading ? 'Parsing workbooks in-memory...' : 'Drag and drop Excel workbooks here'}
          </h3>

          <p className="text-[14px] text-[#6e6e73] max-w-[420px] mb-6 leading-relaxed">
            Upload daily interruption logs (.xlsx or .xls). Multi-file and full directory folders are supported.
          </p>

          {/* Pill Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center space-x-2 px-5 py-2.5 bg-[#0071e3] hover:bg-[#0077ed] text-white text-[14px] font-medium rounded-apple-pill transition-all active:scale-[0.98] shadow-xs"
            >
              <FileSpreadsheet className="w-4 h-4 stroke-[1.8]" />
              <span>Choose files</span>
            </button>

            <button
              type="button"
              disabled={isUploading}
              onClick={() => folderInputRef.current?.click()}
              className="inline-flex items-center space-x-2 px-5 py-2.5 bg-white hover:bg-[#f5f5f7] border border-[#d2d2d7] text-[#1d1d1f] text-[14px] font-medium rounded-apple-pill transition-all active:scale-[0.98]"
            >
              <FolderUp className="w-4 h-4 stroke-[1.8] text-[#6e6e73]" />
              <span>Choose folder</span>
            </button>
          </div>

          {/* Hidden HTML Inputs */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".xlsx,.xls"
            onChange={handleFileInputChange}
            className="hidden"
          />
          <input
            ref={folderInputRef}
            type="file"
            multiple
            onChange={handleFileInputChange}
            className="hidden"
          />
        </div>

        {/* Date Continuity Alert if detected */}
        {dateAnalysis && dateAnalysis.totalLoadedFiles > 1 && (
          <div className="mt-5 p-4 bg-white rounded-apple-md border border-[#d2d2d7] flex items-start space-x-3 transition-all animate-fadeIn">
            {dateAnalysis.missingDates && dateAnalysis.missingDates.length > 0 ? (
              <>
                <AlertCircle className="w-5 h-5 text-[#ff3b30] flex-shrink-0 mt-0.5" />
                <div className="text-[13px] leading-relaxed">
                  <span className="font-semibold text-[#1d1d1f]">Sequence Gap Detected: </span>
                  <span className="text-[#6e6e73]">
                    Missing {dateAnalysis.missingDates.length} expected date(s) between{' '}
                    <strong className="text-[#1d1d1f] font-medium">{dateAnalysis.dateRange.start}</strong> and{' '}
                    <strong className="text-[#1d1d1f] font-medium">{dateAnalysis.dateRange.end}</strong>:{' '}
                  </span>
                  <span className="font-mono text-[#ff3b30] font-medium">
                    {dateAnalysis.missingDates.join(', ')}
                  </span>
                </div>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5 text-[#34c759] flex-shrink-0 mt-0.5" />
                <div className="text-[13px] leading-relaxed">
                  <span className="font-semibold text-[#1d1d1f]">Continuous Report Timeline: </span>
                  <span className="text-[#6e6e73]">
                    All {dateAnalysis.totalLoadedFiles} workbooks form an uninterrupted sequence from{' '}
                    <strong className="text-[#1d1d1f] font-medium">{dateAnalysis.dateRange.start}</strong> to{' '}
                    <strong className="text-[#1d1d1f] font-medium">{dateAnalysis.dateRange.end}</strong>.
                  </span>
                </div>
              </>
            )}
          </div>
        )}

        {/* Uploaded Files List */}
        {files.length > 0 && (
          <div className="mt-8 space-y-3">
            <div className="flex items-center justify-between px-1">
              <div>
                <h4 className="text-[16px] font-semibold text-[#1d1d1f] tracking-tight">
                  Uploaded Workbooks ({files.length})
                </h4>
                <p className="text-[12px] text-[#6e6e73]">
                  {totalLoadedRecords.toLocaleString()} rows detected across {files.length} daily logs
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={onClearFiles}
                  className="text-[12px] text-[#ff3b30] hover:underline font-medium px-2 py-1"
                >
                  Clear all
                </button>
              </div>
            </div>

            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {files.map((file) => {
                const rowCount = file.sheetSummaries
                  ? file.sheetSummaries.reduce((s, sh) => s + (sh.dataRowCount || 0), 0)
                  : 0;

                return (
                  <div
                    key={file.id}
                    className="group bg-white rounded-apple-sm border border-[#d2d2d7] px-4 py-3 flex items-center justify-between transition-colors hover:border-[#86868b]"
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#f5f5f7] text-[#0071e3] flex items-center justify-center flex-shrink-0">
                        <FileSpreadsheet className="w-4 h-4 stroke-[1.6]" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center space-x-2">
                          <p className="text-[14px] font-medium text-[#1d1d1f] truncate">
                            {file.filename}
                          </p>
                          {file.isDuplicate && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-medium">
                              Duplicate
                            </span>
                          )}
                        </div>
                        <div className="flex items-center space-x-3 text-[12px] text-[#6e6e73] mt-0.5">
                          {file.reportDate && (
                            <span className="flex items-center space-x-1">
                              <Calendar className="w-3 h-3" />
                              <span>{file.reportDate}</span>
                            </span>
                          )}
                          <span>•</span>
                          <span>{formatSize(file.size)}</span>
                          <span>•</span>
                          <span>{rowCount.toLocaleString()} records</span>
                          <span>•</span>
                          <span>{file.sheetNames?.length || 0} sheets</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveFile(file.id)}
                      className="text-[#86868b] hover:text-[#ff3b30] p-1.5 rounded-full hover:bg-[#f5f5f7] transition-colors"
                      title="Remove workbook"
                    >
                      <Trash2 className="w-4 h-4 stroke-[1.6]" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Step 1 Completion Call-To-Action Button */}
            <div className="pt-4 flex justify-end">
              <button
                type="button"
                onClick={onProceedToStep2}
                className="inline-flex items-center space-x-2 px-6 py-3 bg-[#0071e3] hover:bg-[#0077ed] text-white text-[14px] font-medium rounded-apple-pill transition-all active:scale-[0.98] shadow-sm"
              >
                <span>Continue to Join & Filter</span>
                <ArrowRight className="w-4 h-4 stroke-[2]" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

