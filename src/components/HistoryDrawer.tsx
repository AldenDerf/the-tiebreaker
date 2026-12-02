import { Trash2, X } from 'lucide-react';
import { FORMAT_META } from '../data/examples';
import type { AnalysisFormat, SavedDecision } from '../types/decision';

interface HistoryDrawerProps {
  isOpen: boolean;
  savedDecisions: SavedDecision[];
  activeDecisionId: string | null;
  onClose: () => void;
  onSelect: (saved: SavedDecision) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function HistoryDrawer({
  isOpen,
  savedDecisions,
  activeDecisionId,
  onClose,
  onSelect,
  onDelete,
  onClearAll,
}: HistoryDrawerProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Saved decisions"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white h-full border-l border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Saved Decisions</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Stored locally in this browser for quick reference.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close saved decisions"
            className="h-10 w-10 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {savedDecisions.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="text-sm font-medium text-slate-800">No saved decisions yet</p>
              <p className="mt-1.5 text-sm text-slate-500">
                Run an analysis and your decision will automatically appear here so you can revisit it anytime.
              </p>
            </div>
          ) : (
            savedDecisions.map((item) => {
              const formats = Object.keys(item.results) as AnalysisFormat[];
              const firstResult = formats.length > 0 ? item.results[formats[0]] : undefined;
              const displayTitle = firstResult?.decisionTitle || item.decision;
              const isActive = item.id === activeDecisionId;
              return (
                <div
                  key={item.id}
                  className={`px-6 py-4 flex items-start justify-between gap-3 transition-colors ${
                    isActive ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(item);
                      onClose();
                    }}
                    className="flex-1 min-w-0 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
                  >
                    <p className="text-sm font-semibold text-slate-900 line-clamp-2">
                      {displayTitle}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 tabular-nums">
                      {formats.length > 0 && (
                        <>
                          <span>
                            {formats.map((f) => FORMAT_META[f].shortLabel).join(', ')}
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span>{formatDate(item.updatedAt)}</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    aria-label={`Delete saved decision: ${displayTitle}`}
                    className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {savedDecisions.length > 0 && (
          <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between">
            <span className="text-xs text-slate-500 tabular-nums">
              {savedDecisions.length} saved {savedDecisions.length === 1 ? 'decision' : 'decisions'}
            </span>
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs font-medium text-rose-700 hover:text-rose-800 hover:underline underline-offset-4 py-1 px-2"
            >
              Clear history
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
