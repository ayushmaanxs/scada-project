import React from 'react';
import { Zap, FileSpreadsheet, Layers, ShieldCheck } from 'lucide-react';

export default function Header({
  filesCount = 0,
  mergedCount = 0,
}) {
  return (
    <header className="bg-charcoal-950 border-b border-charcoal-800 text-white select-none">
      {/* Top Organization & Brand Authority Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between py-3.5 border-b border-charcoal-850 gap-3">
          {/* Identity & Substation Grid Authority */}
          <div className="flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded bg-charcoal-850 border border-charcoal-700 flex items-center justify-center text-mutedgreen-400 flex-shrink-0 shadow-inner">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2.5 flex-wrap">
                <span className="font-bold text-base tracking-wider text-white uppercase font-sans">
                  SOUTH BIHAR POWER DISTRIBUTION CO. LTD.
                </span>
                <span className="px-2 py-0.5 text-xs font-mono font-semibold uppercase tracking-wider bg-charcoal-800 text-mutedgreen-300 border border-charcoal-700 rounded">
                  PESU AREA , PATNA
                </span>
              </div>
              <p className="text-xs text-graphite-300 mt-0.5 tracking-wide">
                SCADA Operations & Daily Interruption Report Management System
              </p>
            </div>
          </div>

          {/* Operational Engine & Status Telemetry */}
          <div className="flex items-center flex-wrap gap-2.5 text-xs font-mono">
            {/* Vercel Browser-Side Processing Indicator */}
            <div
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-charcoal-900 rounded border border-charcoal-750 text-graphite-300"
              title="Processes workbooks client-side using ExcelJS with zero 4.5 MB Vercel payload limit"
            >
              <ShieldCheck className="w-4 h-4 text-mutedgreen-400" />
              <span className="text-mutedgreen-300 font-medium">BROWSER-OPTIMIZED</span>
              <span className="text-graphite-500">•</span>
              <span className="text-graphite-400">ZERO PAYLOAD LIMIT</span>
            </div>

            {/* In-Memory Active Files Counter */}
            <div className="flex items-center space-x-1.5 px-3 py-1.5 bg-charcoal-900 rounded border border-charcoal-750 text-graphite-300">
              <FileSpreadsheet className="w-4 h-4 text-graphite-400" />
              <span className="text-white font-semibold">{filesCount}</span>
              <span className="text-graphite-400">Reports Loaded</span>
            </div>

            {/* Merged Reports Counter */}
            <div className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 bg-charcoal-900 rounded border border-charcoal-750 text-graphite-300">
              <Layers className="w-4 h-4 text-graphite-400" />
              <span className="text-white font-semibold">{mergedCount}</span>
              <span className="text-graphite-400">Consolidated</span>
            </div>

            {/* Operational Beacon */}
            <div className="flex items-center space-x-2 px-3 py-1.5 bg-charcoal-900 rounded border border-charcoal-750 text-mutedgreen-400">
              <span className="w-2 h-2 rounded-full bg-mutedgreen-400 animate-pulse"></span>
              <span className="font-semibold text-xs tracking-wider">ONLINE</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
