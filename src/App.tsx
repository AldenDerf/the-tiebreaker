import { type FormEvent, useEffect, useRef, useState } from 'react';
import { AnalysisPanel } from './components/AnalysisPanel';
import { DecisionForm } from './components/DecisionForm';
import { Header } from './components/Header';
import { HistoryDrawer } from './components/HistoryDrawer';
import type { ExampleScenario } from './data/examples';
import type {
  AnalysisFormat,
  AnalysisResult,
  SavedDecision,
} from './types/decision';

const STORAGE_KEY = 'the_tiebreaker_history_v1';

function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getInputFingerprint(decision: string): string {
  return decision.trim();
}

function formatLegacyDecisionText(saved: SavedDecision): string {
  const parts: string[] = [saved.decision.trim()];
  if (Array.isArray(saved.options) && saved.options.length > 0) {
    const optionSummary = saved.options
      .filter((o) => o && typeof o.name === 'string' && o.name.trim())
      .map((o) => (o.details?.trim() ? `${o.name.trim()} (${o.details.trim()})` : o.name.trim()))
      .join('; ');
    if (optionSummary && !saved.decision.includes(optionSummary)) {
      parts.push(`Options: ${optionSummary}.`);
    }
  }
  if (saved.context?.trim() && !saved.decision.includes(saved.context.trim())) {
    parts.push(`Priorities/constraints: ${saved.context.trim()}`);
  }
  return parts.filter(Boolean).join('\n\n');
}

