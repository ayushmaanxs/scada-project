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
    <div className="space-y-5 animate-fadeIn">
      {/* Upload Dropzone Card */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative w-full bg-white rounded-apple-md border-[1.5px] transition-all p-6 sm:p-8 flex flex-col items-center justify-center text-center select-none ${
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

        <div className="w-12 h-12 rounded-full bg-[#f5f5f7] flex items-center justify-center mb-3 text-[#0071e3]">
          <UploadCloud className="w-6 h-6 stroke-[1.5]" />
        </div>

        <h3 className="text-[17px] font-semibold text-[#1d1d1f] tracking-tight mb-1">
          {isUploading ? 'Parsing daily workbooks in-memory...' : 'Drop Daily Excel Reports Here'}
        </h3>

        <p className="text-[13px] text-[#6e6e73] max-w-[460px] mb-5">
          Select multiple daily Excel files (.xlsx/.xls) or drop an entire folder. All processing runs locally in memory.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center space-x-1.5 px-4 py-2 bg-[#0071e3] hover:bg-[#0077ed] text-white text-[13px] font-medium rounded-apple-pill transition-all active:scale-[0.98] shadow-xs"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Choose Files</span>
          </button>

          <button
            type="button"
            disabled={isUploading}
            onClick={() => folderInputRef.current?.click()}
            className="inline-flex items-center space-x-1.5 px-4 py-2 bg-white hover:bg-[#f5f5f7] border border-[#d2d2d7] text-[#1d1d1f] text-[13px] font-medium rounded-apple-pill transition-all active:scale-[0.98]"
          >
            <FolderUp className="w-3.5 h-3.5 text-[#6e6e73]" />
            <span>Choose Folder</span>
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
        <div className="p-3.5 bg-white rounded-apple-sm border border-[#d2d2d7] flex items-center justify-between text-[13px]">
          {dateAnalysis.missingDates && dateAnalysis.missingDates.length > 0 ? (
            <div className="flex items-center space-x-2 text-[#ff3b30]">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>
                <strong>Missing Dates: </strong>
                {dateAnalysis.missingDates.join(', ')} between {dateAnalysis.dateRange.start} and {dateAnalysis.dateRange.end}
              </span>
            </div>
          ) : (
            <div className="flex items-center space-x-2 text-[#34c759]">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span className="text-[#1d1d1f]">
                <strong>Continuous Sequence: </strong>
                All {dateAnalysis.totalLoadedFiles} reports verified ({dateAnalysis.dateRange.start} to {dateAnalysis.dateRange.end})
              </span>
            </div>
          )}

          <span className="text-[12px] text-[#6e6e73] font-medium hidden sm:inline">
            {totalLoadedRecords.toLocaleString()} rows detected
          </span>
        </div>
      )}

      {/* Worksheets Selector Card */}
      <div className="bg-white rounded-apple-md border border-[#d2d2d7] p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center space-x-2">
            <Layers className="w-4 h-4 text-[#0071e3]" />
            <h4 className="text-[15px] font-semibold text-[#1d1d1f]">
              Worksheets to Include in Merge
            </h4>
            <span className="text-[12px] text-[#86868b]">
              ({selectedSheets.length} of {worksheets.length} selected)
            </span>
          </div>

          <div className="flex items-center space-x-3 text-[12px]">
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
              className="text-[#86868b] hover:text-[#ff3b30]"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Worksheet Toggle Badges */}
        <div className="flex flex-wrap gap-2 pt-1">
          {worksheets.map((sheet) => {
            const isSelected = selectedSheets.includes(sheet.name);
            return (
              <button
                key={sheet.name}
                type="button"
                onClick={() => onToggleSheet(sheet.name)}
                className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-apple-pill text-[12px] font-medium transition-all ${
                  isSelected
                    ? 'bg-[#1d1d1f] text-white shadow-xs'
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

      {/* Uploaded Files Table Card */}
      {files.length > 0 && (
        <div className="bg-white rounded-apple-md border border-[#d2d2d7] overflow-hidden">
          <div className="p-4 border-b border-[#f5f5f7] flex items-center justify-between">
            <div>
              <h4 className="text-[15px] font-semibold text-[#1d1d1f]">
                Loaded Workbooks ({files.length})
              </h4>
              <p className="text-[12px] text-[#6e6e73]">
                {totalLoadedRecords.toLocaleString()} total rows across {files.length} daily logs
              </p>
            </div>

            <button
              type="button"
              onClick={onClearFiles}
              className="text-[12px] text-[#ff3b30] hover:underline font-medium"
            >
              Clear all
            </button>
          </div>

          <div className="max-h-[260px] overflow-y-auto divide-y divide-[#f5f5f7]">
            {files.map((file) => {
              const rows = file.sheetSummaries
                ? file.sheetSummaries.reduce((sum, s) => sum + (s.dataRowCount || 0), 0)
                : 0;

              return (
                <div
                  key={file.id}
                  className="px-4 py-2.5 flex items-center justify-between hover:bg-[#fbfbfd] transition-colors text-[13px]"
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <FileSpreadsheet className="w-4 h-4 text-[#0071e3] flex-shrink-0" />
                    <span className="font-medium text-[#1d1d1f] truncate">
                      {file.filename}
                    </span>
                    {file.isDuplicate && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 font-medium">
                        Duplicate
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-4 flex-shrink-0 text-[12px] text-[#6e6e73]">
                    {file.reportDate && (
                      <span className="font-mono text-[#1d1d1f]">{file.reportDate}</span>
                    )}
                    <span>{rows.toLocaleString()} rows</span>
                    <span className="hidden sm:inline">{formatSize(file.size)}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveFile(file.id)}
                      className="text-[#86868b] hover:text-[#ff3b30] p-1"
                      title="Remove file"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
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

