import type { AnalysisFormat } from '../types/decision';

export interface ExampleScenario {
  id: string;
  label: string;
  category: string;
  preview: string;
  decision: string;
  recommendedFormat: AnalysisFormat;
}

export const FORMAT_META: Record<
  AnalysisFormat,
  {
    label: string;
    shortLabel: string;
    description: string;
    bestFor: string;
  }
> = {
  pros_cons: {
    label: 'Pros & Cons List',
    shortLabel: 'Pros & Cons',
    description: 'Highlights the clearest advantages and drawbacks of every option.',
    bestFor: 'Quickly weighing trade-offs on everyday or personal choices.',
  },
  comparison_table: {
    label: 'Comparison Table',
    shortLabel: 'Comparison Table',
    description: 'Evaluates all options side by side across the criteria that matter most.',
    bestFor: 'Comparing multiple concrete options like products, plans, or offers.',
  },
  swot: {
    label: 'SWOT Analysis',
    shortLabel: 'SWOT Analysis',
    description: 'Maps internal strengths & weaknesses alongside external opportunities & threats.',
    bestFor: 'Strategic career, business, or long-term life decisions.',
  },
};

export const EXAMPLE_SCENARIOS: ExampleScenario[] = [
  {
    id: 'career-move',
    label: 'Startup Offer vs. Staying Put',
    category: 'Career',
    preview: 'Weighing a fully remote Lead role at a startup against a stable promotion track.',
    decision:
      'I am deciding whether to join an early-stage remote startup as a Lead (10% lower base salary, early equity, fast-paced 25-person team) or stay at my established company (stable salary with annual bonus, hybrid 3 days a week, predictable promotion in 12–18 months). My priority is strong career growth over the next 3 years while keeping a healthy savings buffer.',
    recommendedFormat: 'swot',
  },
  {
    id: 'laptop-choice',
    label: 'Choosing a Daily Work Laptop',
    category: 'Purchase',
    preview: 'Comparing a MacBook Air 15-inch, ThinkPad X1 Carbon, and MacBook Pro 14-inch.',
    decision:
      'I need to pick a new laptop for daily writing, design work, and frequent travel. My options are the MacBook Air 15-inch (silent fanless design, all-day battery, 16GB RAM / 512GB SSD), ThinkPad X1 Carbon (ultra-lightweight, great keyboard, Windows, extra built-in ports), or MacBook Pro 14-inch (brighter 120Hz display, stronger performance, slightly heavier and pricier). Budget is around $1,600, and battery life and portability matter more than heavy 3D work.',
    recommendedFormat: 'comparison_table',
  },
  {
    id: 'housing-choice',
    label: 'Renting vs. Buying a Home',
    category: 'Lifestyle',
    preview: 'Deciding between renewing a downtown apartment lease or buying in the suburbs.',
    decision:
      'We are trying to decide whether to renew our downtown apartment lease (10-minute walk to work, zero maintenance costs, flexible 12-month commitment, no equity) or buy a starter house in the suburbs (more space and a yard, builds equity over time, 35-minute commute, requires down payment and upkeep). We might relocate for work in 4 to 5 years and want to keep monthly expenses predictable.',
    recommendedFormat: 'pros_cons',
  },
];
