import React, { useState, useRef } from 'react';
import { UploadCloud, GitMerge, Download, FileSpreadsheet, Check, ArrowRight } from 'lucide-react';

export default function AppleHowItWorks() {
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const scrollRef = useRef(null);

  const steps = [
    {
      step: '01',
      title: 'Upload Workbooks',
      description:
        'Drop daily Excel interruption logs or entire directory folders. The engine reads each sheet in-memory without uploading to any remote server.',
      badge: 'Step 1',
      preview: (
        <div className="bg-[#f5f5f7] rounded-apple-sm p-4 space-y-2 border border-[#e5e5ea]">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 rounded-full bg-white border border-[#d2d2d7] flex items-center justify-center text-[#0071e3]">
              <UploadCloud className="w-3.5 h-3.5" />
            </div>
            <span className="text-[12px] font-medium text-[#1d1d1f]">
              DAILEY_REPORT_01-09-2026.xlsx
            </span>
          </div>
          <div className="flex items-center space-x-2 text-[11px] text-[#86868b] pl-8">
            <span>7 sheets</span>
            <span>•</span>
            <span className="text-[#34c759] font-medium">Verified continuous</span>
          </div>
        </div>
      ),
    },
    {
      step: '02',
      title: 'Join & Filter Records',
      description:
        'Align feeder logs across multiple daily sheets. Filter by substation, feeder code, or outage category with live 44px tabular feedback.',
      badge: 'Step 2',
      preview: (
        <div className="bg-[#f5f5f7] rounded-apple-sm p-4 space-y-2 border border-[#e5e5ea]">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#1d1d1f]">FEEDER: ANISABAD</span>
            <span className="px-2 py-0.5 rounded-full bg-[#0071e3]/10 text-[#0071e3] font-medium">
              BD Sheet
            </span>
          </div>
          <div className="h-1.5 w-full bg-[#e5e5ea] rounded-full overflow-hidden">
            <div className="h-full bg-[#0071e3] w-2/3" />
          </div>
          <div className="flex justify-between text-[10px] text-[#86868b]">
            <span>Interruption: 11:20 AM</span>
            <span>Restoration: 12:45 PM</span>
          </div>
        </div>
      ),
    },
    {
      step: '03',
      title: 'Consolidated Download',
      description:
        'Export unified Excel workbooks formatted to SBPDCL PESU standards, or download specific filtered subsets directly to your device.',
      badge: 'Step 3',
      preview: (
        <div className="bg-[#f5f5f7] rounded-apple-sm p-4 flex items-center justify-between border border-[#e5e5ea]">
          <div className="flex items-center space-x-2.5">
            <div className="w-7 h-7 rounded-full bg-[#34c759]/10 text-[#34c759] flex items-center justify-center">
              <Check className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <p className="text-[12px] font-semibold text-[#1d1d1f]">PESU_Consolidated.xlsx</p>
              <p className="text-[10px] text-[#86868b]">Ready for operations review</p>
            </div>
          </div>
          <span className="text-[11px] font-medium text-[#0071e3]">Download</span>
        </div>
      ),
    },
  ];

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, clientWidth } = scrollRef.current;
    const index = Math.round(scrollLeft / 360);
    setActiveCardIndex(Math.min(steps.length - 1, Math.max(0, index)));
  };

  const scrollToCard = (index) => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTo({
      left: index * 360,
      behavior: 'smooth',
    });
    setActiveCardIndex(index);
  };

  return (
    <section id="how-it-works" className="w-full max-w-[1100px] mx-auto py-16 px-4">
      <div className="text-center max-w-[620px] mx-auto mb-10">
        <h2 className="text-[32px] sm:text-[40px] font-semibold text-[#1d1d1f] tracking-tight leading-[1.1] mb-3">
          How It Works.
        </h2>
        <p className="text-[17px] text-[#6e6e73]">
          Three straightforward steps from raw daily spreadsheets to clean consolidated telemetry.
        </p>
      </div>

      {/* Horizontal Scroll-Snap Container */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex overflow-x-auto snap-x snap-mandatory gap-5 pb-6 px-1 scrollbar-none"
      >
        {steps.map((item, idx) => (
          <div
            key={item.step}
            className="w-[360px] min-w-[320px] sm:min-w-[360px] flex-shrink-0 snap-center rounded-apple-lg border border-[#d2d2d7] bg-white p-7 sm:p-8 flex flex-col justify-between shadow-xs transition-all"
          >
            <div>
              <div className="flex items-center justify-between mb-6">
                <span className="text-[13px] font-mono font-semibold text-[#86868b]">
                  {item.step}
                </span>
                <span className="text-[11px] font-semibold tracking-wider text-[#0071e3] uppercase bg-[#0071e3]/10 px-2.5 py-0.5 rounded-full">
                  {item.badge}
                </span>
              </div>

              <h3 className="text-[22px] font-semibold text-[#1d1d1f] tracking-tight mb-2.5">
                {item.title}
              </h3>

              <p className="text-[15px] text-[#6e6e73] leading-relaxed mb-6 font-normal">
                {item.description}
              </p>
            </div>

            {/* UI Preview Area */}
            <div className="pt-2">{item.preview}</div>
          </div>
        ))}
      </div>

      {/* Elongated Dot Indicators */}
      <div className="flex items-center justify-center space-x-2 pt-4">
        {steps.map((_, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => scrollToCard(idx)}
            className={`transition-all duration-300 focus:outline-none ${
              activeCardIndex === idx
                ? 'w-6 h-2 bg-[#1d1d1f] rounded-apple-pill'
                : 'w-2 h-2 bg-[#d2d2d7] hover:bg-[#86868b] rounded-full'
            }`}
            aria-label={`Go to slide ${idx + 1}`}
          />
        ))}
      </div>
    </section>
  );
}

