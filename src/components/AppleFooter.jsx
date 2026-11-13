import React from 'react';

export default function AppleFooter() {
  return (
    <footer className="w-full bg-[#f5f5f7] border-t border-[#d2d2d7] py-5 sm:py-6 text-[11px] sm:text-[12px] text-[#86868b] select-none mt-8 sm:mt-12">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
        <div>
          <span className="font-semibold text-[#1d1d1f]">SCADA Report Manager</span>
          <span className="mx-1.5 sm:mx-2">•</span>
          <span>SBPDCL PESU Area, Patna</span>
        </div>

        <div className="text-[10px] sm:text-[11px] text-[#86868b]">
          <span>Client-Side ExcelJS Engine</span>
          <span className="mx-1.5 sm:mx-2">•</span>
          <span>Zero Database Overhead</span>
        </div>
      </div>
    </footer>
  );
}
