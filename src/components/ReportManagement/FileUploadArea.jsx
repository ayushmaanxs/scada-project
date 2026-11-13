import React, { useRef, useState, useEffect } from 'react';
import { Upload, FolderUp, FileCheck, RefreshCw, Trash2, ShieldCheck, HardDrive } from 'lucide-react';

/**
 * Recursively extracts all files from a drag-and-drop DataTransfer event,
 * fully traversing any dropped folders and subdirectories.
 */
async function getFilesFromDataTransfer(dataTransfer) {
  const files = [];

  // Try using items and FileSystemEntry API for full folder recursion
  if (dataTransfer.items && dataTransfer.items.length > 0) {
    const queue = [];
    for (let i = 0; i < dataTransfer.items.length; i++) {
      const item = dataTransfer.items[i];
      if (typeof item.webkitGetAsEntry === 'function') {
        const entry = item.webkitGetAsEntry();
        if (entry) queue.push(entry);
      } else if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file && file.name.match(/\.(xlsx|xls)$/i)) {
          files.push(file);
        }
      }
    }

    const processEntry = async (entry) => {
      if (entry.isFile) {
        return new Promise((resolve) => {
          entry.file(
            (file) => {
              if (file && file.name.match(/\.(xlsx|xls)$/i)) {
                files.push(file);
              }
              resolve();
            },
            () => resolve()
          );
        });
      } else if (entry.isDirectory) {
        const dirReader = entry.createReader();
        const readEntriesRecursively = async () => {
          return new Promise((resolve) => {
            dirReader.readEntries(
              async (batch) => {
                if (!batch || batch.length === 0) {
                  resolve();
                } else {
                  for (const child of batch) {
                    await processEntry(child);
                  }
                  await readEntriesRecursively();
                  resolve();
                }
              },
              () => resolve()
            );
          });
        };
        await readEntriesRecursively();
      }
    };

    while (queue.length > 0) {
      const entry = queue.shift();
      await processEntry(entry);
    }
  }

  // Fallback to dataTransfer.files if items yielded nothing
  if (files.length === 0 && dataTransfer.files && dataTransfer.files.length > 0) {
    for (let i = 0; i < dataTransfer.files.length; i++) {
      const file = dataTransfer.files[i];
      if (file.name.match(/\.(xlsx|xls)$/i)) {
        files.push(file);
      }
    }
  }

  return files;
}

