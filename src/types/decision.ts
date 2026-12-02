export type AnalysisFormat = 'pros_cons' | 'comparison_table' | 'swot';

export interface DecisionRequest {
  decision: string;
  format: AnalysisFormat;
}

export interface PointItem {
  title: string;
  detail: string;
}

export interface TiebreakerTake {
  recommendedOption: string;
  reasoning: string;
  caveat: string;
}

export interface ProsConsOption {
  optionName: string;
  bestIf: string;
  pros: PointItem[];
  cons: PointItem[];
}

export interface ComparisonCell {
  optionName: string;
  assessment: string;
  standing: 'Strong' | 'Moderate' | 'Limited';
}

export interface ComparisonRow {
  criterion: string;
  importance: 'High' | 'Medium' | 'Low';
  cells: ComparisonCell[];
}

export interface ComparisonTableData {
  optionNames: string[];
  rows: ComparisonRow[];
}

export interface SwotOption {
  optionName: string;
  overview: string;
  strengths: PointItem[];
  weaknesses: PointItem[];
  opportunities: PointItem[];
  threats: PointItem[];
}

export interface BaseAnalysisResult {
  format: AnalysisFormat;
  decisionTitle: string;
  summary: string;
  tiebreakerTake: TiebreakerTake;
  assumptions?: string[];
  keyQuestions: string[];
  generatedAt: string;
}

export interface ProsConsResult extends BaseAnalysisResult {
  format: 'pros_cons';
  prosConsOptions: ProsConsOption[];
}

export interface ComparisonTableResult extends BaseAnalysisResult {
  format: 'comparison_table';
  comparisonTable: ComparisonTableData;
}

export interface SwotResult extends BaseAnalysisResult {
  format: 'swot';
  swotOptions: SwotOption[];
}

export type AnalysisResult = ProsConsResult | ComparisonTableResult | SwotResult;

export interface LegacyOptionInput {
  id?: string;
  name: string;
  details?: string;
}

export interface SavedDecision {
  id: string;
  decision: string;
  updatedAt: string;
  results: Partial<Record<AnalysisFormat, AnalysisResult>>;
  /** Optional fields preserved for backward compatibility with earlier local history entries */
  options?: LegacyOptionInput[];
  context?: string;
}
