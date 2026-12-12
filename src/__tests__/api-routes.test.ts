import type { AddressInfo } from 'net';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GoogleGenAI } from '@google/genai';

const { mockGenerateContent, mockGoogleGenAIConstructor } = vi.hoisted(() => {
  const generateContent = vi.fn();
  const GoogleGenAI = vi.fn(function MockGoogleGenAI() {
    return {
      models: {
        generateContent,
      },
    };
  });
  return {
    mockGenerateContent: generateContent,
    mockGoogleGenAIConstructor: GoogleGenAI,
  };
});

vi.mock('@google/genai', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@google/genai')>();
  return {
    ...actual,
    GoogleGenAI: mockGoogleGenAIConstructor,
  };
});

import { GET as vercelHealthGet } from '../../api/health.ts';
import { POST as vercelAnalyzePost } from '../../api/analyze.ts';
import { createApiApp } from '../../server.ts';

const MOCK_PROS_CONS_PAYLOAD = {
  decisionTitle: 'Coffee vs Tea in the Afternoon',
  summary: 'Coffee provides a faster boost while tea offers calmer focus.',
  tiebreakerTake: {
    recommendedOption: 'Tea',
    reasoning: 'Tea delivers steadier energy with lower risk of disrupting sleep.',
    caveat: 'Choose coffee if you need an immediate burst of alertness for a short deadline.',
  },
  assumptions: ['Assumed regular caffeinated coffee and green or black tea.'],
  keyQuestions: ['How sensitive are you to late-day caffeine?'],
  prosConsOptions: [
    {
      optionName: 'Coffee',
      bestIf: 'Best if you need rapid alertness.',
      pros: [{ title: 'Fast lift', detail: 'Higher caffeine content kicks in quickly.' }],
      cons: [{ title: 'Sleep disruption', detail: 'Can linger into the evening.' }],
    },
    {
      optionName: 'Tea',
      bestIf: 'Best if you want steady focus.',
      pros: [{ title: 'Calm energy', detail: 'L-theanine smooths out the caffeine curve.' }],
      cons: [{ title: 'Milder kick', detail: 'Less immediate jolt than espresso.' }],
    },
  ],
};

describe('Vercel Function routes (/api/health and /api/analyze)', () => {
  beforeEach(() => {
    mockGenerateContent.mockReset();
    mockGoogleGenAIConstructor.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('GET /api/health returns 200 JSON with ok and ISO timestamp', async () => {
    const response = vercelHealthGet();
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');

    const data = await response.json();
    expect(data.ok).toBe(true);
    expect(typeof data.timestamp).toBe('string');
    expect(Number.isNaN(Date.parse(data.timestamp))).toBe(false);
  });

  it('POST /api/analyze returns 400 for an empty JSON body without calling Gemini', async () => {
    const request = new Request('http://localhost/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });

    const response = await vercelAnalyzePost(request);
    expect(response.status).toBe(400);
    expect(response.headers.get('content-type')).toContain('application/json');

    const data = await response.json();
    expect(typeof data.error).toBe('string');
    expect(data.error).toContain('describe the decision');
    expect(mockGoogleGenAIConstructor).not.toHaveBeenCalled();
    expect(mockGenerateContent).not.toHaveBeenCalled();
  });

  it('POST /api/analyze returns 400 for a completely empty body without calling Gemini', async () => {
    const request = new Request('http://localhost/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '',
    });

    const response = await vercelAnalyzePost(request);
    expect(response.status).toBe(400);
    expect(response.headers.get('content-type')).toContain('application/json');

    const data = await response.json();
    expect(typeof data.error).toBe('string');
    expect(mockGoogleGenAIConstructor).not.toHaveBeenCalled();
    expect(mockGenerateContent).not.toHaveBeenCalled();
  });

  it('POST /api/analyze returns 400 for malformed JSON without calling Gemini', async () => {
    const request = new Request('http://localhost/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid-json',
    });

    const response = await vercelAnalyzePost(request);
    expect(response.status).toBe(400);
    const data = await response.json();
    expect(data.error).toContain('Invalid JSON');
    expect(mockGoogleGenAIConstructor).not.toHaveBeenCalled();
    expect(mockGenerateContent).not.toHaveBeenCalled();
  });

  it('POST /api/analyze returns 200 JSON for a valid request using a mocked Gemini client', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-mock-key-only');
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify(MOCK_PROS_CONS_PAYLOAD),
    });

    const request = new Request('http://localhost/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        decision: 'Should I drink coffee or tea in the afternoon?',
        format: 'pros_cons',
      }),
    });

    const response = await vercelAnalyzePost(request);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');

    const data = await response.json();
    expect(data.decisionTitle).toBe(MOCK_PROS_CONS_PAYLOAD.decisionTitle);
    expect(data.format).toBe('pros_cons');
    expect(typeof data.generatedAt).toBe('string');
    expect(Array.isArray(data.prosConsOptions)).toBe(true);
    expect(mockGoogleGenAIConstructor).toHaveBeenCalledTimes(1);
    expect(mockGenerateContent).toHaveBeenCalledTimes(1);
  });
});

describe('Express API routes (/api/health and /api/analyze)', () => {
  async function withTestServer(
    aiClient: GoogleGenAI | null,
    run: (baseUrl: string) => Promise<void>
  ) {
    const app = createApiApp({ aiClient });
    const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const { port } = server.address() as AddressInfo;
    try {
      await run(`http://127.0.0.1:${port}`);
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
  }

  it('GET /api/health returns 200 JSON', async () => {
    await withTestServer(null, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/health`);
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain('application/json');
      const data = await response.json();
      expect(data.ok).toBe(true);
      expect(typeof data.timestamp).toBe('string');
    });
  });

  it('POST /api/analyze returns 400 on empty payload without calling Gemini', async () => {
    const generateContent = vi.fn();
    const mockAi = { models: { generateContent } } as unknown as GoogleGenAI;

    await withTestServer(mockAi, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      expect(response.status).toBe(400);
      expect(response.headers.get('content-type')).toContain('application/json');
      const data = await response.json();
      expect(data.error).toContain('describe the decision');
      expect(generateContent).not.toHaveBeenCalled();
    });
  });

  it('POST /api/analyze returns 200 JSON for a valid request with mocked Gemini', async () => {
    const generateContent = vi.fn().mockResolvedValueOnce({
      text: JSON.stringify(MOCK_PROS_CONS_PAYLOAD),
    });
    const mockAi = { models: { generateContent } } as unknown as GoogleGenAI;

    await withTestServer(mockAi, async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision: 'Should I drink coffee or tea in the afternoon?',
          format: 'pros_cons',
        }),
      });
      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain('application/json');
      const data = await response.json();
      expect(data.decisionTitle).toBe(MOCK_PROS_CONS_PAYLOAD.decisionTitle);
      expect(data.format).toBe('pros_cons');
      expect(typeof data.generatedAt).toBe('string');
      expect(generateContent).toHaveBeenCalledTimes(1);
    });
  });
});
