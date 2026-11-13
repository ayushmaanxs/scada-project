import React from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export default function AppleToast({ message, type = 'success', onClose }) {
  if (!message) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 animate-slideUp">
      <div className="flex items-center space-x-2.5 px-4 py-2.5 rounded-apple-pill bg-[#1d1d1f]/90 text-white text-[13px] font-medium backdrop-blur-xl shadow-lg border border-white/10 select-none">
        {type === 'error' ? (
          <AlertCircle className="w-4 h-4 text-[#ff3b30] flex-shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-[#34c759] flex-shrink-0" />
        )}
        <span className="tracking-tight max-w-[420px] truncate">{message}</span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-white/60 hover:text-white ml-2 p-0.5"
            aria-label="Close notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

