import type { ProsConsOption } from '../types/decision';

interface ProsConsViewProps {
  options: ProsConsOption[];
}

export function ProsConsView({ options }: ProsConsViewProps) {
  return (
    <div className="space-y-8">
      {options.map((option, idx) => (
        <section key={`${option.optionName}-${idx}`} className="space-y-3">
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-slate-900 tracking-tight">
              <span className="font-mono text-sm font-medium text-slate-400 mr-2 tabular-nums">
                {String(idx + 1).padStart(2, '0')}.
              </span>
              {option.optionName}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              <span className="font-medium text-slate-800">Best fit: </span>
              {option.bestIf}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 border border-slate-200 rounded-lg overflow-hidden bg-white divide-y md:divide-y-0 md:divide-x divide-slate-200">
            {/* Pros column */}
            <div>
              <div className="px-4 py-2.5 bg-emerald-50/60 border-b border-slate-200 flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-900 tracking-wide">
                  Pros — Advantages
                </span>
                <span className="font-mono text-xs text-emerald-800 tabular-nums">
                  {option.pros.length}
                </span>
              </div>
              <ul className="divide-y divide-slate-100">
                {option.pros.map((item, pointIdx) => (
                  <li key={pointIdx} className="px-4 py-3.5 space-y-1">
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

            {/* Cons column */}
            <div>
              <div className="px-4 py-2.5 bg-rose-50/60 border-b border-slate-200 flex items-center justify-between">
                <span className="text-xs font-semibold text-rose-900 tracking-wide">
                  Cons — Disadvantages
                </span>
                <span className="font-mono text-xs text-rose-800 tabular-nums">
                  {option.cons.length}
                </span>
              </div>
              <ul className="divide-y divide-slate-100">
                {option.cons.map((item, pointIdx) => (
                  <li key={pointIdx} className="px-4 py-3.5 space-y-1">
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
          </div>
        </section>
      ))}
    </div>
  );
}
