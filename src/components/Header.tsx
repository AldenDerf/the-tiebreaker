interface HeaderProps {
  savedCount: number;
  onNewDecision: () => void;
  onOpenHistory: () => void;
  onJumpToSection: (sectionId: string) => void;
}

export function Header({
  savedCount,
  onNewDecision,
  onOpenHistory,
  onJumpToSection,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-3 md:gap-8">
        <button
          type="button"
          onClick={() => onJumpToSection('workspace-top')}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 rounded"
        >
          The Tiebreaker
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={() => onJumpToSection('decision-form')}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Workspace
          </button>
          <button
            type="button"
            onClick={() => onJumpToSection('format-selector')}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Formats
          </button>
          <button
            type="button"
            onClick={() => onJumpToSection('example-scenarios')}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Examples
          </button>
          <button
            type="button"
            onClick={onOpenHistory}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-1 tabular-nums"
          >
            {savedCount > 0 ? `Saved (${savedCount})` : 'Saved'}
          </button>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenHistory}
            className="md:hidden text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 px-1.5 py-2 whitespace-nowrap shrink-0 tabular-nums"
          >
            {savedCount > 0 ? `Saved (${savedCount})` : 'Saved'}
          </button>
          <button
            type="button"
            onClick={onNewDecision}
            className="h-10 px-3 sm:px-4 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            New Decision
          </button>
        </div>
      </div>
    </header>
  );
}
