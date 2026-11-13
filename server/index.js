const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const ExcelJS = require('exceljs');
const {
  extractDateFromFilename,
  inspectWorkbookWithExcelJS,
  mergeWorkbooksWithExcelJS,
  exportFilteredWithExcelJS,
  parseInterruptionWorksheet,
  parseLoadSheetWorksheet,
  parseFeederMasterWorksheet,
  parseMasterDataNewWorksheet,
  parseGenericWorksheet,
  getSheetCategory,
  STANDARD_HOURS,
} = require('./excelParser');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Directories
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
const OUTPUTS_DIR = path.join(__dirname, '..', 'outputs');
const SAMPLES_DIR = path.join(__dirname, '..', 'sample_reports');

if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
if (!fs.existsSync(OUTPUTS_DIR)) fs.mkdirSync(OUTPUTS_DIR, { recursive: true });

// Configurable retention period in minutes for temporary files
let RETENTION_MINUTES = 60;

/**
 * Automatically clean temporary files older than retention period
 * Purges expired files in uploads/ and outputs/ (never touches sample_reports/)
 */
function cleanExpiredTempFiles() {
  const thresholdMs = Date.now() - (RETENTION_MINUTES * 60 * 1000);
  let cleanedCount = 0;

  // 1. Clean uploads
  if (fs.existsSync(UPLOADS_DIR)) {
    try {
      const files = fs.readdirSync(UPLOADS_DIR);
      files.forEach(f => {
        const fullPath = path.join(UPLOADS_DIR, f);
        try {
          const stat = fs.statSync(fullPath);
          if (stat.mtimeMs < thresholdMs) {
            fs.unlinkSync(fullPath);
            cleanedCount++;
            // Remove from uploadedFilesMap if present
            for (const [id, item] of uploadedFilesMap.entries()) {
              if (item.filePath === fullPath) {
                uploadedFilesMap.delete(id);
                // Clear cache
                for (const key of sheetDataCache.keys()) {
                  if (key.startsWith(`${id}_`)) sheetDataCache.delete(key);
                }
              }
            }
          }
        } catch (e) {}
      });
    } catch (e) {}
  }

  // 2. Clean outputs
  if (fs.existsSync(OUTPUTS_DIR)) {
    try {
      const files = fs.readdirSync(OUTPUTS_DIR);
      files.forEach(f => {
        const fullPath = path.join(OUTPUTS_DIR, f);
        try {
          const stat = fs.statSync(fullPath);
          if (stat.mtimeMs < thresholdMs) {
            fs.unlinkSync(fullPath);
            cleanedCount++;
            mergedReportsList = mergedReportsList.filter(m => m.filePath !== fullPath);
          }
        } catch (e) {}
      });
    } catch (e) {}
  }

  if (cleanedCount > 0) {
    console.log(`[Temp Cleaner] Purged ${cleanedCount} expired temporary file(s).`);
  }
}

// Run periodic cleaner every 15 minutes
setInterval(cleanExpiredTempFiles, 15 * 60 * 1000);
// Also run cleanup on startup
cleanExpiredTempFiles();

// Multer Storage for temporary uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^\w\s.-]/gi, '_');
    cb(null, `${Date.now()}_${safeName}`);
  },
});

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ext === '.xlsx' || ext === '.xls') {
      cb(null, true);
    } else {
      cb(new Error('Only .xlsx and .xls Excel workbooks are supported'));
    }
  },
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
});

// In-Memory state store for the active session (Zero database)
let uploadedFilesMap = new Map();
let mergedReportsList = [];
const sheetDataCache = new Map(); // key: `${file.id}_${worksheet}` -> { headers, records }

