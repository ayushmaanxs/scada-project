/**
 * Client-Side ExcelJS Processing Engine
 * Designed for High Performance on Vercel (Zero 4.5 MB Function Payload Limit)
 *
 * Runs 100% in-browser using ExcelJS:
 * - Parses uploaded workbooks directly from ArrayBuffers in user memory
 * - Merges multi-sheet workbooks into consolidated Excel workbooks with SBPDCL styling
 * - Generates and triggers instant browser downloads
 * - Requires ZERO permanent storage, zero database, zero server upload
 */
import ExcelJS from 'exceljs/dist/exceljs.min.js';

export const STANDARD_HOURS = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00:00`);

export const STANDARD_WORKSHEETS = [
  {
    id: 'DAILY REPORT',
    name: 'DAILY REPORT',
    description: 'Main daily interruption records covering all 11KV & 33KV feeders across PESU area.',
    type: 'interruption',
  },
  {
    id: 'BD',
    name: 'BD',
    description: 'Breakdown interruption records with fault descriptions and restoration details.',
    type: 'interruption',
  },
  {
    id: '33KV SD,BD TRIP REPORT',
    name: '33KV SD,BD TRIP REPORT',
    description: '33KV feeder interruption records (Shutdown, Breakdown, Tripping) and load shifts.',
    type: 'interruption',
  },
  {
    id: 'conductor snap',
    name: 'conductor snap',
    description: 'Interruption incidents caused by conductor snapping with location details.',
    type: 'interruption',
  },
  {
    id: 'LOAD SHEET',
    name: 'LOAD SHEET',
    description: 'Hourly Grid/GSS MW load profile (00:00:00 to 23:00:00) and PESU Totals.',
    type: 'load',
  },
  {
    id: 'Sheet1',
    name: 'Sheet1',
    description: 'Feeder master reference table (Feeder Name, PSS/GSS, Division).',
    type: 'reference',
  },
  {
    id: 'MASTER DATA NEW',
    name: 'MASTER DATA NEW',
    description: 'Comprehensive master reference database (Feeder, PSS, Division, Circle).',
    type: 'reference',
  },
];

/**
 * Extracts date from filename e.g. DAILEY REPORT 01-09-2026.xlsx
 */
export function extractDateFromFilename(filename) {
  if (!filename) return null;

  // DD-MM-YYYY or DD_MM_YYYY
  const dmyMatch = filename.match(/(\d{1,2})[-_.](\d{1,2})[-_.](\d{4})/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = dmyMatch[2].padStart(2, '0');
    const year = dmyMatch[3];
    return {
      iso: `${year}-${month}-${day}`,
      formatted: `${day}-${month}-${year}`,
      day: parseInt(day, 10),
      month: parseInt(month, 10),
      year: parseInt(year, 10),
    };
  }

  // YYYY-MM-DD
  const ymdMatch = filename.match(/(\d{4})[-_.](\d{1,2})[-_.](\d{1,2})/);
  if (ymdMatch) {
    const year = ymdMatch[1];
    const month = ymdMatch[2].padStart(2, '0');
    const day = ymdMatch[3].padStart(2, '0');
    return {
      iso: `${year}-${month}-${day}`,
      formatted: `${day}-${month}-${year}`,
      day: parseInt(day, 10),
      month: parseInt(month, 10),
      year: parseInt(year, 10),
    };
  }

  return null;
}

/**
 * Safely extracts raw/calculated value from an ExcelJS Cell
 * Preserves formula results (.result), formatted times, dates, and cleans #N/A
 */
export function getCellValue(cell) {
  if (!cell || cell.value === null || cell.value === undefined) return '';
  let v = cell.value;

  if (typeof v === 'object' && v !== null) {
    if (v.result !== undefined && v.result !== null) {
      v = v.result;
    } else if (v.richText && Array.isArray(v.richText)) {
      v = v.richText.map(t => t.text).join('');
    } else if (v.text !== undefined) {
      v = v.text;
    } else if (v.error) {
      return '';
    }
  }

  // Pure time or date
  if (v instanceof Date && !isNaN(v)) {
    if (v.getFullYear() <= 1900) {
      const h = String(v.getUTCHours()).padStart(2, '0');
      const m = String(v.getUTCMinutes()).padStart(2, '0');
      const s = String(v.getUTCSeconds()).padStart(2, '0');
      return `${h}:${m}:${s}`;
    }
    const y = v.getUTCFullYear();
    const m = String(v.getUTCMonth() + 1).padStart(2, '0');
    const d = String(v.getUTCDate()).padStart(2, '0');
    return `${d}-${m}-${y}`;
  }

  // Decimal fraction representing time (e.g. 0.128472222222222 -> 03:05:00)
  if (typeof v === 'number' && v >= 0 && v < 1) {
    const totalSec = Math.round(v * 86400);
    const h = String(Math.floor(totalSec / 3600)).padStart(2, '0');
    const m = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
    const s = String(totalSec % 60).padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  const str = String(v).trim();
  if (str === 'NaN' || str === 'undefined' || str === 'null' || str === '#N/A') return '';
  return str;
}

/**
 * Categorizes sheet name with heuristic content inspection
 */
export function getSheetCategory(sheetName, worksheet = null) {
  const norm = (sheetName || '').trim().toLowerCase();
  if (norm === 'daily report' || (norm.includes('daily') && norm.includes('report'))) return 'interruption_main';
  if (norm === 'bd' || norm.includes('breakdown')) return 'interruption_bd';
  if (norm === '33kv sd,bd trip report' || (norm.includes('33kv') && (norm.includes('trip') || norm.includes('sd')))) return 'interruption_33kv';
  if (norm === 'conductor snap' || (norm.includes('conductor') && norm.includes('snap'))) return 'interruption_snap';
  if (norm === 'load sheet' || (norm.includes('load') && (norm.includes('sheet') || norm.includes('mw')))) return 'load_sheet';
  if (norm === 'sheet1' || norm.includes('feeder master')) return 'feeder_master';
  if (norm === 'master data new' || (norm.includes('master') && norm.includes('data'))) return 'master_data';

  // Smart content inspection on first 6 rows
  if (worksheet && worksheet.rowCount > 0) {
    let headerText = '';
    for (let r = 1; r <= Math.min(worksheet.rowCount, 6); r++) {
      worksheet.getRow(r).eachCell({ includeEmpty: false }, (cell) => {
        headerText += ' ' + getCellValue(cell).toUpperCase();
      });
    }

    if (headerText.includes('FEEDER') && (headerText.includes('INTERRUPTION') || headerText.includes('RESTORATION') || headerText.includes('PSS'))) {
      return 'interruption_main';
    }
    if (headerText.includes('TIME') && (headerText.includes('00:00') || headerText.includes('MW') || headerText.includes('GRID'))) {
      return 'load_sheet';
    }
    if (headerText.includes('FEEDER') && headerText.includes('DIVISION')) {
      return 'feeder_master';
    }
  }

  return 'generic';
}

/**
 * Parses any generic or non-standard worksheet
 */
export function parseGenericWorksheet(worksheet, sheetName, reportDate) {
  if (!worksheet || worksheet.rowCount === 0) return { headers: [], records: [] };

  let headerRowIndex = 1;
  for (let r = 1; r <= Math.min(worksheet.rowCount, 10); r++) {
    const row = worksheet.getRow(r);
    let cellCount = 0;
    row.eachCell({ includeEmpty: false }, () => { cellCount++; });
    if (cellCount >= 2) {
      headerRowIndex = r;
      break;
    }
  }

  const headerRow = worksheet.getRow(headerRowIndex);
  const rawHeaders = [];
  const colIndices = [];

  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    const val = getCellValue(cell);
    if (val) {
      rawHeaders.push(val);
      colIndices.push(colNumber);
    }
  });

  const cleanHeaders = rawHeaders.length > 0 ? rawHeaders : ['Column 1'];
  const finalHeaders = ['Report Date', ...cleanHeaders];
  const records = [];

  for (let r = headerRowIndex + 1; r <= worksheet.rowCount; r++) {
    const row = worksheet.getRow(r);
    let hasData = false;
    const record = {
      _id: `GENERIC_${sheetName}_${r}`,
      'Report Date': reportDate || '',
      sheetName,
    };

    colIndices.forEach((colNumber, idx) => {
      const hName = cleanHeaders[idx] || `Col_${colNumber}`;
      const val = getCellValue(row.getCell(colNumber));
      if (val) hasData = true;
      record[hName] = val;
    });

    if (hasData) records.push(record);
  }

  return { headers: finalHeaders, records };
}

/**
 * Parses Interruption Worksheets (DAILY REPORT, BD, 33KV, Conductor Snap)
 */
export function parseInterruptionWorksheet(worksheet, sheetName, reportDate) {
  if (!worksheet || worksheet.rowCount === 0) return { headers: [], records: [] };

  // Detect header row (normally Row 4) and Feeder column
  let headerRowIndex = 4;
  let feederColIdx = 2;
  const row4 = worksheet.getRow(4);
  let foundFeeder = false;

  row4.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    if (!foundFeeder && getCellValue(cell).toUpperCase().includes('FEEDER')) {
      headerRowIndex = 4;
      feederColIdx = colNumber;
      foundFeeder = true;
    }
  });

  if (!foundFeeder) {
    for (let r = 1; r <= Math.min(worksheet.rowCount, 10); r++) {
      const row = worksheet.getRow(r);
      row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
        if (!foundFeeder && getCellValue(cell).toUpperCase().includes('FEEDER')) {
          headerRowIndex = r;
          feederColIdx = colNumber;
          foundFeeder = true;
        }
      });
      if (foundFeeder) break;
    }
  }

  const headerRow = worksheet.getRow(headerRowIndex);
  const rawHeaders = [];
  for (let c = 1; c <= 16; c++) {
    const val = getCellValue(headerRow.getCell(c));
    rawHeaders.push(val);
  }

  const cleanHeaders = rawHeaders.map((h, idx) => {
    const up = (h || '').toUpperCase();
    if (up.includes('S.NO') || up.includes('SL.NO') || up === 'SL NO' || up === 'S NO') return 'S.NO';
    if (up.includes('NAME OF FEEDER') || up === 'FEEDER') return 'NAME OF FEEDER';
    if (up.includes('PSS/GSS') || (up.includes('PSS') && !up.includes('AFFECTED'))) return 'NAME OF PSS/GSS';
    if (up.includes('DIVISION')) return 'NAME OF DIVISION';
    if (up.includes('PSS AFFECTED')) return 'PSS AFFECTED';
    if (up.includes('INTERRUPTION TYPE')) return 'INTERRUPTION TYPE';
    if (up.includes('INTERRUPTION DATE')) return 'INTERRUPTION DATE';
    if (up.includes('INTERRUPTION TIME')) return 'INTERRUPTION TIME';
    if (up.includes('RESTORATION TIME')) return 'RESTORATION TIME';
    if (up.includes('DURATION')) return 'DURATION';
    if (up.includes('RESTORATION DATE')) return 'RESTORATION DATE';
    if (up.includes('REMARKS')) return 'REMARKS';
    if (up.includes('LOCATION')) return 'LOCATION';
    if (up.includes('SD TAKEN BY') || up.includes('JEE/AEE/EEE')) return 'SD TAKEN BY-JEE/AEE/EEE';
    if (up === 'CIRCLE' || up.includes('CIRCLE')) return 'CIRCLE';
    return h || `COL_${idx + 1}`;
  }).filter(h => h && !h.startsWith('COL_'));

  const records = [];
  let consecutiveEmptyRows = 0;

  for (let r = headerRowIndex + 1; r <= worksheet.rowCount; r++) {
    const row = worksheet.getRow(r);
    const feederCell = row.getCell(feederColIdx);
    const feederVal = getCellValue(feederCell);

    // Fast-break: after 5 consecutive rows with empty feeder, data block has ended
    if (!feederVal || feederVal === '#N/A') {
      consecutiveEmptyRows++;
      if (consecutiveEmptyRows >= 5) break;
      continue;
    }

    consecutiveEmptyRows = 0;

    const record = {
      _id: `${sheetName}_${reportDate}_${r}`,
      sheetName,
      'Report Date': reportDate || '',
    };

    cleanHeaders.forEach((header, colIdx) => {
      const cell = row.getCell(colIdx + 1);
      record[header] = getCellValue(cell);
    });

    records.push(record);
  }

  const finalHeaders = ['Report Date', ...cleanHeaders];
  return { headers: finalHeaders, records };
}

/**
 * Parses LOAD SHEET (Hourly 24-hr MW profile)
 */
export function parseLoadSheetWorksheet(worksheet, reportDate) {
  if (!worksheet || worksheet.rowCount === 0) return { headers: [], records: [] };

  let timeRowIndex = 5;
  const row5 = worksheet.getRow(5);
  const row5Cell2 = getCellValue(row5.getCell(2)).toUpperCase();
  if (row5Cell2 !== 'TIME') {
    for (let r = 1; r <= Math.min(worksheet.rowCount, 8); r++) {
      if (getCellValue(worksheet.getRow(r).getCell(2)).toUpperCase() === 'TIME') {
        timeRowIndex = r;
        break;
      }
    }
  }

  const hours = STANDARD_HOURS;
  const headers = ['Report Date', 'S.NO', 'Grid/GSS', ...hours, 'Maximum Load (IN MW)'];
  const records = [];

  for (let r = timeRowIndex + 1; r <= worksheet.rowCount; r++) {
    const row = worksheet.getRow(r);
    const stationName = getCellValue(row.getCell(2));
    if (!stationName) continue;

    const record = {
      _id: `LOAD_${reportDate}_${r}`,
      sheetName: 'LOAD SHEET',
      'Report Date': reportDate || '',
      'S.NO': records.length + 1,
      'Grid/GSS': stationName,
    };

    let hasLoadData = false;
    hours.forEach((h, idx) => {
      const cellVal = getCellValue(row.getCell(3 + idx));
      if (cellVal) hasLoadData = true;
      record[h] = cellVal;
    });

    record['Maximum Load (IN MW)'] = getCellValue(row.getCell(27));
    if (hasLoadData || record['Maximum Load (IN MW)']) {
      records.push(record);
    }
  }

  return { headers, records };
}

/**
 * Parses Feeder Master Sheet1
 */
export function parseFeederMasterWorksheet(worksheet) {
  if (!worksheet || worksheet.rowCount === 0) return { headers: [], records: [] };

  const headers = ['S.NO', 'Name of Feeder', 'Name of PSS/GSS', 'Name of Division'];
  const records = [];

  for (let r = 2; r <= worksheet.rowCount; r++) {
    const row = worksheet.getRow(r);
    const feeder = getCellValue(row.getCell(2));
    const pss = getCellValue(row.getCell(3));
    const division = getCellValue(row.getCell(4));

    if (!feeder && !pss) continue;

    records.push({
      _id: `FEEDER_MASTER_${r}`,
      sheetName: 'Sheet1',
      'S.NO': records.length + 1,
      'Name of Feeder': feeder,
      'Name of PSS/GSS': pss,
      'Name of Division': division,
    });
  }

  return { headers, records };
}

/**
 * Parses MASTER DATA NEW
 */
export function parseMasterDataNewWorksheet(worksheet) {
  if (!worksheet || worksheet.rowCount === 0) return { headers: [], records: [] };

  const headers = ['S.NO', 'Name of Feeder', 'Name of PSS/GSS', 'Name of Division', 'CIRCLE'];
  const records = [];

  for (let r = 2; r <= worksheet.rowCount; r++) {
    const row = worksheet.getRow(r);
    const feeder = getCellValue(row.getCell(2));
    const pss = getCellValue(row.getCell(3));
    const division = getCellValue(row.getCell(4));
    const circle = getCellValue(row.getCell(5));

    if (!feeder && !pss) continue;

    records.push({
      _id: `MASTER_DATA_NEW_${r}`,
      sheetName: 'MASTER DATA NEW',
      'S.NO': records.length + 1,
      'Name of Feeder': feeder,
      'Name of PSS/GSS': pss,
      'Name of Division': division,
      'CIRCLE': circle,
    });
  }

  return { headers, records };
}

/**
 * Parses an entire Workbook ArrayBuffer in the browser
 */
export async function parseWorkbookArrayBuffer(arrayBuffer, filename, fileId = null) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(arrayBuffer);

  const dateInfo = extractDateFromFilename(filename);
  const sheetNames = wb.worksheets.map(ws => ws.name);
  const parsedSheets = {};

  const sheetSummaries = sheetNames.map(name => {
    const ws = wb.getWorksheet(name);
    const cat = getSheetCategory(name, ws);
    let rowCount = 0;
    let headers = [];

    let parsed = { headers: [], records: [] };
    if (cat.startsWith('interruption')) {
      parsed = parseInterruptionWorksheet(ws, name, dateInfo ? dateInfo.formatted : '');
    } else if (cat === 'load_sheet') {
      parsed = parseLoadSheetWorksheet(ws, dateInfo ? dateInfo.formatted : '');
    } else if (cat === 'feeder_master') {
      parsed = parseFeederMasterWorksheet(ws);
    } else if (cat === 'master_data') {
      parsed = parseMasterDataNewWorksheet(ws);
    } else {
      parsed = parseGenericWorksheet(ws, name, dateInfo ? dateInfo.formatted : '');
    }

    rowCount = parsed.records.length;
    headers = parsed.headers;
    parsedSheets[name] = parsed;

    return {
      sheetName: name,
      category: cat,
      rowCount,
      headers,
    };
  });

  const totalRecords = sheetSummaries.reduce((sum, s) => sum + s.rowCount, 0);

  return {
    id: fileId || `file_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    filename,
    originalName: filename,
    fileSize: arrayBuffer.byteLength,
    uploadTime: new Date().toISOString(),
    status: 'Ready',
    reportDate: dateInfo ? dateInfo.formatted : null,
    isoDate: dateInfo ? dateInfo.iso : null,
    sheetNames,
    sheetSummaries,
    totalRecords,
    parsedSheets,
  };
}