export default function FileUploadArea({
  onFilesSelected,
  isUploading = false,
  onClearFiles,
  onCleanTempStorage,
  filesCount = 0,
}) {
  const fileInputRef = useRef(null);
  const folderInputRef = useRef(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Guarantee webkitdirectory and directory are set on native DOM element for 100% folder support
  useEffect(() => {
    if (folderInputRef.current) {
      folderInputRef.current.setAttribute('webkitdirectory', '');
      folderInputRef.current.setAttribute('directory', '');
      folderInputRef.current.setAttribute('multiple', '');
    }
  }, []);

  const handleDrop = async (e) => {
    e.preventDefault();
    setIsDragOver(false);

    const droppedFiles = await getFilesFromDataTransfer(e.dataTransfer);
    if (droppedFiles && droppedFiles.length > 0) {
      onFilesSelected(droppedFiles);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleFilesChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files).filter((f) =>
        f.name.match(/\.(xlsx|xls)$/i)
      );
      if (filesArray.length > 0) {
        onFilesSelected(filesArray);
      }
      e.target.value = '';
    }
  };

  const handleFolderChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files).filter((f) =>
        f.name.match(/\.(xlsx|xls)$/i)
      );
      if (filesArray.length > 0) {
        onFilesSelected(filesArray);
      }
      e.target.value = '';
    }
  };

  return (
    <div className="bg-white rounded border border-graphite-250 shadow-subtle p-5 sm:p-6 space-y-4">
      {/* Header bar of upload section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3.5 border-b border-graphite-200 gap-3">
        <div>
          <div className="flex items-center space-x-2.5 flex-wrap">
            <h2 className="text-base font-bold text-charcoal-900 tracking-wide uppercase flex items-center space-x-2">
              <Upload className="w-4 h-4 text-mutedgreen-700" />
              <span>Upload Daily Excel Workbooks</span>
            </h2>
            <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-mutedgreen-50 text-mutedgreen-800 border border-mutedgreen-300">
              Folder & Multi-File Upload Enabled
            </span>
          </div>
          <p className="text-sm text-graphite-600 mt-1">
            Accepts daily interruption workbooks (.xlsx, .xls) from South Bihar Power Distribution PESU Area. Processed directly in-memory.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {onCleanTempStorage && (
            <button
              type="button"
              onClick={onCleanTempStorage}
              className="inline-flex items-center space-x-1.5 px-3 py-2 text-xs sm:text-sm text-graphite-700 hover:text-charcoal-900 bg-surface-100 hover:bg-surface-200 border border-graphite-300 rounded font-medium transition-colors"
              title="Clean temporary cache"
            >
              <HardDrive className="w-4 h-4 text-graphite-500" />
              <span>Purge Cache</span>
            </button>
          )}

          {filesCount > 0 && (
            <button
              type="button"
              onClick={onClearFiles}
              disabled={isUploading}
              className="inline-flex items-center px-3.5 py-2 text-xs sm:text-sm text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded font-medium transition-colors"
            >
              Clear All ({filesCount})
            </button>
          )}
        </div>
      </div>

      {/* Hidden native inputs for multiple files and entire folder */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".xlsx, .xls"
        className="hidden"
        onChange={handleFilesChange}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFolderChange}
      />

      {/* Drop Zone Box */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`border-2 border-dashed rounded p-6 sm:p-8 text-center transition-all ${
          isDragOver
            ? 'border-mutedgreen-600 bg-mutedgreen-50/60'
            : 'border-graphite-300 hover:border-graphite-400 bg-surface-50/60'
        }`}
      >
        <div className="flex flex-col items-center justify-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-surface-200 border border-graphite-300 flex items-center justify-center text-charcoal-700">
            {isUploading ? (
              <RefreshCw className="w-6 h-6 animate-spin text-mutedgreen-700" />
            ) : (
              <Upload className="w-6 h-6 text-graphite-600" />
            )}
          </div>

          <div className="space-y-1">
            <p className="text-sm sm:text-base font-semibold text-charcoal-900">
              {isUploading
                ? 'Processing Excel Workbooks...'
                : 'Drag and drop individual Excel files OR an entire folder here'}
            </p>
            <p className="text-xs sm:text-sm text-graphite-500">
              Automatically discovers and imports all .xlsx and .xls workbooks from selected folders and subfolders.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="inline-flex items-center space-x-2 px-4 py-2.5 bg-charcoal-900 hover:bg-charcoal-950 text-white text-xs sm:text-sm font-semibold rounded shadow-sm transition-colors disabled:opacity-50"
            >
              <FileCheck className="w-4 h-4 text-mutedgreen-400" />
              <span>Select Excel Workbooks</span>
            </button>

            <button
              type="button"
              onClick={() => folderInputRef.current?.click()}
              disabled={isUploading}
              className="inline-flex items-center space-x-2 px-4 py-2.5 bg-white hover:bg-surface-100 text-charcoal-800 text-xs sm:text-sm font-semibold rounded border border-graphite-300 shadow-sm transition-colors disabled:opacity-50"
            >
              <FolderUp className="w-4 h-4 text-graphite-700" />
              <span>Select Entire Folder</span>
            </button>
          </div>

          {/* Operational Guarantees */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3 text-xs text-graphite-500 font-mono">
            <span className="flex items-center space-x-1">
              <ShieldCheck className="w-3.5 h-3.5 text-mutedgreen-700" />
              <span>Direct in-memory processing</span>
            </span>
            <span>•</span>
            <span>All files in folder imported simultaneously</span>
            <span>•</span>
            <span>Formulas & cached values preserved</span>
          </div>
        </div>
      </div>
    </div>
  );
}