// Actual 7 worksheets found in PESU daily workbooks
const AVAILABLE_WORKSHEETS = [
  {
    id: 'DAILY REPORT',
    name: 'DAILY REPORT',
    description: 'Main daily interruption records covering all 11KV & 33KV feeders across PESU area.',
    type: 'interruption',
    defaultSelected: true,
  },
  {
    id: 'BD',
    name: 'BD',
    description: 'Breakdown interruption records with fault descriptions and restoration details.',
    type: 'interruption',
    defaultSelected: true,
  },
  {
    id: '33KV SD,BD TRIP REPORT',
    name: '33KV SD,BD TRIP REPORT',
    description: '33KV feeder interruption records (Shutdown, Breakdown, Tripping) and load shifts.',
    type: 'interruption',
    defaultSelected: true,
  },
  {
    id: 'conductor snap',
    name: 'conductor snap',
    description: 'Interruption incidents specifically caused by conductor snapping or line parting.',
    type: 'interruption',
    defaultSelected: true,
  },
  {
    id: 'LOAD SHEET',
    name: 'LOAD SHEET',
    description: 'Hourly Grid/GSS MW load profile (00:00 to 23:00) with peak demand and PESU Totals.',
    type: 'load',
    defaultSelected: false,
  },
  {
    id: 'Sheet1',
    name: 'Sheet1',
    description: 'Feeder master reference mapping Feeder names to PSS/GSS and Division.',
    type: 'reference',
    defaultSelected: false,
  },
  {
    id: 'MASTER DATA NEW',
    name: 'MASTER DATA NEW',
    description: 'Comprehensive reference database linking Feeder, PSS/GSS, Division, and Circle.',
    type: 'reference',
    defaultSelected: false,
  },
];

// Helper to refresh duplicate flags
function refreshDuplicateFlags() {
  const nameCounts = {};
  for (const [key, item] of uploadedFilesMap.entries()) {
    nameCounts[item.originalName] = (nameCounts[item.originalName] || 0) + 1;
  }
  for (const [key, item] of uploadedFilesMap.entries()) {
    item.isDuplicate = (nameCounts[item.originalName] || 0) > 1;
  }
}

// Date Continuity Analysis
function computeDateAnalysis(files) {
  const datesSet = new Set();
  const dateToFileMap = {};

  files.forEach(f => {
    if (f.isoDate) {
      datesSet.add(f.isoDate);
      if (!dateToFileMap[f.isoDate]) dateToFileMap[f.isoDate] = [];
      dateToFileMap[f.isoDate].push(f.filename);
    }
  });

  const sortedDates = Array.from(datesSet).sort();
  if (sortedDates.length === 0) {
    return {
      totalDates: 0,
      minDate: null,
      maxDate: null,
      existingDates: [],
      missingDates: [],
      continuityStatus: 'No dates detected',
    };
  }

  const minDateStr = sortedDates[0];
  const maxDateStr = sortedDates[sortedDates.length - 1];

  const missingDates = [];
  const start = new Date(minDateStr);
  const end = new Date(maxDateStr);

  const cur = new Date(start);
  while (cur <= end) {
    const y = cur.getFullYear();
    const m = String(cur.getMonth() + 1).padStart(2, '0');
    const d = String(cur.getDate()).padStart(2, '0');
    const iso = `${y}-${m}-${d}`;
    const formatted = `${d}-${m}-${y}`;

    if (!datesSet.has(iso)) {
      missingDates.push({ iso, formatted });
    }
    cur.setDate(cur.getDate() + 1);
  }

  return {
    totalDates: sortedDates.length,
    minDate: minDateStr,
    maxDate: maxDateStr,
    existingDates: sortedDates.map(iso => {
      const parts = iso.split('-');
      return { iso, formatted: `${parts[2]}-${parts[1]}-${parts[0]}` };
    }),
    missingDates,
    continuityStatus: missingDates.length === 0 ? 'Complete' : `${missingDates.length} date(s) missing`,
  };
}

/* =========================================================================
   ROUTES
   ========================================================================= */

// Health & System Info (Zero Database Status)
app.get('/api/status', (req, res) => {
  res.json({
    status: 'ONLINE',
    app: 'SCADA Report Manager',
    subtitle: 'Daily Interruption Report Management System',
    organization: 'South Bihar Power Distribution Co. Ltd., PESU Area, Patna',
    database: 'NONE (100% In-Memory Session & Temp Storage)',
    excelEngine: 'ExcelJS (Direct Workbook Parsing & Construction)',
    uploadedFilesCount: uploadedFilesMap.size,
    mergedReportsCount: mergedReportsList.length,
    retentionMinutes: RETENTION_MINUTES,
  });
});

