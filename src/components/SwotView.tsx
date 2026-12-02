import { useState } from 'react';
import type { PointItem, SwotOption } from '../types/decision';

interface SwotViewProps {
  options: SwotOption[];
}

interface QuadrantConfig {
  key: 'strengths' | 'weaknesses' | 'opportunities' | 'threats';
  label: string;
  subtitle: string;
  headerBg: string;
  headerText: string;
}

const QUADRANTS: QuadrantConfig[] = [
  {
    key: 'strengths',
    label: 'Strengths',
    subtitle: 'Internal advantages',
    headerBg: 'bg-emerald-50/60',
    headerText: 'text-emerald-900',
  },
  {
    key: 'weaknesses',
    label: 'Weaknesses',
    subtitle: 'Internal limitations',
    headerBg: 'bg-rose-50/60',
    headerText: 'text-rose-900',
  },
  {
    key: 'opportunities',
    label: 'Opportunities',
    subtitle: 'External upsides',
    headerBg: 'bg-blue-50/60',
    headerText: 'text-blue-900',
  },
  {
    key: 'threats',
    label: 'Threats',
    subtitle: 'External risks',
    headerBg: 'bg-amber-50/60',
    headerText: 'text-amber-900',
  },
];

function SwotMatrix({ option, index }: { option: SwotOption; index: number }) {
  return (
    <section className="space-y-3">
      <div className="space-y-1">
        <h3 className="text-lg font-semibold text-slate-900 tracking-tight">
          <span className="font-mono text-sm font-medium text-slate-400 mr-2 tabular-nums">
            {String(index + 1).padStart(2, '0')}.
          </span>
          {option.optionName}
        </h3>
        <p className="text-sm text-slate-600 leading-relaxed">
          {option.overview}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 border border-slate-200 rounded-lg overflow-hidden bg-white">
        {QUADRANTS.map((q, qIdx) => {
          const items: PointItem[] = option[q.key] ?? [];
          const borderClasses = [
            qIdx >= 2 ? 'md:border-t md:border-slate-200' : '',
            qIdx % 2 === 1 ? 'md:border-l md:border-slate-200' : '',
            qIdx > 0 ? 'border-t border-slate-200 md:border-t-0' : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <div key={q.key} className={borderClasses}>
              <div
                className={`px-4 py-2.5 border-b border-slate-200 flex items-baseline justify-between gap-2 ${q.headerBg}`}
              >
                <span className={`text-xs font-semibold ${q.headerText}`}>
                  {q.label}
                </span>
                <span className="text-xs text-slate-500">
                  {q.subtitle}
                </span>
              </div>
              <ul className="divide-y divide-slate-100">
                {items.map((item, itemIdx) => (
                  <li key={itemIdx} className="px-4 py-3.5 space-y-1">
                    <p className="text-sm font-semibold text-slate-900">
                      {item.title}
                    </p>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {item.detail}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function SwotView({ options }: SwotViewProps) {
  const [selectedIndex, setSelectedIndex] = useState<'all' | number>('all');

  const safeSelectedIndex =
    selectedIndex !== 'all' && selectedIndex >= options.length
      ? 'all'
      : selectedIndex;

  return (
    <div className="space-y-6">
      {options.length > 1 && (
        <div
          className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit"
          role="tablist"
          aria-label="Filter SWOT by option"
        >
          <button
            type="button"
            role="tab"
            aria-selected={safeSelectedIndex === 'all'}
            onClick={() => setSelectedIndex('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              safeSelectedIndex === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All options ({options.length})
          </button>
          {options.map((opt, idx) => (
            <button
              key={`${opt.optionName}-${idx}`}
              type="button"
              role="tab"
              aria-selected={safeSelectedIndex === idx}
              onClick={() => setSelectedIndex(idx)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 max-w-[180px] truncate ${
                safeSelectedIndex === idx
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.optionName}
            </button>
          ))}
        </div>
      )}

      <div className="space-y-8">
        {safeSelectedIndex === 'all' ? (
          options.map((option, idx) => (
            <SwotMatrix
              key={`${option.optionName}-${idx}`}
              option={option}
              index={idx}
            />
          ))
        ) : (
          <SwotMatrix
            option={options[safeSelectedIndex]}
            index={safeSelectedIndex}
          />
        )}
      </div>
    </div>
  );
}
