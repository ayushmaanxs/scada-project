# SCADA Report Manager

### Daily Interruption Report Management System
**South Bihar Power Distribution Co. Ltd. (SBPDCL) — PESU Area, Patna**

A high-performance enterprise operations interface engineered with **React.js**, **Tailwind CSS**, and a **client-side ExcelJS processing engine** designed specifically for **zero-payload-limit deployment on Vercel**.

---

## ⚡ Architecture & Deployment Highlights

- **Vercel-Optimized (Zero 4.5 MB Payload Limitation)**: Merging, parsing, sorting, and filtering are executed directly in the user's browser using client-side **ExcelJS**. Multi-megabyte workbooks and 30-day consolidations are processed without hitting Vercel's 4.5 MB serverless request/response payload limits.
- **100% Zero-Database Architecture**: No PostgreSQL, Neon, Prisma, MongoDB, SQLite, or migrations required. Operates completely in-memory during active sessions.
- **Formula & Cached Result Preservation**: Accurately preserves formula calculations (`cell.value.result`), durations, times (`HH:mm:ss`), and dates without overwriting or inventing values.
- **7 Preserved Worksheets**:
  1. `DAILY REPORT`: Main daily interruption records for all 11KV & 33KV feeders across PESU.
  2. `BD`: Breakdown interruption records with fault descriptions and restoration details.
  3. `33KV SD,BD TRIP REPORT`: 33KV feeder interruption records (Shutdown, Breakdown, Tripping) and load shifts.
  4. `conductor snap`: Interruption incidents caused by conductor snapping.
  5. `LOAD SHEET`: Hourly Grid/GSS MW load profile (`00:00:00` to `23:00:00`) and PESU Totals.
  6. `Sheet1`: Feeder master reference (Feeder, PSS/GSS, Division).
  7. `MASTER DATA NEW`: Master reference database (Feeder, PSS/GSS, Division, Circle).
- **Flexible Merge Modes**: Daily, Weekly (7-day period), Monthly (calendar month), Custom Date Range, Individual Checked Files, and Full Repository.
- **Dynamic Schema-Aware Filtering**: Automatically adapts filter inputs to the columns that exist in the active worksheet.
- **Professional Industrial Typography**: Clean, high-legibility font hierarchy using Inter and JetBrains Mono, high-contrast dark charcoal navigation, and responsive operational data tables.

---

## 🚀 Deploying to Vercel (Step-by-Step)

The project includes a production-ready `vercel.json` and client-side processing engine. No backend services like Render or Railway are required.

### Method A: Deploy via Vercel Web Dashboard (Recommended)

1. **Push your code to GitHub, GitLab, or Bitbucket**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit of SCADA Report Manager"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/scada-report-manager.git
   git push -u origin main
   ```

2. **Import into Vercel**:
   - Go to [vercel.com](https://vercel.com) and log in.
   - Click **"Add New..."** → **"Project"**.
   - Select your Git repository from the list and click **"Import"**.

3. **Verify Build Settings**:
   Vercel will automatically detect `vercel.json` and set the following:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Environment Variables**: None needed! (Zero database credentials or API keys required).

4. **Click "Deploy"**:
   - Vercel builds the production bundle in ~30 seconds.
   - Your application will be live at `https://your-project.vercel.app`!

---

### Method B: Deploy via Vercel CLI

1. **Install Vercel CLI** (if not already installed):
   ```bash
   npm install -g vercel
   ```

2. **Deploy from project root**:
   ```bash
   vercel
   ```
   Follow the prompts to link your Vercel account.

3. **Deploy to Production**:
   ```bash
   vercel --prod
   ```

---

## 💻 Running Locally

### 1. Prerequisites
- **Node.js**: Version `18.x` or newer (`20.x` / `22.x` LTS recommended).
- **npm**: Version `9.x` or newer.

### 2. Install Dependencies
```bash
npm install
```

### 3. Start Development Server
```bash
npm run client
```
Navigate to:
👉 **`http://localhost:3000`**

### 4. Build and Test Production Output
```bash
npm run build
```
The compiled assets will be written to `dist/`, ready for immediate static serving or Vercel deployment.

---

## 🖥️ Operational Workflow & Features

