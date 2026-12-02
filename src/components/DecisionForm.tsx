import type { FormEvent, RefObject } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { FORMAT_META } from '../data/examples';
import type { AnalysisFormat } from '../types/decision';

interface DecisionFormProps {
  decision: string;
  selectedFormat: AnalysisFormat;
  isLoading: boolean;
  validationError: string | null;
  decisionInputRef: RefObject<HTMLTextAreaElement | null>;
  onDecisionChange: (value: string) => void;
  onFormatChange: (format: AnalysisFormat) => void;
  onSubmit: (e: FormEvent) => void;
}

const FORMAT_ORDER: AnalysisFormat[] = ['pros_cons', 'comparison_table', 'swot'];

export function DecisionForm({
  decision,
  selectedFormat,
  isLoading,
  validationError,
  decisionInputRef,
  onDecisionChange,
  onFormatChange,
  onSubmit,
}: DecisionFormProps) {
  return (
    <form
      id="decision-form"
      onSubmit={onSubmit}
      noValidate
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6"
    >
      {/* Unified Conversational Decision Input */}
      <div className="space-y-2.5">
        <label
          htmlFor="decision-input"
          className="block font-display text-lg font-semibold text-slate-900 tracking-tight"
        >
          What decision are you facing?
        </label>
        <textarea
          ref={decisionInputRef}
          id="decision-input"
          aria-describedby="decision-helper-text"
          rows={7}
          value={decision}
          onChange={(e) => onDecisionChange(e.target.value)}
          disabled={isLoading}
          placeholder="Describe your decision, possible options, priorities, concerns, and constraints. Include as much context as you need..."
          className="w-full min-h-[180px] rounded-lg border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 leading-relaxed placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:bg-slate-50 disabled:text-slate-500 resize-y"
        />
        <p
          id="decision-helper-text"
          className="text-xs text-slate-500 leading-relaxed"
        >
          Just describe your situation naturally. The AI will identify your options, priorities, and constraints.
        </p>
      </div>

      {/* Format Selector */}
      <div id="format-selector" className="pt-5 border-t border-slate-100 space-y-3">
        <span className="block text-sm font-medium text-slate-800">
          Analysis format
        </span>
        <div className="grid grid-cols-1 gap-2" role="radiogroup" aria-label="Analysis format">
          {FORMAT_ORDER.map((formatKey) => {
            const meta = FORMAT_META[formatKey];
            const isSelected = selectedFormat === formatKey;
            return (
              <button
                key={formatKey}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={isLoading}
                onClick={() => onFormatChange(formatKey)}
                className={`text-left rounded-lg px-3.5 py-3 border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/70 text-slate-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {meta.label}
                  </span>
                  <span
                    className={`text-xs font-medium whitespace-nowrap ${
                      isSelected ? 'text-blue-700' : 'text-slate-400'
                    }`}
                  >
                    {isSelected ? 'Selected' : 'Select'}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                  {meta.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Validation Error */}
      {validationError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-700" aria-hidden="true" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Submit CTA */}
      <div className="pt-1">
        <button
          type="submit"
          disabled={isLoading}
          className="w-full h-11 px-5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 active:bg-blue-900 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:bg-blue-400 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              Analyzing your decision...
            </>
          ) : (
            'Get Analysis'
          )}
        </button>
      </div>
    </form>
  );
}
