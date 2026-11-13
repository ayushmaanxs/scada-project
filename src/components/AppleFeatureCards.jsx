import React from 'react';
import { Layers, ShieldCheck, Filter, ArrowUpRight } from 'lucide-react';

export default function AppleFeatureCards() {
  const cards = [
    {
      id: 'consolidation',
      isDark: false,
      tag: 'Performance',
      title: 'Multi-Workbook Union',
      description:
        'Merge weeks or months of daily interruption logs in seconds. Retain cell formulas, timestamps, and formatting across all 7 operational sheets.',
      icon: Layers,
    },
    {
      id: 'privacy',
      isDark: true, // Iconic Apple dark card variant
      tag: 'Zero Storage',
      title: '100% In-Browser Engine',
      description:
        'Zero database overhead. No PostgreSQL, Prisma, or remote file retention. Excel files are processed in-memory directly within your client browser.',
      icon: ShieldCheck,
    },
    {
      id: 'filtering',
      isDark: false,
      tag: 'Operations',
      title: 'Granular Feeder Slicing',
      description:
        'Filter electrical interruptions by feeder name, PSS substation, division, or duration thresholds. Export curated Excel workbooks instantly.',
      icon: Filter,
    },
  ];

  return (
    <section id="features" className="w-full max-w-[1100px] mx-auto py-16 px-4">
      <div className="text-center max-w-[620px] mx-auto mb-12">
        <h2 className="text-[32px] sm:text-[40px] font-semibold text-[#1d1d1f] tracking-tight leading-[1.1] mb-3">
          Built for SCADA Operations.
        </h2>
        <p className="text-[17px] text-[#6e6e73] leading-relaxed">
          Engineered to manage daily interruption logs from South Bihar Power Distribution Co. Ltd., PESU Area, Patna.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              className={`rounded-apple-lg p-8 sm:p-9 flex flex-col justify-between transition-all duration-300 hover:scale-[1.01] ${
                card.isDark
                  ? 'bg-[#1d1d1f] text-white border border-[#2d2d2f] shadow-sm'
                  : 'bg-white text-[#1d1d1f] border border-[#d2d2d7] shadow-xs'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-8">
                  <div
                    className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      card.isDark
                        ? 'bg-white/10 text-white'
                        : 'bg-[#f5f5f7] text-[#0071e3]'
                    }`}
                  >
                    <Icon className="w-6 h-6 stroke-[1.5]" />
                  </div>
                  <span
                    className={`text-[12px] font-semibold tracking-wider uppercase px-2.5 py-1 rounded-full ${
                      card.isDark
                        ? 'bg-white/10 text-[#f5f5f7]'
                        : 'bg-[#f5f5f7] text-[#6e6e73]'
                    }`}
                  >
                    {card.tag}
                  </span>
                </div>

                <h3 className="text-[24px] font-semibold tracking-tight mb-3">
                  {card.title}
                </h3>

                <p
                  className={`text-[16px] sm:text-[17px] leading-[1.45] font-normal ${
                    card.isDark ? 'text-[#a1a1a6]' : 'text-[#6e6e73]'
                  }`}
                >
                  {card.description}
                </p>
              </div>

              <div className="pt-8">
                <span
                  className={`inline-flex items-center space-x-1 text-[13px] font-medium ${
                    card.isDark ? 'text-white' : 'text-[#0071e3]'
                  }`}
                >
                  <span>Learn more</span>
                  <span className="text-[14px]">›</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