/**
 * Merges selected worksheets across multiple files client-side
 * Returns a Blob and metadata for direct browser download
 */
export async function mergeWorkbooksClientSide(files, selectedSheets) {
  if (!files || files.length === 0) throw new Error('No files selected for consolidation.');
  if (!selectedSheets || selectedSheets.length === 0) throw new Error('No worksheets selected for consolidation.');

  const outWorkbook = new ExcelJS.Workbook();
  outWorkbook.creator = 'SCADA Report Manager (PESU Patna)';
  outWorkbook.created = new Date();

  // Sort files by date
  const sortedFiles = [...files].sort((a, b) => {
    if (a.isoDate && b.isoDate) return a.isoDate.localeCompare(b.isoDate);
    return a.filename.localeCompare(b.filename);
  });

  const datesWithValues = sortedFiles.map(f => f.reportDate).filter(Boolean);
  const dateRangeStr = datesWithValues.length > 0
    ? `${datesWithValues[0]} to ${datesWithValues[datesWithValues.length - 1]}`
    : `Consolidated Report`;

  const mergedStats = {
    totalFiles: sortedFiles.length,
    sheets: {},
    dateRange: {
      from: datesWithValues[0] || 'N/A',
      to: datesWithValues[datesWithValues.length - 1] || 'N/A',
    },
    totalRows: 0,
  };

  for (const targetSheetName of selectedSheets) {
    const ws = outWorkbook.addWorksheet(targetSheetName.substring(0, 31));

    // Organization Header Blocks
    const titleRow1 = ws.addRow(['SOUTH BIHAR POWER DISTRIBUTION CO. LTD.']);
    titleRow1.font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FF16191D' } };

    const titleRow2 = ws.addRow(['PESU AREA , PATNA']);
    titleRow2.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FF374151' } };

    const titleRow3 = ws.addRow([`CONSOLIDATED ${targetSheetName.toUpperCase()} | ${dateRangeStr}`]);
    titleRow3.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FF2E7D32' } };

    ws.addRow([]); // Blank spacer

    let headers = [];
    let combinedRecords = [];
    const cat = getSheetCategory(targetSheetName);

    // Collect records from parsedSheets of each file
    sortedFiles.forEach(file => {
      const parsed = file.parsedSheets?.[targetSheetName];
      if (parsed && parsed.records && parsed.records.length > 0) {
        if (headers.length === 0 && parsed.headers.length > 0) {
          headers = parsed.headers;
        }
        combinedRecords.push(...parsed.records);
      }
    });

    if (cat.startsWith('interruption')) {
      // Re-number S.NO sequentially 1..N
      combinedRecords.forEach((rec, idx) => {
        rec['S.NO'] = idx + 1;
      });

      if (headers.length === 0) {
        headers = [
          'Report Date', 'S.NO', 'NAME OF FEEDER', 'NAME OF PSS/GSS', 'NAME OF DIVISION',
          'PSS AFFECTED', 'INTERRUPTION TYPE', 'INTERRUPTION DATE', 'INTERRUPTION TIME',
          'RESTORATION TIME', 'DURATION', 'RESTORATION DATE', 'REMARKS', 'LOCATION',
          'CIRCLE', 'SD TAKEN BY-JEE/AEE/EEE',
        ];
      }

      // Add Header Row
      const headerRow = ws.addRow(headers);
      headerRow.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF21252B' }, // Dark charcoal
      };
      headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

      // Add Data Rows
      combinedRecords.forEach(rec => {
        const rowData = headers.map(h => rec[h] !== undefined ? rec[h] : '');
        const row = ws.addRow(rowData);
        row.font = { name: 'Arial', size: 9 };
        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
          };
          const colName = headers[colNumber - 1] || '';
          if (
            colName === 'S.NO' ||
            colName.includes('DATE') ||
            colName.includes('TIME') ||
            colName === 'DURATION' ||
            colName === 'INTERRUPTION TYPE'
          ) {
            cell.alignment = { horizontal: 'center' };
          }
        });
      });

      mergedStats.sheets[targetSheetName] = combinedRecords.length;
      mergedStats.totalRows += combinedRecords.length;

    } else if (cat === 'load_sheet') {
      headers = ['Report Date', 'S.NO', 'Grid/GSS', ...STANDARD_HOURS, 'Maximum Load (IN MW)'];

      const headerRow = ws.addRow(headers);
      headerRow.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF21252B' },
      };
      headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

      combinedRecords.forEach(rec => {
        const rowData = headers.map(h => rec[h] !== undefined ? rec[h] : '');
        const row = ws.addRow(rowData);
        row.font = { name: 'Arial', size: 9 };
        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
          };
          if (colNumber !== 3) cell.alignment = { horizontal: 'center' };
        });
      });

      mergedStats.sheets[targetSheetName] = combinedRecords.length;
      mergedStats.totalRows += combinedRecords.length;

    } else if (cat === 'feeder_master' || cat === 'master_data') {
      // Deduplicate master data rows
      const uniqueMap = new Map();
      combinedRecords.forEach(rec => {
        const key = `${rec['Name of Feeder']}_${rec['Name of PSS/GSS']}`;
        if (!uniqueMap.has(key)) uniqueMap.set(key, rec);
      });
      const uniqueList = Array.from(uniqueMap.values());
      uniqueList.forEach((rec, idx) => { rec['S.NO'] = idx + 1; });

      if (headers.length === 0) {
        headers = cat === 'feeder_master'
          ? ['S.NO', 'Name of Feeder', 'Name of PSS/GSS', 'Name of Division']
          : ['S.NO', 'Name of Feeder', 'Name of PSS/GSS', 'Name of Division', 'CIRCLE'];
      }

      const headerRow = ws.addRow(headers);
      headerRow.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF21252B' },
      };

      uniqueList.forEach(rec => {
        const row = ws.addRow(headers.map(h => rec[h] || ''));
        row.font = { name: 'Arial', size: 9 };
      });

      mergedStats.sheets[targetSheetName] = uniqueList.length;
      mergedStats.totalRows += uniqueList.length;

    } else {
      // Generic or non-standard worksheet
      if (headers.length === 0 && combinedRecords.length > 0) {
        const keySet = new Set(['Report Date']);
        combinedRecords.forEach(r => {
          Object.keys(r).forEach(k => {
            if (!k.startsWith('_') && k !== 'sheetName') keySet.add(k);
          });
        });
        headers = Array.from(keySet);
      }

      if (headers.length > 0) {
        const headerRow = ws.addRow(headers);
        headerRow.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
        headerRow.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF21252B' },
        };
        headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

        combinedRecords.forEach(rec => {
          const rowData = headers.map(h => rec[h] !== undefined ? rec[h] : '');
          const row = ws.addRow(rowData);
          row.font = { name: 'Arial', size: 9 };
          row.eachCell({ includeEmpty: true }, (cell) => {
            cell.border = {
              top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
              bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
              left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
              right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            };
          });
        });

        mergedStats.sheets[targetSheetName] = combinedRecords.length;
        mergedStats.totalRows += combinedRecords.length;
      }
    }

    // Auto-adjust column widths
    ws.columns.forEach((column, index) => {
      let maxLen = (headers[index] || '').length;
      column.eachCell({ includeEmpty: false }, (cell, rowNumber) => {
        if (rowNumber > 4) {
          const valLen = String(cell.value || '').length;
          if (valLen > maxLen) maxLen = valLen;
        }
      });
      column.width = Math.min(Math.max(maxLen + 3, 10), 45);
    });
  }

  const buffer = await outWorkbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `CONSOLIDATED_INTERRUPTION_REPORT_${timestamp}.xlsx`;

  return {
    blob,
    filename,
    stats: mergedStats,
  };
}

