import React from 'react';
import { Calendar, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function DateAnalysisBanner({ dateAnalysis }) {
  if (!dateAnalysis || dateAnalysis.totalDates === 0) return null;

  const { minDate, maxDate, totalDates, missingDates, existingDates } = dateAnalysis;

  const formatDate = (iso) => {
    if (!iso) return '';
    const parts = iso.split('-');
    if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
    return iso;
  };

  const hasMissing = missingDates && missingDates.length > 0;

  return (
    <div
      className={`rounded border p-4 text-sm select-none transition-colors ${
        hasMissing
          ? 'bg-amber-50/80 border-amber-300 text-amber-950 shadow-subtle'
          : 'bg-mutedgreen-50/80 border-mutedgreen-300 text-mutedgreen-950 shadow-subtle'
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Date Span Summary */}
        <div className="flex items-start md:items-center space-x-3">
          {hasMissing ? (
            <AlertTriangle className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5 md:mt-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-mutedgreen-700 flex-shrink-0 mt-0.5 md:mt-0" />
          )}

          <div>
            <div className="flex items-center space-x-2.5 flex-wrap">
              <span className="font-bold text-sm tracking-wide uppercase">
                Loaded Range: {formatDate(minDate)} to {formatDate(maxDate)}
              </span>
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-white border border-current font-semibold">
                {totalDates} Available Days
              </span>
            </div>
            <p className="text-xs text-graphite-600 mt-0.5 font-normal">
              {hasMissing
                ? `Sequential continuity alert: ${missingDates.length} daily report date(s) missing between ${formatDate(minDate)} and ${formatDate(maxDate)}.`
                : 'Continuous calendar sequence: All daily reports in this period are accounted for without gaps.'}
            </p>
          </div>
        </div>

        {/* Missing Dates Chips */}
        {hasMissing && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 self-start md:self-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-900 font-mono">
              Missing Dates:
            </span>
            <div className="flex flex-wrap gap-1.5 max-w-sm sm:max-w-md">
              {missingDates.slice(0, 6).map((d) => (
                <span
                  key={d.iso || d.formatted}
                  className="px-2 py-0.5 rounded text-xs bg-white border border-amber-400 font-mono text-amber-900 font-medium"
                >
                  {d.formatted || formatDate(d.iso)}
                </span>
              ))}
              {missingDates.length > 6 && (
                <span className="px-1.5 py-0.5 text-xs text-amber-800 font-mono font-medium">
                  +{missingDates.length - 6} more
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
