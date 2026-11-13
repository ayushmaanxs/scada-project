const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

/**
 * Standard 24 hours (00:00:00 through 23:00:00)
 */
const STANDARD_HOURS = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00:00`);

/**
 * Recognizes dates from filenames like:
 * DAILEY REPORT 01-09-2026.xlsx
 * DAILY REPORT 24-09-2026.xlsx
 * DAILY REPORT-30-09-2026.xlsx
 */
function extractDateFromFilename(filename) {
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
 * Safely extract raw/calculated cell value from an ExcelJS Cell object
 * Preserves formula results, does not invent values, handles nulls and #N/A cleanly
 */
function getCellValue(cell) {
  if (!cell || cell.value === null || cell.value === undefined) return '';
  let v = cell.value;

  // If formula or rich text object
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

  // If Date object
  if (v instanceof Date && !isNaN(v)) {
    // Pure time of day (represented with base year <= 1900 in Excel)
    if (v.getFullYear() <= 1900) {
      const h = String(v.getUTCHours()).padStart(2, '0');
      const m = String(v.getUTCMinutes()).padStart(2, '0');
      const s = String(v.getUTCSeconds()).padStart(2, '0');
      return `${h}:${m}:${s}`;
    }
    // Regular calendar date
    const y = v.getUTCFullYear();
    const m = String(v.getUTCMonth() + 1).padStart(2, '0');
    const d = String(v.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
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
 * Detect sheet category based on sheet name and optional content inspection
 */
function getSheetCategory(sheetName, worksheet = null) {
  const norm = (sheetName || '').trim().toLowerCase();
  if (norm === 'daily report' || (norm.includes('daily') && norm.includes('report'))) return 'interruption_main';
  if (norm === 'bd' || norm.includes('breakdown')) return 'interruption_bd';
  if (norm === '33kv sd,bd trip report' || (norm.includes('33kv') && (norm.includes('trip') || norm.includes('sd')))) return 'interruption_33kv';
  if (norm === 'conductor snap' || (norm.includes('conductor') && norm.includes('snap'))) return 'interruption_snap';
  if (norm === 'load sheet' || (norm.includes('load') && (norm.includes('sheet') || norm.includes('mw')))) return 'load_sheet';
  if (norm === 'sheet1' || norm.includes('feeder master')) return 'feeder_master';
  if (norm === 'master data new' || (norm.includes('master') && norm.includes('data'))) return 'master_data';

  // Smart content-based inspection fallback if worksheet object is available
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
 * Parse any generic or non-standard worksheet safely
 */
function parseGenericWorksheet(worksheet, sheetName, reportDate) {
  if (!worksheet || worksheet.rowCount === 0) return { headers: [], records: [] };

  // Detect first non-empty row with at least 2 cells as the header row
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
 * Optimized Interruption Worksheet Parser
 * - Reads headers on row 4
 * - Ignores title rows and empty formatting rows
 * - Fast-breaks after consecutive empty feeder rows (stops scanning empty formula padding)
 */
function parseInterruptionWorksheet(worksheet, sheetName, reportDate) {
  if (!worksheet || worksheet.rowCount === 0) return { headers: [], records: [] };

  // Determine actual header row (Row 4 in SBPDCL standard workbooks)
  let headerRowIndex = 4;
  const row4 = worksheet.getRow(4);
  const row4Feeder = getCellValue(row4.getCell(2)).toUpperCase();
  if (!row4Feeder.includes('FEEDER')) {
    // Fallback scan if not on row 4
    for (let r = 1; r <= Math.min(worksheet.rowCount, 10); r++) {
      const row = worksheet.getRow(r);
      const c2 = getCellValue(row.getCell(2)).toUpperCase();
      if (c2.includes('FEEDER')) {
        headerRowIndex = r;
        break;
      }
    }
  }

  const headerRow = worksheet.getRow(headerRowIndex);
  const rawHeaders = [];
  // Standard interruption sheets have at most 14 meaningful columns
  for (let c = 1; c <= 14; c++) {
    const val = getCellValue(headerRow.getCell(c));
    rawHeaders.push(val);
  }

  // Standardize headers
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

  const feederColIdx = 2; // Column B in all SBPDCL interruption sheets

  const records = [];
  let consecutiveEmptyRows = 0;

  for (let r = headerRowIndex + 1; r <= worksheet.rowCount; r++) {
    const row = worksheet.getRow(r);
    const feederCell = row.getCell(feederColIdx);
    const feederVal = getCellValue(feederCell);

    // Fast-break: after 5 consecutive rows with empty feeder, data block has ended
    if (!feederVal || feederVal === '#N/A') {
      consecutiveEmptyRows++;
      if (consecutiveEmptyRows >= 5) {
        break; // Stop parsing thousands of empty formula-padded rows!
      }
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
 * Optimized Load Sheet Parser
 * - Reads two-row header: Row 4 (Grid/GSS), Row 5 (TIME, 00:00:00 ... 23:00:00)
 * - Preserves Grid/GSS and all 24 hourly MW columns
 * - Fast-breaks when stations end
 */
function parseLoadSheetWorksheet(worksheet, reportDate) {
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
    const station = getCellValue(row.getCell(2)) || getCellValue(row.getCell(1));
    if (!station || station.toUpperCase() === 'TIME' || station === 'NaN') {
      continue;
    }

    const record = {
      _id: `LOAD_${reportDate}_${r}`,
      'Report Date': reportDate || '',
      'S.NO': getCellValue(row.getCell(1)),
      'Grid/GSS': station,
      'Maximum Load (IN MW)': getCellValue(row.getCell(27)) || getCellValue(row.getCell(row.cellCount)),
      sheetName: 'LOAD SHEET',
    };

    hours.forEach((h, idx) => {
      record[h] = getCellValue(row.getCell(idx + 3));
    });

    records.push(record);
  }

  return { headers, records };
}

/**
 * Optimized Feeder Master (Sheet1) Parser
 */
function parseFeederMasterWorksheet(worksheet) {
  if (!worksheet || worksheet.rowCount === 0) return { headers: [], records: [] };

  const headers = ['S.NO', 'Name of Feeder', 'Name of PSS/GSS', 'Name of Division'];
  const records = [];

  for (let r = 2; r <= worksheet.rowCount; r++) {
    const row = worksheet.getRow(r);
    const feeder = getCellValue(row.getCell(2));
    if (!feeder) continue;

    records.push({
      _id: `SHEET1_${r}`,
      'S.NO': getCellValue(row.getCell(1)) || r - 1,
      'Name of Feeder': feeder,
      'Name of PSS/GSS': getCellValue(row.getCell(3)),
      'Name of Division': getCellValue(row.getCell(4)),
      sheetName: 'Sheet1',
    });
  }

  return { headers, records };
}

/**
 * Optimized MASTER DATA NEW Parser
 */
function parseMasterDataNewWorksheet(worksheet) {
  if (!worksheet || worksheet.rowCount === 0) return { headers: [], records: [] };

  const headers = ['S.NO', 'Name of Feeder', 'Name of PSS/GSS', 'Name of Division', 'CIRCLE'];
  const records = [];

  // Data starts at row 2, offset at column 3 (C)
  for (let r = 2; r <= worksheet.rowCount; r++) {
    const row = worksheet.getRow(r);
    // Name of feeder is at column 4 (D)
    const feeder = getCellValue(row.getCell(4));
    if (!feeder) continue;

    records.push({
      _id: `MASTER_${r}`,
      'S.NO': getCellValue(row.getCell(3)) || records.length + 1,
      'Name of Feeder': feeder,
      'Name of PSS/GSS': getCellValue(row.getCell(5)),
      'Name of Division': getCellValue(row.getCell(6)),
      'CIRCLE': getCellValue(row.getCell(7)),
      sheetName: 'MASTER DATA NEW',
    });
  }

  return { headers, records };
}

/**
 * Inspect an Excel workbook file efficiently with ExcelJS
 * Reads only meaningful records without iterating thousands of empty padding cells
 */
async function inspectWorkbookWithExcelJS(filePath, originalFilename) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);

  const dateInfo = extractDateFromFilename(originalFilename);
  const sheetNames = workbook.worksheets.map(ws => ws.name);

  const sheetSummaries = sheetNames.map(name => {
    const ws = workbook.getWorksheet(name);
    const cat = getSheetCategory(name, ws);
    let rowCount = 0;
    let headers = [];

    if (cat.startsWith('interruption')) {
      const parsed = parseInterruptionWorksheet(ws, name, dateInfo ? dateInfo.formatted : '');
      rowCount = parsed.records.length;
      headers = parsed.headers;
    } else if (cat === 'load_sheet') {
      const parsed = parseLoadSheetWorksheet(ws, dateInfo ? dateInfo.formatted : '');
      rowCount = parsed.records.length;
      headers = parsed.headers;
    } else if (cat === 'feeder_master') {
      const parsed = parseFeederMasterWorksheet(ws);
      rowCount = parsed.records.length;
      headers = parsed.headers;
    } else if (cat === 'master_data') {
      const parsed = parseMasterDataNewWorksheet(ws);
      rowCount = parsed.records.length;
      headers = parsed.headers;
    } else {
      const parsed = parseGenericWorksheet(ws, name, dateInfo ? dateInfo.formatted : '');
      rowCount = parsed.records.length;
      headers = parsed.headers;
    }

    return {
      sheetName: name,
      category: cat,
      rowCount,
      headers,
    };
  });

  return {
    filename: originalFilename,
    filePath,
    dateInfo,
    reportDate: dateInfo ? dateInfo.formatted : null,
    isoDate: dateInfo ? dateInfo.iso : null,
    sheetNames,
    sheetSummaries,
    totalRecords: sheetSummaries.reduce((sum, s) => sum + s.rowCount, 0),
  };
}

/**
 * Merge multiple workbooks into a single consolidated Excel file using ExcelJS
 * Optimizations:
 * - Reads only selected worksheets
 * - Fast-breaks empty rows
 * - Keeps separate worksheets
 * - Renumbers S.NO sequentially in output
 * - Applies clean enterprise layout and borders
 */
async function mergeWorkbooksWithExcelJS(fileRecords, selectedSheets, outputFilePath) {
  const outWorkbook = new ExcelJS.Workbook();
  outWorkbook.creator = 'SCADA Report Manager';
  outWorkbook.lastModifiedBy = 'SCADA Operator';
  outWorkbook.created = new Date();
  outWorkbook.modified = new Date();

  // Sort files by date ascending
  fileRecords.sort((a, b) => {
    const da = a.isoDate || a.filename;
    const db = b.isoDate || b.filename;
    return da.localeCompare(db);
  });

  const mergedStats = {
    totalFiles: fileRecords.length,
    sheets: {},
    dateRange: {
      from: fileRecords[0]?.reportDate || '',
      to: fileRecords[fileRecords.length - 1]?.reportDate || '',
    },
    totalRows: 0,
  };

  const dateRangeStr = `${mergedStats.dateRange.from} to ${mergedStats.dateRange.to}`;

  // In-memory buckets for each selected sheet
  const recordsBySheet = {};
  const headersBySheet = {};
  const uniqueMasterMaps = {};

  selectedSheets.forEach(s => {
    recordsBySheet[s] = [];
    headersBySheet[s] = [];
    if (s === 'Sheet1' || s === 'MASTER DATA NEW') {
      uniqueMasterMaps[s] = new Map();
    }
  });

  // Open each workbook file EXACTLY ONCE to maximize speed and minimize disk I/O
  for (const file of fileRecords) {
    try {
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.readFile(file.filePath);

      for (const targetSheetName of selectedSheets) {
        const srcSheet = wb.getWorksheet(targetSheetName);
        if (!srcSheet) continue;
        const cat = getSheetCategory(targetSheetName, srcSheet);

        if (cat.startsWith('interruption')) {
          const parsed = parseInterruptionWorksheet(srcSheet, targetSheetName, file.reportDate);
          if (parsed.headers.length > 0 && (!headersBySheet[targetSheetName] || headersBySheet[targetSheetName].length === 0)) {
            headersBySheet[targetSheetName] = parsed.headers;
          }
          recordsBySheet[targetSheetName].push(...parsed.records);
        } else if (cat === 'load_sheet') {
          const parsed = parseLoadSheetWorksheet(srcSheet, file.reportDate);
          if (parsed.headers.length > 0 && (!headersBySheet[targetSheetName] || headersBySheet[targetSheetName].length === 0)) {
            headersBySheet[targetSheetName] = parsed.headers;
          }
          recordsBySheet[targetSheetName].push(...parsed.records);
        } else if (cat === 'feeder_master') {
          const parsed = parseFeederMasterWorksheet(srcSheet);
          parsed.records.forEach(rec => {
            const key = `${rec['Name of Feeder']}_${rec['Name of PSS/GSS']}`;
            if (!uniqueMasterMaps[targetSheetName].has(key)) {
              uniqueMasterMaps[targetSheetName].set(key, rec);
            }
          });
        } else if (cat === 'master_data') {
          const parsed = parseMasterDataNewWorksheet(srcSheet);
          parsed.records.forEach(rec => {
            const key = `${rec['Name of Feeder']}_${rec['Name of PSS/GSS']}`;
            if (!uniqueMasterMaps[targetSheetName].has(key)) {
              uniqueMasterMaps[targetSheetName].set(key, rec);
            }
          });
        } else {
          // Generic or non-standard worksheet consolidation
          const parsed = parseGenericWorksheet(srcSheet, targetSheetName, file.reportDate);
          if (parsed.headers.length > 0 && (!headersBySheet[targetSheetName] || headersBySheet[targetSheetName].length === 0)) {
            headersBySheet[targetSheetName] = parsed.headers;
          }
          recordsBySheet[targetSheetName].push(...parsed.records);
        }
      }
    } catch (err) {
      console.error(`Error reading ${file.filename}:`, err);
    }
  }

  // Now construct each consolidated worksheet cleanly
  for (const targetSheetName of selectedSheets) {
    const cat = getSheetCategory(targetSheetName);
    const ws = outWorkbook.addWorksheet(targetSheetName.substring(0, 31));

    // Organization Header Blocks
    const titleRow1 = ws.addRow(['SOUTH BIHAR POWER DISTRIBUTION CO. LTD.']);
    titleRow1.font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FF16191D' } };

    const titleRow2 = ws.addRow(['PESU AREA , PATNA']);
    titleRow2.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FF374151' } };

    const titleRow3 = ws.addRow([`CONSOLIDATED ${targetSheetName.toUpperCase()} | ${dateRangeStr}`]);
    titleRow3.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FF2E7D32' } };

    ws.addRow([]); // Blank spacer

    let headers = headersBySheet[targetSheetName] || [];
    let combinedRecords = recordsBySheet[targetSheetName] || [];

    if (cat.startsWith('interruption')) {
      // Re-number S.NO sequentially 1..N in consolidated output
      combinedRecords.forEach((rec, idx) => {
        rec['S.NO'] = idx + 1;
      });

      if (headers.length === 0) {
        headers = [
          'Report Date', 'S.NO', 'NAME OF FEEDER', 'NAME OF PSS/GSS', 'NAME OF DIVISION',
          'PSS AFFECTED', 'INTERRUPTION TYPE', 'INTERRUPTION DATE', 'INTERRUPTION TIME',
          'RESTORATION TIME', 'DURATION', 'RESTORATION DATE', 'REMARKS', 'LOCATION',
          'CIRCLE', 'SD TAKEN BY-JEE/AEE/EEE'
        ];
      }

      // Add Header Row with styling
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

    } else if (cat === 'feeder_master') {
      const uniqueList = Array.from(uniqueMasterMaps[targetSheetName].values());
      uniqueList.forEach((rec, idx) => { rec['S.NO'] = idx + 1; });
      headers = ['S.NO', 'Name of Feeder', 'Name of PSS/GSS', 'Name of Division'];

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

    } else if (cat === 'master_data') {
      const uniqueList = Array.from(uniqueMasterMaps[targetSheetName].values());
      uniqueList.forEach((rec, idx) => { rec['S.NO'] = idx + 1; });
      headers = ['S.NO', 'Name of Feeder', 'Name of PSS/GSS', 'Name of Division', 'CIRCLE'];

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
      // Generic or non-standard worksheet consolidation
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

    // Auto-adjust column widths based on actual data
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

  await outWorkbook.xlsx.writeFile(outputFilePath);
  return mergedStats;
}

/**
 * Export filtered records using ExcelJS
 */
async function exportFilteredWithExcelJS(worksheetName, headers, records, outputFilePath, filterSummary) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'SCADA Report Manager';
  const ws = wb.addWorksheet(worksheetName.substring(0, 31));

  const t1 = ws.addRow(['SOUTH BIHAR POWER DISTRIBUTION CO. LTD.']);
  t1.font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FF16191D' } };

  const t2 = ws.addRow(['PESU AREA , PATNA']);
  t2.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FF374151' } };

  const t3 = ws.addRow([`FILTERED EXPORT: ${worksheetName.toUpperCase()} | Generated: ${new Date().toLocaleString()}`]);
  t3.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FF2E7D32' } };

  if (filterSummary) {
    const t4 = ws.addRow([`Filter Criteria: ${filterSummary}`]);
    t4.font = { name: 'Arial', size: 8, italic: true, color: { argb: 'FF5C6475' } };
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

  records.forEach((rec, idx) => {
    const rowData = headers.map(h => {
      if (h === 'S.NO') return idx + 1;
      return rec[h] !== undefined ? rec[h] : '';
    });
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

  ws.columns.forEach((column, index) => {
    let maxLen = (headers[index] || '').length;
    column.eachCell({ includeEmpty: false }, (cell, rowNumber) => {
      if (rowNumber > 5) {
        const valLen = String(cell.value || '').length;
        if (valLen > maxLen) maxLen = valLen;
      }
    });
    column.width = Math.min(Math.max(maxLen + 3, 10), 45);
  });

  await wb.xlsx.writeFile(outputFilePath);
}

module.exports = {
  STANDARD_HOURS,
  extractDateFromFilename,
  getCellValue,
  getSheetCategory,
  parseInterruptionWorksheet,
  parseLoadSheetWorksheet,
  parseFeederMasterWorksheet,
  parseMasterDataNewWorksheet,
  parseGenericWorksheet,
  inspectWorkbookWithExcelJS,
  mergeWorkbooksWithExcelJS,
  exportFilteredWithExcelJS,
};