### 1. Report Management
- **File & Folder Upload**: Drag and drop multiple `.xlsx` / `.xls` workbooks or click **"Select Entire Folder"** to import all daily files in one operation with automatic recursive directory traversal.
- **Automatic Date Detection**: Filenames like `DAILEY REPORT 01-09-2026.xlsx` are automatically parsed for calendar continuity.
- **Date Continuity Analysis**: Flags any missing dates in the sequence with amber chips.
- **Duplicate Warnings**: Highlights duplicate files with amber warning tags.

### 2. Worksheet Selection & Consolidation
- Select any combination of the 7 standard worksheets or dynamically detected custom sheets.
- Choose your merge scope:
  - **Daily**: Consolidate records for a single day.
  - **Weekly**: Select a start date; automatically consolidates the 7-day period.
  - **Monthly**: Consolidates an entire month (e.g. September 2026).
  - **Date Range**: Custom start and end dates.
  - **Individual**: Select specific checked workbooks.
  - **All Files**: Consolidate the entire loaded repository.
- Click **"Merge & Consolidate Workbooks"** to generate the consolidated Excel file directly in the browser and trigger instant download.

### 3. Sort & Filter / Data Preview
- Switch between worksheets using the top tab bar.
- Filters dynamically adjust per worksheet:
  - **Interruption Sheets**: Filter by Feeder, PSS/GSS, Division, Interruption Type (`BD`, `TRIP`, `SD`, `MO`), Date, Remarks, Location, and Circle.
  - **LOAD SHEET**: Search by Grid/GSS Station; inspect all 24 hours (`00:00:00` to `23:00:00`) and peak MW demand.
  - **Master Sheets**: Filter by Feeder reference and PSS mapping.
- Instant search box with 250ms debouncing.
- Sort ascending or descending by Date, Time, Duration, Feeder, or Location.
- Export your filtered results to a clean Excel file using **"Export Filtered Excel"**.

### 4. Resilient Handling of Non-Standard / Renamed Worksheets
- **Smart Content Inspection**: If standard sheets have been renamed (e.g. `FEEDER OUTAGES` or `Daily_Interruption`), the parser inspects rows 1–6. Finding feeder and interruption markers auto-classifies the sheet as an interruption report.
- **Dynamic Generic Parsing**: If the sheet is completely arbitrary (e.g. `Transformer Inventory`, `Asset List`), the engine safely locates the first non-empty header row, dynamically maps the columns, and displays records in the preview table.
- **Safe Multi-File Consolidation**: If an uploaded file lacks one of the selected sheets, the engine skips the missing sheet for that file without throwing an error or aborting the consolidation of other files.
- **Visual Status Badges**: Workbooks with non-standard sheets are tagged with an amber `NON-STANDARD` badge, and custom sheets appear in the Worksheet Selection grid with a `CUSTOM SHEET` indicator.

---

## 📁 Project Directory Structure

```text
sacda/
├── api/
│   └── health.js              # Lightweight Vercel serverless health endpoint
├── dist/                      # Compiled production frontend bundle
├── public/
│   └── sample_reports/        # Static PESU daily interruption reports & manifest
├── src/
│   ├── components/
│   │   ├── Header.jsx         # Industrial state utility branding & status beacon
│   │   ├── Navigation.jsx     # Enterprise command tab bar with counters
│   │   ├── ReportManagement/
│   │   │   ├── FileUploadArea.jsx
│   │   │   ├── DateAnalysisBanner.jsx
│   │   │   ├── UploadedFilesTable.jsx
│   │   │   ├── WorksheetSelector.jsx
│   │   │   └── MergeSection.jsx
│   │   ├── MergedReports/
│   │   │   └── MergedReportsList.jsx
│   │   └── SortAndFilter/
│   │       ├── WorksheetTabs.jsx
│   │       ├── FilterToolbar.jsx
│   │       └── DataPreviewTable.jsx
│   ├── services/
│   │   └── clientExcelEngine.js # High-performance browser-side ExcelJS engine
│   ├── App.jsx                # Main coordinator application
│   ├── index.css              # Industrial typography and scrollbars
│   └── main.jsx
├── vercel.json                # Vercel deployment configuration
├── vite.config.js             # Vite bundler configuration
└── package.json
```