/**
 * Exports filtered records client-side as an Excel file
 */
export async function exportFilteredClientSide(worksheetName, headers, records, filterSummary = '') {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'SCADA Report Manager (PESU Patna)';
  const ws = wb.addWorksheet(worksheetName.substring(0, 31));

  const t1 = ws.addRow(['SOUTH BIHAR POWER DISTRIBUTION CO. LTD.']);
  t1.font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FF16191D' } };

  const t2 = ws.addRow(['PESU AREA , PATNA']);
  t2.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FF374151' } };

  const t3 = ws.addRow([`FILTERED EXPORT: ${worksheetName.toUpperCase()} | Generated: ${new Date().toLocaleString()}`]);
  t3.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FF2E7D32' } };

  if (filterSummary) {
    const t4 = ws.addRow([`Filters: ${filterSummary}`]);
    t4.font = { name: 'Arial', size: 8, italic: true, color: { argb: 'FF6B7280' } };
  }

  ws.addRow([]); // Blank spacer

  const headerRow = ws.addRow(headers);
  headerRow.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF21252B' },
  };
  headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

  records.forEach(rec => {
    const rowData = headers.map(h => rec[h] !== undefined ? rec[h] : '');
    const row = ws.addRow(rowData);
    row.font = { name: 'Arial', size: 9 };
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      };
    });
  });

  // Adjust widths
  ws.columns.forEach((column, index) => {
    let maxLen = (headers[index] || '').length;
    column.eachCell({ includeEmpty: false }, (cell, rowNumber) => {
      if (rowNumber > 4) {
        const valLen = String(cell.value || '').length;
        if (valLen > maxLen) maxLen = valLen;
      }
    });
    column.width = Math.min(Math.max(maxLen + 3, 10), 45);
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  const safeName = worksheetName.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `FILTERED_${safeName}_${Date.now()}.xlsx`;

  return { blob, filename };
}

/**
 * Triggers direct browser download for a Blob
 */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/**
 * Analyzes sequence continuity and flags missing calendar days
 */
export function analyzeDateContinuity(files) {
  const parsedDates = [];
  files.forEach(f => {
    if (f.reportDate) {
      const match = f.reportDate.match(/^(\d{2})-(\d{2})-(\d{4})$/);
      if (match) {
        parsedDates.push({
          day: parseInt(match[1], 10),
          month: parseInt(match[2], 10),
          year: parseInt(match[3], 10),
          formatted: f.reportDate,
          iso: `${match[3]}-${match[2]}-${match[1]}`,
          filename: f.filename,
        });
      }
    }
  });

  if (parsedDates.length < 2) {
    return {
      existingDates: parsedDates,
      missingDates: [],
      hasGaps: false,
      dateRange: parsedDates.length === 1 ? { from: parsedDates[0].formatted, to: parsedDates[0].formatted } : null,
    };
  }

  // Sort chronologically
  parsedDates.sort((a, b) => a.iso.localeCompare(b.iso));

  const minDate = new Date(`${parsedDates[0].iso}T00:00:00Z`);
  const maxDate = new Date(`${parsedDates[parsedDates.length - 1].iso}T00:00:00Z`);

  const existingIsoSet = new Set(parsedDates.map(d => d.iso));
  const missingDates = [];

  const curr = new Date(minDate);
  while (curr <= maxDate) {
    const y = curr.getUTCFullYear();
    const m = String(curr.getUTCMonth() + 1).padStart(2, '0');
    const d = String(curr.getUTCDate()).padStart(2, '0');
    const iso = `${y}-${m}-${d}`;
    const formatted = `${d}-${m}-${y}`;

    if (!existingIsoSet.has(iso)) {
      missingDates.push({ iso, formatted, day: parseInt(d, 10), month: parseInt(m, 10), year: y });
    }
    curr.setUTCDate(curr.getUTCDate() + 1);
  }

  return {
    existingDates: parsedDates,
    missingDates,
    hasGaps: missingDates.length > 0,
    totalExpectedDays: Math.round((maxDate - minDate) / (1000 * 60 * 60 * 24)) + 1,
    dateRange: {
      from: parsedDates[0].formatted,
      to: parsedDates[parsedDates.length - 1].formatted,
    },
  };
}

