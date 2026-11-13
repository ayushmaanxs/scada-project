import React, { useRef, useState, useEffect } from 'react';
import {
  UploadCloud,
  FolderUp,
  FileSpreadsheet,
  Trash2,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Check,
  Layers,
} from 'lucide-react';

export default function AppleUploadPanel({
  files = [],
  onFilesSelected,
  onRemoveFile,
  onClearFiles,
  isUploading = false,
  dateAnalysis,
  worksheets = [],
  selectedSheets = [],
  onToggleSheet,
  onSelectAllSheets,
  onSelectInterruptionOnly,
  onClearAllSheets,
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

  const totalLoadedRecords = files.reduce(
    (sum, f) =>
      sum +
      (f.sheetSummaries
        ? f.sheetSummaries.reduce((sSum, s) => sSum + (s.dataRowCount || 0), 0)
        : 0),
    0
  );

  return (
    <div className="space-y-4 sm:space-y-5 animate-fadeIn">
      {/* Upload Dropzone Card */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative w-full bg-white rounded-apple-md border-[1.5px] transition-all p-5 sm:p-8 flex flex-col items-center justify-center text-center select-none ${
          isDragOver
            ? 'border-[#0071e3] bg-[#0071e3]/[0.03]'
            : 'border-dashed border-[#d2d2d7] hover:border-[#86868b]'
        }`}
      >
        {isUploading && (
          <div className="absolute top-0 left-0 right-0 h-[3px] bg-[#f5f5f7] overflow-hidden rounded-t-apple-md">
            <div className="h-full bg-[#0071e3] animate-pulse w-full" />
          </div>
        )}

        <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#f5f5f7] flex items-center justify-center mb-2.5 sm:mb-3 text-[#0071e3]">
          <UploadCloud className="w-5 h-5 sm:w-6 sm:h-6 stroke-[1.5]" />
        </div>

        <h3 className="text-[16px] sm:text-[17px] font-semibold text-[#1d1d1f] tracking-tight mb-1">
          {isUploading ? 'Parsing daily workbooks in-memory...' : 'Drop Daily Excel Reports Here'}
        </h3>

        <p className="text-[12px] sm:text-[13px] text-[#6e6e73] max-w-[460px] mb-4 sm:mb-5 leading-relaxed">
          Upload multiple daily Excel files (.xlsx/.xls) or an entire folder. All processing runs locally in browser memory.
        </p>

        {/* Action Buttons: Responsive for phones */}
        <div className="w-full sm:w-auto flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-2.5">
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="w-full sm:w-auto min-h-[40px] inline-flex items-center justify-center space-x-2 px-5 py-2.5 bg-[#0071e3] hover:bg-[#0077ed] text-white text-[13px] font-medium rounded-apple-pill transition-all active:scale-[0.98] shadow-xs"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Choose Excel Files</span>
          </button>

          <button
            type="button"
            disabled={isUploading}
            onClick={() => folderInputRef.current?.click()}
            className="w-full sm:w-auto min-h-[40px] inline-flex items-center justify-center space-x-2 px-5 py-2.5 bg-white hover:bg-[#f5f5f7] border border-[#d2d2d7] text-[#1d1d1f] text-[13px] font-medium rounded-apple-pill transition-all active:scale-[0.98]"
          >
            <FolderUp className="w-4 h-4 text-[#6e6e73]" />
            <span>Choose Entire Folder</span>
          </button>
        </div>

        {/* Hidden File & Folder Inputs */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".xlsx,.xls"
          onChange={(e) => {
            if (e.target.files?.length) {
              onFilesSelected(Array.from(e.target.files));
              e.target.value = '';
            }
          }}
          className="hidden"
        />
        <input
          ref={folderInputRef}
          type="file"
          multiple
          onChange={(e) => {
            if (e.target.files?.length) {
              onFilesSelected(Array.from(e.target.files));
              e.target.value = '';
            }
          }}
          className="hidden"
        />
      </div>

      {/* Date Continuity Status */}
      {dateAnalysis && dateAnalysis.totalLoadedFiles > 1 && (
        <div className="p-3.5 bg-white rounded-apple-sm border border-[#d2d2d7] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[12px] sm:text-[13px]">
          {dateAnalysis.missingDates && dateAnalysis.missingDates.length > 0 ? (
            <div className="flex items-start space-x-2 text-[#ff3b30] min-w-0">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div className="break-words">
                <span className="font-semibold text-[#1d1d1f]">Missing Dates: </span>
                <span className="font-mono">{dateAnalysis.missingDates.join(', ')}</span>{' '}
                <span className="text-[#6e6e73]">
                  (between {dateAnalysis.dateRange.start} and {dateAnalysis.dateRange.end})
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center space-x-2 text-[#34c759] min-w-0">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <div className="text-[#1d1d1f] break-words">
                <span className="font-semibold">Continuous Timeline: </span>
                <span className="text-[#6e6e73]">
                  All {dateAnalysis.totalLoadedFiles} daily reports verified ({dateAnalysis.dateRange.start} to {dateAnalysis.dateRange.end})
                </span>
              </div>
            </div>
          )}

          <span className="text-[11px] sm:text-[12px] text-[#6e6e73] font-medium self-end sm:self-center bg-[#f5f5f7] px-2 py-0.5 rounded">
            {totalLoadedRecords.toLocaleString()} rows
          </span>
        </div>
      )}

      {/* Worksheets Selector Card */}
      <div className="bg-white rounded-apple-md border border-[#d2d2d7] p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-[#0071e3] flex-shrink-0" />
            <h4 className="text-[14px] sm:text-[15px] font-semibold text-[#1d1d1f]">
              Worksheets to Include in Merge
            </h4>
            <span className="text-[11px] sm:text-[12px] text-[#86868b]">
              ({selectedSheets.length}/{worksheets.length})
            </span>
          </div>

          <div className="flex items-center space-x-2 text-[12px] flex-wrap">
            <button
              type="button"
              onClick={onSelectAllSheets}
              className="text-[#0071e3] hover:underline font-medium py-0.5"
            >
              Select all
            </button>
            <span className="text-[#d2d2d7]">•</span>
            <button
              type="button"
              onClick={onSelectInterruptionOnly}
              className="text-[#0071e3] hover:underline font-medium py-0.5"
            >
              Interruption only
            </button>
            <span className="text-[#d2d2d7]">•</span>
            <button
              type="button"
              onClick={onClearAllSheets}
              className="text-[#86868b] hover:text-[#ff3b30] py-0.5"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Worksheet Toggle Badges: Mobile friendly touch targets */}
        <div className="flex flex-wrap gap-1.5 sm:gap-2 pt-1">
          {worksheets.map((sheet) => {
            const isSelected = selectedSheets.includes(sheet.name);
            return (
              <button
                key={sheet.name}
                type="button"
                onClick={() => onToggleSheet(sheet.name)}
                className={`min-h-[36px] sm:min-h-[32px] inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-apple-pill text-[12px] font-medium transition-all ${
                  isSelected
                    ? 'bg-[#1d1d1f] text-white shadow-xs'
                    : 'bg-[#f5f5f7] hover:bg-[#e5e5ea] active:bg-[#d2d2d7] text-[#6e6e73]'
                }`}
              >
                {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                <span className="truncate">{sheet.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Uploaded Files List Card: Mobile optimized rows */}
      {files.length > 0 && (
        <div className="bg-white rounded-apple-md border border-[#d2d2d7] overflow-hidden">
          <div className="p-3.5 sm:p-4 border-b border-[#f5f5f7] flex items-center justify-between">
            <div>
              <h4 className="text-[14px] sm:text-[15px] font-semibold text-[#1d1d1f]">
                Loaded Workbooks ({files.length})
              </h4>
              <p className="text-[11px] sm:text-[12px] text-[#6e6e73]">
                {totalLoadedRecords.toLocaleString()} total rows ready for consolidation
              </p>
            </div>

            <button
              type="button"
              onClick={onClearFiles}
              className="text-[12px] text-[#ff3b30] hover:underline font-medium p-1"
            >
              Clear all
            </button>
          </div>

          <div className="max-h-[300px] overflow-y-auto divide-y divide-[#f5f5f7] touch-scroll">
            {files.map((file) => {
              const rows = file.sheetSummaries
                ? file.sheetSummaries.reduce((sum, s) => sum + (s.dataRowCount || 0), 0)
                : 0;

              return (
                <div
                  key={file.id}
                  className="p-3 sm:px-4 sm:py-2.5 flex items-center justify-between hover:bg-[#fbfbfd] transition-colors text-[12px] sm:text-[13px] gap-2"
                >
                  <div className="flex items-start sm:items-center space-x-2.5 sm:space-x-3 min-w-0 flex-1">
                    <FileSpreadsheet className="w-4 h-4 text-[#0071e3] flex-shrink-0 mt-0.5 sm:mt-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center space-x-1.5 flex-wrap">
                        <span className="font-medium text-[#1d1d1f] truncate block max-w-[200px] sm:max-w-none">
                          {file.filename}
                        </span>
                        {file.isDuplicate && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 font-medium">
                            Duplicate
                          </span>
                        )}
                      </div>
                      {/* Mobile metadata row */}
                      <div className="flex sm:hidden items-center space-x-2 text-[11px] text-[#86868b] mt-0.5">
                        {file.reportDate && <span>{file.reportDate}</span>}
                        <span>•</span>
                        <span>{rows.toLocaleString()} rows</span>
                        <span>•</span>
                        <span>{formatSize(file.size)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Desktop metadata & action */}
                  <div className="flex items-center space-x-3 sm:space-x-4 flex-shrink-0 text-[12px] text-[#6e6e73]">
                    {file.reportDate && (
                      <span className="hidden sm:inline font-mono text-[#1d1d1f]">{file.reportDate}</span>
                    )}
                    <span className="hidden sm:inline">{rows.toLocaleString()} rows</span>
                    <span className="hidden md:inline">{formatSize(file.size)}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveFile(file.id)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-[#86868b] hover:text-[#ff3b30] hover:bg-[#f5f5f7] transition-colors"
                      title="Remove file"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
