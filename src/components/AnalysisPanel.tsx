import { useState } from 'react';
import { AlertCircle, ArrowRight, Check, Copy, Loader2, RefreshCw } from 'lucide-react';
import { EXAMPLE_SCENARIOS, FORMAT_META, type ExampleScenario } from '../data/examples';
import type { AnalysisFormat, AnalysisResult } from '../types/decision';
import { ComparisonTableView } from './ComparisonTableView';
import { ProsConsView } from './ProsConsView';
import { SwotView } from './SwotView';

interface AnalysisPanelProps {
  result: AnalysisResult | null;
  activeFormat: AnalysisFormat;
  cachedFormats: AnalysisFormat[];
  isLoading: boolean;
  apiError: string | null;
  onSwitchResultFormat: (format: AnalysisFormat) => void;
  onRetry: () => void;
  onSelectExample: (example: ExampleScenario) => void;
  onSelectFormatFromEmpty: (format: AnalysisFormat) => void;
}

const FORMAT_ORDER: AnalysisFormat[] = ['pros_cons', 'comparison_table', 'swot'];

function formatTimestamp(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return 'just now';
  }
}

export function buildPlainTextSummary(result: AnalysisResult): string {
  const lines: string[] = [
    `THE TIEBREAKER — ${result.decisionTitle}`,
    `Format: ${FORMAT_META[result.format].label}`,
    '',
    'OVERVIEW',
    result.summary,
    '',
    'TIEBREAKER TAKE',
    `Leading option: ${result.tiebreakerTake.recommendedOption}`,
    result.tiebreakerTake.reasoning,
    `When to choose differently: ${result.tiebreakerTake.caveat}`,
    '',
  ];

  if (result.format === 'pros_cons') {
    result.prosConsOptions.forEach((opt, i) => {
      lines.push(`${i + 1}. ${opt.optionName}`);
      lines.push(`Best fit: ${opt.bestIf}`);
      lines.push('Pros:');
      opt.pros.forEach((p) => lines.push(`  + ${p.title}: ${p.detail}`));
      lines.push('Cons:');
      opt.cons.forEach((c) => lines.push(`  - ${c.title}: ${c.detail}`));
      lines.push('');
    });
  } else if (result.format === 'comparison_table') {
    result.comparisonTable.rows.forEach((row) => {
      lines.push(`Criterion: ${row.criterion} (${row.importance} priority)`);
      row.cells.forEach((cell) => {
        lines.push(`  • ${cell.optionName} [${cell.standing}]: ${cell.assessment}`);
      });
      lines.push('');
    });
  } else if (result.format === 'swot') {
    result.swotOptions.forEach((opt, i) => {
      lines.push(`${i + 1}. ${opt.optionName} — ${opt.overview}`);
      lines.push('Strengths:');
      opt.strengths.forEach((s) => lines.push(`  • ${s.title}: ${s.detail}`));
      lines.push('Weaknesses:');
      opt.weaknesses.forEach((w) => lines.push(`  • ${w.title}: ${w.detail}`));
      lines.push('Opportunities:');
      opt.opportunities.forEach((o) => lines.push(`  • ${o.title}: ${o.detail}`));
      lines.push('Threats:');
      opt.threats.forEach((t) => lines.push(`  • ${t.title}: ${t.detail}`));
      lines.push('');
    });
  }

  if (result.assumptions && result.assumptions.length > 0) {
    lines.push('ASSUMPTIONS & CLARIFICATIONS');
    result.assumptions.forEach((note) => lines.push(`  • ${note}`));
    lines.push('');
  }

  if (result.keyQuestions.length > 0) {
    lines.push('QUESTIONS TO CONSIDER');
    result.keyQuestions.forEach((q, idx) => lines.push(`${idx + 1}. ${q}`));
  }

  return lines.join('\n');
}

function getResultOptionCount(result: AnalysisResult): number {
  if (result.format === 'pros_cons') return result.prosConsOptions.length;
  if (result.format === 'comparison_table') return result.comparisonTable.optionNames.length;
  return result.swotOptions.length;
}