function loadSavedHistory(): SavedDecision[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [decision, setDecision] = useState('');
  const [selectedFormat, setSelectedFormat] = useState<AnalysisFormat>('pros_cons');

  const [resultsByFormat, setResultsByFormat] = useState<
    Partial<Record<AnalysisFormat, AnalysisResult>>
  >({});
  const [resultsFingerprint, setResultsFingerprint] = useState<string>('');
  const [activeDecisionId, setActiveDecisionId] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const [savedDecisions, setSavedDecisions] = useState<SavedDecision[]>(loadSavedHistory);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const decisionInputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedDecisions.slice(0, 20)));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedDecisions]);

  const currentFingerprint = getInputFingerprint(decision);
  const cacheIsCurrent =
    resultsFingerprint !== '' && resultsFingerprint === currentFingerprint;

  const displayedResult: AnalysisResult | null =
    resultsByFormat[selectedFormat] ??
    Object.values(resultsByFormat)[0] ??
    null;

  const cachedFormats = cacheIsCurrent
    ? (Object.keys(resultsByFormat) as AnalysisFormat[])
    : [];

  function validateInput(): boolean {
    const trimmed = decision.trim();
    if (trimmed.length < 3) {
      setValidationError(
        'Please describe the decision you are facing before generating an analysis.'
      );
      decisionInputRef.current?.focus();
      return false;
    }

    if (trimmed.length > 4000) {
      setValidationError(
        'Your decision description is too long. Please keep it under 4,000 characters.'
      );
      decisionInputRef.current?.focus();
      return false;
    }

    setValidationError(null);
    return true;
  }

  async function runAnalysis(targetFormat: AnalysisFormat) {
    if (!validateInput()) return;

    const trimmedDecision = decision.trim();
    const fingerprint = getInputFingerprint(trimmedDecision);

    setSelectedFormat(targetFormat);
    setApiError(null);
    setIsLoading(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 95_000);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          decision: trimmedDecision,
          format: targetFormat,
        }),
      });

      const contentType = response.headers.get('content-type') ?? '';
      if (response.redirected || !contentType.includes('application/json')) {
        setApiError(
          'Your preview session was refreshed or interrupted before the server replied. Please reload the page and try Get Analysis again.'
        );
        return;
      }

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          typeof data?.error === 'string'
            ? data.error
            : `The analysis server returned an error (HTTP ${response.status}). Please try again.`;
        setApiError(message);
        return;
      }

      if (!data || typeof data.decisionTitle !== 'string' || !data.format) {
        setApiError(
          'The server returned an unexpected response format. Please try again.'
        );
        return;
      }

      const newResult = data as AnalysisResult;
      const isSameDecision = fingerprint === resultsFingerprint;
      const updatedMap: Partial<Record<AnalysisFormat, AnalysisResult>> =
        isSameDecision
          ? { ...resultsByFormat, [targetFormat]: newResult }
          : { [targetFormat]: newResult };

      const recordId =
        isSameDecision && activeDecisionId ? activeDecisionId : createId();

      setResultsByFormat(updatedMap);
      setResultsFingerprint(fingerprint);
      setActiveDecisionId(recordId);

      const savedRecord: SavedDecision = {
        id: recordId,
        decision: trimmedDecision,
        updatedAt: new Date().toISOString(),
        results: updatedMap,
      };

      setSavedDecisions((prev) => {
        const filtered = prev.filter((item) => item.id !== recordId);
        return [savedRecord, ...filtered].slice(0, 20);
      });

      if (window.innerWidth < 1024) {
        requestAnimationFrame(() => {
          document
            .getElementById('analysis-results')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setApiError(
          'The analysis request timed out while waiting for Gemini. Please try again.'
        );
      } else if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setApiError(
          'You appear to be offline. Please check your internet connection and try again.'
        );
      } else {
        setApiError(
          'Could not reach the analysis server. If you are using the AI Studio preview window, try refreshing the page to renew your session and click Get Analysis again.'
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    runAnalysis(selectedFormat);
  }

  function handleSwitchResultFormat(nextFormat: AnalysisFormat) {
    setSelectedFormat(nextFormat);
    setApiError(null);
    if (cacheIsCurrent && resultsByFormat[nextFormat]) {
      return;
    }
    runAnalysis(nextFormat);
  }

  function handleNewDecision() {
    setDecision('');
    setResultsByFormat({});
    setResultsFingerprint('');
    setActiveDecisionId(null);
    setValidationError(null);
    setApiError(null);
    requestAnimationFrame(() => {
      decisionInputRef.current?.focus();
    });
  }

  function handleSelectExample(example: ExampleScenario) {
    setDecision(example.decision);
    setSelectedFormat(example.recommendedFormat);
    setResultsByFormat({});
    setResultsFingerprint('');
    setActiveDecisionId(null);
    setValidationError(null);
    setApiError(null);
    document
      .getElementById('decision-form')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleLoadSavedDecision(saved: SavedDecision) {
    const unifiedText = formatLegacyDecisionText(saved);
    const availableFormats = Object.keys(saved.results) as AnalysisFormat[];
    const initialFormat = availableFormats[0] ?? 'pros_cons';

    setDecision(unifiedText);
    setSelectedFormat(initialFormat);
    setResultsByFormat(saved.results);
    setResultsFingerprint(getInputFingerprint(unifiedText));
    setActiveDecisionId(saved.id);
    setValidationError(null);
    setApiError(null);
  }

  function handleDeleteSaved(id: string) {
    setSavedDecisions((prev) => prev.filter((item) => item.id !== id));
    if (activeDecisionId === id) {
      setActiveDecisionId(null);
    }
  }

  function handleJumpToSection(sectionId: string) {
    if (sectionId === 'workspace-top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (sectionId === 'example-scenarios') {
      handleNewDecision();
    }
  }

  return (
    <div id="workspace-top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        savedCount={savedDecisions.length}
        onNewDecision={handleNewDecision}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onJumpToSection={handleJumpToSection}
      />

      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Decision Setup */}
          <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24">
            <DecisionForm
              decision={decision}
              selectedFormat={selectedFormat}
              isLoading={isLoading}
              validationError={validationError}
              decisionInputRef={decisionInputRef}
              onDecisionChange={(val) => {
                setDecision(val);
                if (validationError) setValidationError(null);
              }}
              onFormatChange={(fmt) => {
                setSelectedFormat(fmt);
                setApiError(null);
              }}
              onSubmit={handleFormSubmit}
            />
          </div>

          {/* Right Column: Analysis Results Stage */}
          <div className="lg:col-span-7 xl:col-span-8 min-w-0">
            <AnalysisPanel
              result={displayedResult}
              activeFormat={selectedFormat}
              cachedFormats={cachedFormats}
              isLoading={isLoading}
              apiError={apiError}
              onSwitchResultFormat={handleSwitchResultFormat}
              onRetry={() => runAnalysis(selectedFormat)}
              onSelectExample={handleSelectExample}
              onSelectFormatFromEmpty={(fmt) => {
                setSelectedFormat(fmt);
                document
                  .getElementById('format-selector')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 text-center sm:text-left">
          <span>The Tiebreaker · Analyses are saved locally in your browser.</span>
          <p>
            Designed &amp; developed by{' '}
            <a
              href="https://www.aldenderf.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Visit aldenderf portfolio (opens in a new tab)"
              className="font-medium text-slate-600 hover:text-slate-900 hover:underline underline-offset-4 transition-colors rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              aldenderf
            </a>
          </p>
        </div>
      </footer>

      <HistoryDrawer
        isOpen={isHistoryOpen}
        savedDecisions={savedDecisions}
        activeDecisionId={activeDecisionId}
        onClose={() => setIsHistoryOpen(false)}
        onSelect={handleLoadSavedDecision}
        onDelete={handleDeleteSaved}
        onClearAll={() => {
          setSavedDecisions([]);
          setActiveDecisionId(null);
        }}
      />
    </div>
  );
}
