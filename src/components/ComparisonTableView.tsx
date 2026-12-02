import { useState } from 'react';
import type { ComparisonTableData } from '../types/decision';

interface ComparisonTableViewProps {
  table: ComparisonTableData;
}

const STANDING_STYLES: Record<'Strong' | 'Moderate' | 'Limited', string> = {
  Strong: 'text-emerald-800',
  Moderate: 'text-amber-800',
  Limited: 'text-rose-800',
};

export function ComparisonTableView({ table }: ComparisonTableViewProps) {
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'high'>('all');

  const highCount = table.rows.filter((r) => r.importance === 'High').length;
  const visibleRows =
    priorityFilter === 'high'
      ? table.rows.filter((r) => r.importance === 'High')
      : table.rows;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600 tabular-nums">
          Comparing {table.optionNames.length} options across {visibleRows.length}{' '}
          {visibleRows.length === 1 ? 'criterion' : 'criteria'}
        </p>

        {highCount > 0 && highCount < table.rows.length && (
          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="group"
            aria-label="Filter criteria by priority"
          >
            <button
              type="button"
              onClick={() => setPriorityFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                priorityFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All criteria ({table.rows.length})
            </button>
            <button
              type="button"
              onClick={() => setPriorityFilter('high')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                priorityFilter === 'high'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              High priority ({highCount})
            </button>
          </div>
        )}
      </div>

      <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th
                  scope="col"
                  className="py-3.5 px-4 text-xs font-semibold text-slate-700 w-[22%] min-w-[160px]"
                >
                  Criterion
                </th>
                {table.optionNames.map((name, idx) => (
                  <th
                    key={`${name}-${idx}`}
                    scope="col"
                    className="py-3.5 px-4 text-xs font-semibold text-slate-900 border-l border-slate-200"
                  >
                    <span className="font-mono text-slate-400 mr-1.5 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {visibleRows.map((row, rowIdx) => (
                <tr
                  key={`${row.criterion}-${rowIdx}`}
                  className="hover:bg-slate-50/60 transition-colors align-top"
                >
                  <th
                    scope="row"
                    className="py-4 px-4 font-normal text-left"
                  >
                    <div className="text-sm font-semibold text-slate-900">
                      {row.criterion}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {row.importance} priority
                    </div>
                  </th>
                  {table.optionNames.map((optionName, colIdx) => {
                    const cell =
                      row.cells[colIdx] ??
                      row.cells.find(
                        (c) =>
                          c.optionName.toLowerCase() === optionName.toLowerCase()
                      );
                    if (!cell) {
                      return (
                        <td
                          key={`${optionName}-${colIdx}`}
                          className="py-4 px-4 text-sm text-slate-400 border-l border-slate-200"
                        >
                          —
                        </td>
                      );
                    }
                    return (
                      <td
                        key={`${optionName}-${colIdx}`}
                        className="py-4 px-4 border-l border-slate-200"
                      >
                        <div
                          className={`text-xs font-semibold mb-1 ${
                            STANDING_STYLES[cell.standing] ?? 'text-slate-700'
                          }`}
                        >
                          {cell.standing}
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed">
                          {cell.assessment}
                        </p>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