// Worksheets list (Standard 7 + dynamically detected non-standard worksheets)
app.get('/api/worksheets', (req, res) => {
  const result = [...AVAILABLE_WORKSHEETS];
  const knownSheetNames = new Set(AVAILABLE_WORKSHEETS.map(w => w.name.toLowerCase()));

  for (const file of uploadedFilesMap.values()) {
    if (file.sheetNames && Array.isArray(file.sheetNames)) {
      for (const name of file.sheetNames) {
        if (!knownSheetNames.has(name.toLowerCase())) {
          knownSheetNames.add(name.toLowerCase());
          const summary = file.sheetSummaries?.find(s => s.sheetName.toLowerCase() === name.toLowerCase());
          const cat = summary ? summary.category : 'generic';
          result.push({
            id: name,
            name: name,
            description: `Detected in uploaded file "${file.filename}". Schema: ${cat}.`,
            type: cat.startsWith('interruption') ? 'interruption' : (cat === 'load_sheet' ? 'load' : 'custom'),
            isCustom: true,
          });
        }
      }
    }
  }

  res.json(result);
});

// Upload multiple Excel files
app.post('/api/upload', upload.array('reports'), async (req, res) => {
  try {
    const uploadedFiles = req.files || [];
    const results = [];

    for (const file of uploadedFiles) {
      const filePath = file.path;
      const originalname = file.originalname;

      try {
        const inspected = await inspectWorkbookWithExcelJS(filePath, originalname);
        const fileItem = {
          id: `upload_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
          filename: originalname,
          originalName: originalname,
          diskFilename: path.basename(filePath),
          filePath: filePath,
          fileSize: file.size,
          uploadTime: new Date().toISOString(),
          status: 'Ready',
          reportDate: inspected.reportDate,
          isoDate: inspected.isoDate,
          sheetNames: inspected.sheetNames,
          sheetSummaries: inspected.sheetSummaries,
          totalRecords: inspected.totalRecords,
          isDuplicate: false,
          source: 'upload',
        };

        uploadedFilesMap.set(fileItem.id, fileItem);
        results.push(fileItem);
      } catch (err) {
        console.error(`Failed to parse uploaded file ${originalname}:`, err);
        results.push({
          filename: originalname,
          status: 'Error',
          error: err.message,
        });
      }
    }

    refreshDuplicateFlags();

    res.json({
      success: true,
      count: results.length,
      files: results,
      totalFiles: uploadedFilesMap.size,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Load sample reports from sample_reports/ directory
app.post('/api/load-sample-reports', async (req, res) => {
  try {
    if (!fs.existsSync(SAMPLES_DIR)) {
      return res.status(404).json({ success: false, error: 'sample_reports directory not found' });
    }

    const files = fs.readdirSync(SAMPLES_DIR)
      .filter(f => f.toLowerCase().endsWith('.xlsx') || f.toLowerCase().endsWith('.xls'));

    const loaded = [];
    for (const filename of files) {
      // Check if already in uploadedFilesMap
      const existing = Array.from(uploadedFilesMap.values()).find(f => f.filename === filename);
      if (existing) {
        loaded.push(existing);
        continue;
      }

      const fullPath = path.join(SAMPLES_DIR, filename);
      const stat = fs.statSync(fullPath);

      try {
        const inspected = await inspectWorkbookWithExcelJS(fullPath, filename);
        const item = {
          id: `sample_${filename}`,
          filename: filename,
          originalName: filename,
          filePath: fullPath,
          fileSize: stat.size,
          uploadTime: new Date(stat.mtime).toISOString(),
          status: 'Ready',
          reportDate: inspected.reportDate,
          isoDate: inspected.isoDate,
          sheetNames: inspected.sheetNames,
          sheetSummaries: inspected.sheetSummaries,
          totalRecords: inspected.totalRecords,
          isDuplicate: false,
          source: 'sample_reports',
        };

        uploadedFilesMap.set(item.id, item);
        loaded.push(item);
      } catch (err) {
        console.error(`Failed to parse sample file ${filename}:`, err);
      }
    }

    refreshDuplicateFlags();

    res.json({
      success: true,
      loadedCount: loaded.length,
      totalFiles: uploadedFilesMap.size,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get all uploaded files
app.get('/api/files', (req, res) => {
  const files = Array.from(uploadedFilesMap.values());
  files.sort((a, b) => {
    const da = a.isoDate || a.filename;
    const db = b.isoDate || b.filename;
    return da.localeCompare(db);
  });
  res.json({
    files,
    totalFiles: files.length,
    duplicateCount: files.filter(f => f.isDuplicate).length,
  });
});

// Remove individual uploaded file
app.delete('/api/files/:id', (req, res) => {
  const { id } = req.params;
  const file = uploadedFilesMap.get(id);

  if (!file) {
    return res.status(404).json({ success: false, error: 'File not found' });
  }

  // Delete physical file if uploaded to uploads/
  if (file.source === 'upload' && fs.existsSync(file.filePath)) {
    try {
      fs.unlinkSync(file.filePath);
    } catch (e) {}
  }

  uploadedFilesMap.delete(id);
  // Clear cache entries for this file
  for (const key of sheetDataCache.keys()) {
    if (key.startsWith(`${id}_`)) sheetDataCache.delete(key);
  }
  refreshDuplicateFlags();

  res.json({ success: true, removedId: id, remaining: uploadedFilesMap.size });
});

// Clear all files
app.post('/api/clear-files', (req, res) => {
  for (const [id, file] of uploadedFilesMap.entries()) {
    if (file.source === 'upload' && fs.existsSync(file.filePath)) {
      try { fs.unlinkSync(file.filePath); } catch (e) {}
    }
  }
  uploadedFilesMap.clear();
  sheetDataCache.clear();
  res.json({ success: true, count: 0 });
});

// Date continuity analysis
app.get('/api/date-analysis', (req, res) => {
  const files = Array.from(uploadedFilesMap.values());
  const analysis = computeDateAnalysis(files);
  res.json(analysis);
});

// Temporary storage stats & manual cleanup
app.get('/api/temp-storage-stats', (req, res) => {
  let uploadsSize = 0;
  let uploadsCount = 0;
  let outputsSize = 0;
  let outputsCount = 0;

  if (fs.existsSync(UPLOADS_DIR)) {
    fs.readdirSync(UPLOADS_DIR).forEach(f => {
      try {
        uploadsSize += fs.statSync(path.join(UPLOADS_DIR, f)).size;
        uploadsCount++;
      } catch (e) {}
    });
  }

  if (fs.existsSync(OUTPUTS_DIR)) {
    fs.readdirSync(OUTPUTS_DIR).forEach(f => {
      try {
        outputsSize += fs.statSync(path.join(OUTPUTS_DIR, f)).size;
        outputsCount++;
      } catch (e) {}
    });
  }

  res.json({
    retentionMinutes: RETENTION_MINUTES,
    uploads: { count: uploadsCount, sizeBytes: uploadsSize },
    outputs: { count: outputsCount, sizeBytes: outputsSize },
    totalSizeBytes: uploadsSize + outputsSize,
  });
});

app.post('/api/clean-temp-storage', (req, res) => {
  let purgedCount = 0;
  if (fs.existsSync(UPLOADS_DIR)) {
    fs.readdirSync(UPLOADS_DIR).forEach(f => {
      try {
        fs.unlinkSync(path.join(UPLOADS_DIR, f));
        purgedCount++;
      } catch (e) {}
    });
  }
  if (fs.existsSync(OUTPUTS_DIR)) {
    fs.readdirSync(OUTPUTS_DIR).forEach(f => {
      try {
        fs.unlinkSync(path.join(OUTPUTS_DIR, f));
        purgedCount++;
      } catch (e) {}
    });
  }

  // Remove upload references from map, keep sample references
  for (const [id, item] of uploadedFilesMap.entries()) {
    if (item.source === 'upload') uploadedFilesMap.delete(id);
  }
  mergedReportsList = [];
  sheetDataCache.clear();
  refreshDuplicateFlags();

  res.json({ success: true, purgedCount });
});

// Merge reports with ExcelJS
// Supports: daily, weekly, monthly, and custom date-range merging
app.post('/api/merge', async (req, res) => {
  try {
    const {
      selectionType = 'range', // 'daily' | 'weekly' | 'month' | 'range' | 'individual' | 'all'
      selectedDate, // for 'daily' (YYYY-MM-DD)
      weekStartDate, // for 'weekly' (YYYY-MM-DD)
      startDate, // for 'range'
      endDate, // for 'range'
      selectedMonth, // for 'month' (YYYY-MM)
      selectedDates = [], // for 'individual'
      selectedFiles = [], // for 'individual'
      worksheets = ['DAILY REPORT', 'BD', '33KV SD,BD TRIP REPORT', 'conductor snap'],
    } = req.body;

    const allFiles = Array.from(uploadedFilesMap.values());
    if (allFiles.length === 0) {
      return res.status(400).json({ success: false, error: 'No report workbooks uploaded.' });
    }

    if (!worksheets || worksheets.length === 0) {
      return res.status(400).json({ success: false, error: 'Please select at least one worksheet to merge.' });
    }

    let targetFiles = [];

    if (selectionType === 'all') {
      targetFiles = [...allFiles];
    } else if (selectionType === 'daily') {
      if (!selectedDate) {
        return res.status(400).json({ success: false, error: 'Target date not specified for daily merge.' });
      }
      targetFiles = allFiles.filter(f => f.isoDate === selectedDate);
    } else if (selectionType === 'weekly') {
      if (!weekStartDate) {
        return res.status(400).json({ success: false, error: 'Week start date not specified for weekly merge.' });
      }
      const startW = new Date(weekStartDate);
      const endW = new Date(startW);
      endW.setDate(endW.getDate() + 6); // 7-day week
      const y = endW.getFullYear();
      const m = String(endW.getMonth() + 1).padStart(2, '0');
      const d = String(endW.getDate()).padStart(2, '0');
      const endIso = `${y}-${m}-${d}`;

      targetFiles = allFiles.filter(f => f.isoDate && f.isoDate >= weekStartDate && f.isoDate <= endIso);
    } else if (selectionType === 'month') {
      if (!selectedMonth) {
        return res.status(400).json({ success: false, error: 'Month not specified for monthly merge.' });
      }
      targetFiles = allFiles.filter(f => f.isoDate && f.isoDate.startsWith(selectedMonth));
    } else if (selectionType === 'individual') {
      if (selectedDates.length > 0) {
        targetFiles = allFiles.filter(f => f.isoDate && selectedDates.includes(f.isoDate));
      } else if (selectedFiles.length > 0) {
        targetFiles = allFiles.filter(f => selectedFiles.includes(f.id));
      } else {
        return res.status(400).json({ success: false, error: 'No dates or files selected.' });
      }
    } else {
      // 'range'
      if (!startDate || !endDate) {
        return res.status(400).json({ success: false, error: 'Start date and end date are required for range selection.' });
      }
      targetFiles = allFiles.filter(f => f.isoDate && f.isoDate >= startDate && f.isoDate <= endDate);
    }

    if (targetFiles.length === 0) {
      return res.status(400).json({ success: false, error: 'No workbooks found matching the selected dates.' });
    }

    // Deduplicate files by isoDate or filename
    const seenDates = new Set();
    const uniqueFiles = [];
    targetFiles.forEach(f => {
      const key = f.isoDate || f.filename;
      if (!seenDates.has(key)) {
        seenDates.add(key);
        uniqueFiles.push(f);
      }
    });

    const analysis = computeDateAnalysis(uniqueFiles);

    const fromStr = analysis.minDate || 'report';
    const toStr = analysis.maxDate || 'consolidated';
    const timestamp = Date.now();
    const outputFilename = `SCADA_Consolidated_${fromStr}_to_${toStr}_${timestamp}.xlsx`;
    const outputFilePath = path.join(OUTPUTS_DIR, outputFilename);

    // Merge using pure ExcelJS
    const mergeStats = await mergeWorkbooksWithExcelJS(uniqueFiles, worksheets, outputFilePath);

    const mergedReportRecord = {
      id: `merged_${timestamp}`,
      workbookName: outputFilename,
      filePath: outputFilePath,
      fileSize: fs.statSync(outputFilePath).size,
      createdAt: new Date().toISOString(),
      dateRange: mergeStats.dateRange,
      includedDates: analysis.existingDates.map(d => d.formatted),
      missingDates: analysis.missingDates.map(d => d.formatted),
      includedWorksheets: worksheets,
      sheetStats: mergeStats.sheets,
      totalRows: mergeStats.totalRows,
      totalFilesMerged: uniqueFiles.length,
      downloadUrl: `/api/download/${outputFilename}`,
      status: 'Completed',
    };

    mergedReportsList.unshift(mergedReportRecord);

    res.json({
      success: true,
      mergedReport: mergedReportRecord,
    });
  } catch (err) {
    console.error('Merge error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// List merged reports
app.get('/api/merged-reports', (req, res) => {
  res.json({
    reports: mergedReportsList,
    total: mergedReportsList.length,
  });
});

// Download consolidated or filtered Excel file
app.get('/api/download/:filename', (req, res) => {
  const { filename } = req.params;
  const filePath = path.join(OUTPUTS_DIR, filename);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ success: false, error: 'File not found or expired.' });
  }

  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  const fileStream = fs.createReadStream(filePath);
  fileStream.pipe(res);
});

// Data preview with sorting, filtering, searching and pagination
app.post('/api/preview-data', async (req, res) => {
  try {
    const {
      worksheet = 'DAILY REPORT',
      fileSource = 'all', // 'all' | fileId | mergedReportId
      filters = {},
      sortBy = '',
      sortOrder = 'asc',
      page = 1,
      pageSize = 25,
      search = '',
    } = req.body;

    let targetFiles = [];

    if (fileSource === 'all') {
      targetFiles = Array.from(uploadedFilesMap.values());
    } else if (fileSource.startsWith('merged_')) {
      const merged = mergedReportsList.find(m => m.id === fileSource);
      if (merged && fs.existsSync(merged.filePath)) {
        targetFiles = [{
          filename: merged.workbookName,
          filePath: merged.filePath,
          reportDate: 'Consolidated',
        }];
      }
    } else {
      const f = uploadedFilesMap.get(fileSource);
      if (f) targetFiles = [f];
    }

    if (targetFiles.length === 0) {
      return res.json({
        headers: [],
        records: [],
        totalCount: 0,
        page: 1,
        pageSize,
        totalPages: 0,
        filterOptions: {},
      });
    }

    const cat = getSheetCategory(worksheet);
    let allRecords = [];
    let headers = [];

    // Parse all matching sheets (utilizing in-memory cache to prevent repeatedly parsing)
    for (const file of targetFiles) {
      const cacheKey = `${file.id || file.filename}_${worksheet}`;
      if (sheetDataCache.has(cacheKey)) {
        const cached = sheetDataCache.get(cacheKey);
        if (cached.headers.length > 0) headers = cached.headers;
        allRecords.push(...cached.records);
        continue;
      }

      try {
        if (!fs.existsSync(file.filePath)) continue;
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.readFile(file.filePath);
        const ws = wb.getWorksheet(worksheet);
        if (!ws) continue;

        let sheetResult = { headers: [], records: [] };

        if (cat.startsWith('interruption')) {
          sheetResult = parseInterruptionWorksheet(ws, worksheet, file.reportDate);
        } else if (cat === 'load_sheet') {
          sheetResult = parseLoadSheetWorksheet(ws, file.reportDate);
        } else if (cat === 'feeder_master') {
          sheetResult = parseFeederMasterWorksheet(ws);
        } else if (cat === 'master_data') {
          sheetResult = parseMasterDataNewWorksheet(ws);
        } else {
          sheetResult = parseGenericWorksheet(ws, worksheet, file.reportDate);
        }

        if (sheetResult.headers.length > 0) headers = sheetResult.headers;
        sheetDataCache.set(cacheKey, sheetResult);
        allRecords.push(...sheetResult.records);
      } catch (err) {
        console.error(`Error previewing ${file.filename}:`, err);
      }
    }

    // Build filter dropdown options dynamically from actual data
    const filterOptions = {
      feeders: Array.from(new Set(allRecords.map(r => r['NAME OF FEEDER'] || r['Name of Feeder']).filter(Boolean))).sort(),
      pss: Array.from(new Set(allRecords.map(r => r['NAME OF PSS/GSS'] || r['Name of PSS/GSS']).filter(Boolean))).sort(),
      divisions: Array.from(new Set(allRecords.map(r => r['NAME OF DIVISION'] || r['Name of Division']).filter(Boolean))).sort(),
      interruptionTypes: Array.from(new Set(allRecords.map(r => r['INTERRUPTION TYPE']).filter(Boolean))).sort(),
      circles: Array.from(new Set(allRecords.map(r => r['CIRCLE'] || r['SD TAKEN BY-JEE/AEE/EEE']).filter(Boolean))).sort(),
      reportDates: Array.from(new Set(allRecords.map(r => r['Report Date']).filter(Boolean))).sort(),
    };

    // Apply Filters
    let filtered = allRecords.filter(row => {
      // Global search
      if (search && search.trim()) {
        const q = search.trim().toLowerCase();
        const matches = Object.values(row).some(val =>
          String(val || '').toLowerCase().includes(q)
        );
        if (!matches) return false;
      }

      // Column filters
      if (filters['Report Date'] && row['Report Date'] !== filters['Report Date']) {
        return false;
      }
      if (filters['NAME OF FEEDER']) {
        const feeder = row['NAME OF FEEDER'] || row['Name of Feeder'] || '';
        if (feeder !== filters['NAME OF FEEDER']) return false;
      }
      if (filters['NAME OF PSS/GSS']) {
        const pss = row['NAME OF PSS/GSS'] || row['Name of PSS/GSS'] || '';
        if (pss !== filters['NAME OF PSS/GSS']) return false;
      }
      if (filters['NAME OF DIVISION']) {
        const div = row['NAME OF DIVISION'] || row['Name of Division'] || '';
        if (div !== filters['NAME OF DIVISION']) return false;
      }
      if (filters['PSS AFFECTED'] && !String(row['PSS AFFECTED'] || '').toLowerCase().includes(filters['PSS AFFECTED'].toLowerCase())) {
        return false;
      }
      if (filters['INTERRUPTION TYPE'] && row['INTERRUPTION TYPE'] !== filters['INTERRUPTION TYPE']) {
        return false;
      }
      if (filters['INTERRUPTION DATE'] && row['INTERRUPTION DATE'] !== filters['INTERRUPTION DATE']) {
        return false;
      }
      if (filters['LOCATION'] && !String(row['LOCATION'] || '').toLowerCase().includes(filters['LOCATION'].toLowerCase())) {
        return false;
      }
      if (filters['REMARKS'] && !String(row['REMARKS'] || '').toLowerCase().includes(filters['REMARKS'].toLowerCase())) {
        return false;
      }
      if (filters['CIRCLE'] && row['CIRCLE'] !== filters['CIRCLE']) {
        return false;
      }
      if (filters['SD TAKEN BY-JEE/AEE/EEE'] && row['SD TAKEN BY-JEE/AEE/EEE'] !== filters['SD TAKEN BY-JEE/AEE/EEE']) {
        return false;
      }

      return true;
    });

    // Apply Sorting
    if (sortBy) {
      filtered.sort((a, b) => {
        let va = a[sortBy] !== undefined ? a[sortBy] : '';
        let vb = b[sortBy] !== undefined ? b[sortBy] : '';

        if (sortBy === 'DURATION' || sortBy.includes('TIME')) {
          return sortOrder === 'asc' ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
        }

        if (sortBy === 'S.NO' && !isNaN(va) && !isNaN(vb)) {
          return sortOrder === 'asc' ? Number(va) - Number(vb) : Number(vb) - Number(va);
        }

        const cmp = String(va).localeCompare(String(vb), undefined, { numeric: true, sensitivity: 'base' });
        return sortOrder === 'asc' ? cmp : -cmp;
      });
    }

    // Apply Pagination
    const totalCount = filtered.length;
    const p = Math.max(1, parseInt(page, 10) || 1);
    const sz = Math.max(5, parseInt(pageSize, 10) || 25);
    const totalPages = Math.ceil(totalCount / sz) || 1;
    const startIndex = (p - 1) * sz;
    const paginatedRecords = filtered.slice(startIndex, startIndex + sz);

    res.json({
      worksheet,
      category: cat,
      headers,
      records: paginatedRecords,
      totalCount,
      page: p,
      pageSize: sz,
      totalPages,
      filterOptions,
    });
  } catch (err) {
    console.error('Preview error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Export filtered records using ExcelJS
app.post('/api/export-filtered', async (req, res) => {
  try {
    const {
      worksheet = 'DAILY REPORT',
      records = [],
      headers = [],
      filterSummary = '',
    } = req.body;

    if (!records || records.length === 0) {
      return res.status(400).json({ success: false, error: 'No records to export.' });
    }

    const timestamp = Date.now();
    const exportFilename = `Filtered_${worksheet.replace(/[^\w]/g, '_')}_${timestamp}.xlsx`;
    const exportFilePath = path.join(OUTPUTS_DIR, exportFilename);

    await exportFilteredWithExcelJS(worksheet, headers, records, exportFilePath, filterSummary);

    res.json({
      success: true,
      filename: exportFilename,
      downloadUrl: `/api/download/${exportFilename}`,
      recordCount: records.length,
    });
  } catch (err) {
    console.error('Export error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// Serve static frontend build if present
const DIST_DIR = path.join(__dirname, '..', 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`[SCADA Report Manager Server] Running on http://localhost:${PORT}`);
});