function LoadingSkeleton({ format }: { format: AnalysisFormat }) {
  return (
    <div
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-8"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="flex items-center gap-3 pb-6 border-b border-slate-100">
        <Loader2 className="w-5 h-5 text-blue-700 animate-spin shrink-0" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-slate-900">
            Building your {FORMAT_META[format].label}...
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Evaluating trade-offs and organizing clear takeaways for each option.
          </p>
        </div>
      </div>

      {/* Summary skeleton */}
      <div className="space-y-2.5 animate-pulse">
        <div className="h-6 bg-slate-200/80 rounded w-2/3" />
        <div className="h-4 bg-slate-100 rounded w-full" />
        <div className="h-4 bg-slate-100 rounded w-5/6" />
      </div>

      {/* Format-matched skeleton */}
      {format === 'comparison_table' ? (
        <div className="border border-slate-200 rounded-lg overflow-hidden animate-pulse">
          <div className="h-11 bg-slate-50 border-b border-slate-200" />
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className="grid grid-cols-3 gap-4 p-4 border-b border-slate-100 last:border-b-0"
            >
              <div className="h-4 bg-slate-200/70 rounded w-3/4" />
              <div className="h-4 bg-slate-100 rounded w-full" />
              <div className="h-4 bg-slate-100 rounded w-11/12" />
            </div>
          ))}
        </div>
      ) : format === 'swot' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 border border-slate-200 rounded-lg overflow-hidden animate-pulse">
          {[0, 1, 2, 3].map((quad) => (
            <div
              key={quad}
              className={`p-5 space-y-3 ${
                quad >= 2 ? 'border-t border-slate-200' : ''
              } ${quad % 2 === 1 ? 'md:border-l md:border-slate-200' : ''}`}
            >
              <div className="h-4 bg-slate-200/80 rounded w-24" />
              <div className="h-3.5 bg-slate-100 rounded w-full" />
              <div className="h-3.5 bg-slate-100 rounded w-4/5" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 border border-slate-200 rounded-lg overflow-hidden divide-y md:divide-y-0 md:divide-x divide-slate-200 animate-pulse">
          {[0, 1].map((col) => (
            <div key={col} className="p-5 space-y-4">
              <div className="h-4 bg-slate-200/80 rounded w-28" />
              {[0, 1, 2].map((item) => (
                <div key={item} className="space-y-1.5">
                  <div className="h-4 bg-slate-200/60 rounded w-3/5" />
                  <div className="h-3.5 bg-slate-100 rounded w-full" />
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AnalysisPanel({
  result,
  activeFormat,
  cachedFormats,
  isLoading,
  apiError,
  onSwitchResultFormat,
  onRetry,
  onSelectExample,
  onSelectFormatFromEmpty,
}: AnalysisPanelProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(buildPlainTextSummary(result));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted context
    }
  }

  if (isLoading) {
    return <LoadingSkeleton format={activeFormat} />;
  }

  if (apiError) {
    return (
      <div
        role="alert"
        className="bg-white border border-rose-200 rounded-xl p-6 sm:p-8 space-y-4"
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-700 mt-0.5 shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              Unable to generate analysis
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              {apiError}
            </p>
          </div>
        </div>
        <div className="pl-8">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 lg:p-10 space-y-10">
        {/* Welcome / Hero copy */}
        <div className="space-y-3 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight leading-tight [text-wrap:balance]">
            Break the tie with structured, clear-headed analysis.
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Describe your situation naturally on the left, choose how you want to
            weigh it, and get a balanced breakdown in seconds.
          </p>
        </div>

        {/* Three Formats Overview */}
        <div className="pt-8 border-t border-slate-100 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Three ways to look at your choice
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {FORMAT_ORDER.map((key, idx) => {
              const meta = FORMAT_META[key];
              const isSelected = activeFormat === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onSelectFormatFromEmpty(key)}
                  className="text-left group space-y-1.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 rounded"
                >
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span
                      className={`text-sm font-semibold transition-colors ${
                        isSelected
                          ? 'text-blue-700'
                          : 'text-slate-900 group-hover:text-blue-700'
                      }`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {meta.bestFor}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Starter Examples */}
        <div
          id="example-scenarios"
          className="pt-8 border-t border-slate-100 space-y-4"
        >
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">
              Not sure where to start? Try an example
            </h2>
            <p className="text-sm text-slate-600">
              Click any scenario below to fill in the form, then customize it or click Get Analysis.
            </p>
          </div>

          <div className="divide-y divide-slate-100 border-t border-b border-slate-100">
            {EXAMPLE_SCENARIOS.map((example) => (
              <div
                key={example.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900">
                    {example.label}
                  </p>
                  <p className="text-sm text-slate-600">
                    {example.preview}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                    <span>{example.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{FORMAT_META[example.recommendedFormat].shortLabel}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectExample(example)}
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 text-sm font-medium text-blue-700 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                >
                  Load example
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <article
      id="analysis-results"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-8 space-y-8"
    >
      {/* Result Header */}
      <header className="space-y-4 pb-6 border-b border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight [text-wrap:balance]">
              {result.decisionTitle}
            </h1>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
              <span>{FORMAT_META[result.format].label}</span>
              <span aria-hidden="true">·</span>
              <span>
                {getResultOptionCount(result)}{' '}
                {getResultOptionCount(result) === 1 ? 'option' : 'options'} compared
              </span>
              <span aria-hidden="true">·</span>
              <span>Generated at {formatTimestamp(result.generatedAt)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 self-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                Copy summary
              </>
            )}
          </button>
        </div>

        {/* Format Switcher Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="tablist"
            aria-label="Switch analysis format"
          >
            {FORMAT_ORDER.map((formatKey) => {
              const isCurrent = result.format === formatKey;
              const isCached = cachedFormats.includes(formatKey);
              return (
                <button
                  key={formatKey}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  onClick={() => onSwitchResultFormat(formatKey)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                    isCurrent
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {FORMAT_META[formatKey].shortLabel}
                  {!isCurrent && isCached ? ' (ready)' : ''}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Executive Summary & Tiebreaker Take */}
      <section className="space-y-5">
        <p className="text-base text-slate-700 leading-relaxed max-w-3xl">
          {result.summary}
        </p>

        <div className="rounded-lg border border-slate-200 bg-slate-50/75 p-5 space-y-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              The Tiebreaker Take
            </h2>
            <span className="text-sm font-semibold text-blue-700">
              Leaning toward: {result.tiebreakerTake.recommendedOption}
            </span>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            {result.tiebreakerTake.reasoning}
          </p>
          <p className="text-sm text-slate-600 leading-relaxed pt-2 border-t border-slate-200/80">
            <span className="font-medium text-slate-800">
              When to choose differently:{' '}
            </span>
            {result.tiebreakerTake.caveat}
          </p>
        </div>
      </section>

      {/* Format-Specific Structured Output */}
      <section className="pt-2">
        {result.format === 'pros_cons' && (
          <ProsConsView options={result.prosConsOptions} />
        )}
        {result.format === 'comparison_table' && (
          <ComparisonTableView table={result.comparisonTable} />
        )}
        {result.format === 'swot' && (
          <SwotView options={result.swotOptions} />
        )}
      </section>

      {/* Assumptions & Clarifications (shown when AI notes missing context) */}
      {result.assumptions && result.assumptions.length > 0 && (
        <section className="pt-6 border-t border-slate-200 space-y-2.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Assumptions &amp; notes
          </h2>
          <ul className="space-y-1.5">
            {result.assumptions.map((note, idx) => (
              <li
                key={idx}
                className="text-sm text-slate-600 leading-relaxed flex items-baseline gap-2.5"
              >
                <span className="font-mono text-xs text-slate-400 shrink-0 tabular-nums">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Reflective Follow-up Questions */}
      {result.keyQuestions.length > 0 && (
        <section className="pt-6 border-t border-slate-200 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            Questions to finalize your choice
          </h2>
          <ol className="space-y-2.5">
            {result.keyQuestions.map((question, idx) => (
              <li
                key={idx}
                className="flex items-baseline gap-3 text-sm text-slate-700 leading-relaxed"
              >
                <span className="font-mono text-xs text-slate-400 shrink-0 tabular-nums">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span>{question}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}
