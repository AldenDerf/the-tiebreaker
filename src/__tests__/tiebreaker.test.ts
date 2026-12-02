import { describe, expect, it, vi } from 'vitest';
import type { GoogleGenAI } from '@google/genai';
import {
  buildUserPrompt,
  callGeminiWithRetry,
  classifyGeminiError,
  getResponseSchema,
  parseAnalysisJson,
  RequestTimeoutError,
  validateDecisionRequest,
} from '../../server.ts';
import { buildPlainTextSummary } from '../components/AnalysisPanel';
import type {
  ComparisonTableResult,
  DecisionRequest,
  ProsConsResult,
  SwotResult,
} from '../types/decision';

describe('Input validation (validateDecisionRequest)', () => {
  it('rejects empty or too-short decision descriptions', () => {
    const result = validateDecisionRequest({
      decision: '  ',
      format: 'pros_cons',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain('describe the decision');
    }
  });

  it('rejects descriptions exceeding 4,000 characters', () => {
    const result = validateDecisionRequest({
      decision: 'a'.repeat(4001),
      format: 'pros_cons',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain('under 4,000 characters');
    }
  });

  it('rejects unsupported analysis formats', () => {
    const result = validateDecisionRequest({
      decision: 'Should I buy a MacBook or ThinkPad?',
      format: 'unknown' as DecisionRequest['format'],
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain('valid analysis format');
    }
  });

  it('accepts short natural-language descriptions without manually enumerated options', () => {
    const result = validateDecisionRequest({
      decision: '  Should I rent or buy a home?  ',
      format: 'pros_cons',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toEqual({
        decision: 'Should I rent or buy a home?',
        format: 'pros_cons',
      });
    }
  });

  it('accepts detailed multi-sentence descriptions up to 4,000 characters', () => {
    const detailed =
      'I am deciding whether to take a remote startup job or stay at my corporate role. I care about career growth, savings buffer, and work-life balance over the next 3 years.';
    const result = validateDecisionRequest({
      decision: detailed,
      format: 'swot',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.decision).toBe(detailed);
      expect(result.data.format).toBe('swot');
    }
  });
});

describe('Decision analysis logic (schema, prompt, mocked Gemini retries)', () => {
  it('builds distinct response schemas for all three formats including assumptions', () => {
    const prosSchema = getResponseSchema('pros_cons');
    const tableSchema = getResponseSchema('comparison_table');
    const swotSchema = getResponseSchema('swot');

    expect(prosSchema.required).toContain('prosConsOptions');
    expect(tableSchema.required).toContain('comparisonTable');
    expect(swotSchema.required).toContain('swotOptions');
    expect(prosSchema.properties).toHaveProperty('assumptions');
  });

  it('builds a prompt instructing Gemini to extract options, priorities, and constraints naturally', () => {
    const prompt = buildUserPrompt({
      decision:
        'Should I renew my downtown lease or buy a suburban house? I may move in 4 years and want predictable costs.',
      format: 'comparison_table',
    });
    expect(prompt).toContain('Should I renew my downtown lease or buy a suburban house?');
    expect(prompt).toContain('Comparison Table');
    expect(prompt).toContain('Do not invent unrelated options');
    expect(prompt).toContain('assumptions');
  });

  it('returns mocked Gemini JSON text on first attempt without calling the real API', async () => {
    const generateContent = vi.fn().mockResolvedValue({
      text: '  {"decisionTitle":"Mocked Decision"}  ',
    });
    const mockAi = { models: { generateContent } } as unknown as GoogleGenAI;

    const text = await callGeminiWithRetry(mockAi, {
      decision: 'Should I drink coffee or tea in the afternoon?',
      format: 'pros_cons',
    });

    expect(text).toBe('{"decisionTitle":"Mocked Decision"}');
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it('retries once on transient 503 error and falls back to gemini-3.1-flash-lite', async () => {
    const transientError = Object.assign(new Error('Service Unavailable'), { status: 503 });
    const generateContent = vi
      .fn()
      .mockRejectedValueOnce(transientError)
      .mockResolvedValueOnce({ text: '{"decisionTitle":"Recovered"}' });
    const mockAi = { models: { generateContent } } as unknown as GoogleGenAI;

    const text = await callGeminiWithRetry(mockAi, {
      decision: 'Should I drink coffee or tea?',
      format: 'pros_cons',
    });

    expect(text).toBe('{"decisionTitle":"Recovered"}');
    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(generateContent.mock.calls[0][0].model).toBe('gemini-4-hydrogen');
    expect(generateContent.mock.calls[1][0].model).toBe('gemini-3.1-flash-lite');
  });

  it('falls back to gemini-3.1-flash-lite when the primary attempt times out', async () => {
    const generateContent = vi
      .fn()
      .mockRejectedValueOnce(new RequestTimeoutError('The AI request timed out.'))
      .mockResolvedValueOnce({ text: '{"decisionTitle":"Fast Fallback"}' });
    const mockAi = { models: { generateContent } } as unknown as GoogleGenAI;

    const text = await callGeminiWithRetry(mockAi, {
      decision: 'Should I commute by bike or train?',
      format: 'swot',
    });

    expect(text).toBe('{"decisionTitle":"Fast Fallback"}');
    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(generateContent.mock.calls[1][0].model).toBe('gemini-3.1-flash-lite');
  });

  it('does not retry on non-retryable 403 permission error', async () => {
    const authError = Object.assign(new Error('PERMISSION_DENIED'), { status: 403 });
    const generateContent = vi.fn().mockRejectedValue(authError);
    const mockAi = { models: { generateContent } } as unknown as GoogleGenAI;

    await expect(
      callGeminiWithRetry(mockAi, {
        decision: 'Should I drink coffee or tea?',
        format: 'swot',
      })
    ).rejects.toThrow('PERMISSION_DENIED');

    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it('throws when the mocked model returns an empty response', async () => {
    const generateContent = vi.fn().mockResolvedValue({ text: '   ' });
    const mockAi = { models: { generateContent } } as unknown as GoogleGenAI;

    await expect(
      callGeminiWithRetry(mockAi, {
        decision: 'Should I drink coffee or tea?',
        format: 'pros_cons',
      })
    ).rejects.toThrow('empty response');
  });
});

describe('Response formatting (parseAnalysisJson & buildPlainTextSummary)', () => {
  it('parses raw JSON and strips optional markdown code fences', () => {
    expect(parseAnalysisJson('{"decisionTitle":"Clean"}')).toEqual({
      decisionTitle: 'Clean',
    });
    expect(
      parseAnalysisJson('```json\n{"decisionTitle":"Fenced"}\n```')
    ).toEqual({
      decisionTitle: 'Fenced',
    });
  });

  it('throws on malformed JSON or non-object JSON payloads', () => {
    expect(() => parseAnalysisJson('not valid json')).toThrow();
    expect(() => parseAnalysisJson('["array"]')).toThrow('Expected a JSON object');
  });

  it('formats readable plain-text summaries including optional assumptions across all 3 formats', () => {
    const base = {
      decisionTitle: 'Coffee vs Tea',
      summary: 'A quick energy vs calm focus trade-off.',
      tiebreakerTake: {
        recommendedOption: 'Tea',
        reasoning: 'Smoother afternoon focus.',
        caveat: 'Pick Coffee if you need an immediate boost.',
      },
      assumptions: ['Assumed regular caffeinated coffee and green/black tea.'],
      keyQuestions: ['How sensitive are you to caffeine?'],
      generatedAt: '2026-12-02T12:00:00.000Z',
    };

    const prosCons: ProsConsResult = {
      ...base,
      format: 'pros_cons',
      prosConsOptions: [
        {
          optionName: 'Coffee',
          bestIf: 'Best if you want fast energy.',
          pros: [{ title: 'Strong kick', detail: 'High caffeine.' }],
          cons: [{ title: 'Afternoon crash', detail: 'Can cause jitters.' }],
        },
      ],
    };
    const prosText = buildPlainTextSummary(prosCons);
    expect(prosText).toContain('THE TIEBREAKER — Coffee vs Tea');
    expect(prosText).toContain('+ Strong kick: High caffeine.');
    expect(prosText).toContain('ASSUMPTIONS & CLARIFICATIONS');
    expect(prosText).toContain('Assumed regular caffeinated coffee');

    const table: ComparisonTableResult = {
      ...base,
      format: 'comparison_table',
      comparisonTable: {
        optionNames: ['Coffee', 'Tea'],
        rows: [
          {
            criterion: 'Energy Lift',
            importance: 'High',
            cells: [
              { optionName: 'Coffee', assessment: 'Rapid spike', standing: 'Strong' },
              { optionName: 'Tea', assessment: 'Steady lift', standing: 'Moderate' },
            ],
          },
        ],
      },
    };
    const tableText = buildPlainTextSummary(table);
    expect(tableText).toContain('Criterion: Energy Lift (High priority)');
    expect(tableText).toContain('Coffee [Strong]: Rapid spike');

    const swot: SwotResult = {
      ...base,
      format: 'swot',
      swotOptions: [
        {
          optionName: 'Tea',
          overview: 'Balanced daily ritual.',
          strengths: [{ title: 'Calm focus', detail: 'Contains L-theanine.' }],
          weaknesses: [{ title: 'Milder boost', detail: 'Less caffeine.' }],
          opportunities: [{ title: 'Better sleep', detail: 'Easier evening wind-down.' }],
          threats: [{ title: 'Habit fatigue', detail: 'May miss coffee flavor.' }],
        },
      ],
    };
    const swotText = buildPlainTextSummary(swot);
    expect(swotText).toContain('Strengths:');
    expect(swotText).toContain('Calm focus: Contains L-theanine.');
    expect(swotText).toContain('Threats:');
    expect(swotText).toContain('1. How sensitive are you to caffeine?');
  });
});

describe('Error handling (classifyGeminiError)', () => {
  it('maps timeout errors to HTTP 408', () => {
    const res = classifyGeminiError(new RequestTimeoutError('Timed out'));
    expect(res.status).toBe(408);
    expect(res.message).toContain('timed out');
  });

  it('maps permission / invalid API key errors to proxy-safe HTTP 401', () => {
    const res = classifyGeminiError(
      Object.assign(new Error('PERMISSION_DENIED'), { status: 403 })
    );
    expect(res.status).toBe(401);
    expect(res.message).toContain('Settings > Secrets');
  });

  it('maps rate-limit / quota errors to HTTP 429', () => {
    const res = classifyGeminiError(
      Object.assign(new Error('RESOURCE_EXHAUSTED'), { status: 429 })
    );
    expect(res.status).toBe(429);
    expect(res.message).toContain('quota');
  });

  it('maps model-not-found and generic errors to proxy-safe HTTP 500', () => {
    const notFound = classifyGeminiError(
      Object.assign(new Error('NOT_FOUND'), { status: 404 })
    );
    expect(notFound.status).toBe(500);
    expect(notFound.message).toContain('unavailable');

    const generic = classifyGeminiError(new Error('Socket hang up'));
    expect(generic.status).toBe(500);
    expect(generic.message).toContain('temporary AI service error');
  });
});
