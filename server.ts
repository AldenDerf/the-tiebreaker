import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { AnalysisFormat, DecisionRequest } from './src/types/decision.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';
const FALLBACK_MODEL_NAME = 'gemini-3.1-flash-lite';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const pointItemSchema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Short, punchy 3-7 word headline for this point.',
    },
    detail: {
      type: Type.STRING,
      description: 'Clear 1-2 sentence explanation in plain, beginner-friendly language.',
    },
  },
  required: ['title', 'detail'],
};

const commonProperties = {
  decisionTitle: {
    type: Type.STRING,
    description: 'A clean, concise title summarizing the decision being evaluated.',
  },
  summary: {
    type: Type.STRING,
    description: 'A clear 2-3 sentence overview of the core trade-off across these options.',
  },
  tiebreakerTake: {
    type: Type.OBJECT,
    properties: {
      recommendedOption: {
        type: Type.STRING,
        description: 'The option that edges ahead overall, or a concise conditional lead.',
      },
      reasoning: {
        type: Type.STRING,
        description: '2-3 plain-language sentences explaining why this option stands out.',
      },
      caveat: {
        type: Type.STRING,
        description: '1 sentence describing when one of the other options would be the better pick instead.',
      },
    },
    required: ['recommendedOption', 'reasoning', 'caveat'],
  },
  assumptions: {
    type: Type.ARRAY,
    items: { type: Type.STRING },
    description:
      'Any assumptions made or clarifications needed if the user provided brief or incomplete details. Leave empty if the prompt was thorough.',
  },
  keyQuestions: {
    type: Type.ARRAY,
    items: { type: Type.STRING },
    description: '2 to 3 reflective questions the user can ask themselves to finalize their choice.',
  },
};

export function getResponseSchema(format: AnalysisFormat) {
  if (format === 'pros_cons') {
    return {
      type: Type.OBJECT,
      properties: {
        ...commonProperties,
        prosConsOptions: {
          type: Type.ARRAY,
          description: 'Pros and cons breakdown for each option provided by the user.',
          items: {
            type: Type.OBJECT,
            properties: {
              optionName: { type: Type.STRING },
              bestIf: {
                type: Type.STRING,
                description: 'One short sentence starting with a condition describing who or what situation this option fits best.',
              },
              pros: {
                type: Type.ARRAY,
                items: pointItemSchema,
                description: '3 to 5 clear advantages for this option.',
              },
              cons: {
                type: Type.ARRAY,
                items: pointItemSchema,
                description: '3 to 5 clear disadvantages or risks for this option.',
              },
            },
            required: ['optionName', 'bestIf', 'pros', 'cons'],
          },
        },
      },
      required: ['decisionTitle', 'summary', 'tiebreakerTake', 'keyQuestions', 'prosConsOptions'],
    };
  }

  if (format === 'comparison_table') {
    return {
      type: Type.OBJECT,
      properties: {
        ...commonProperties,
        comparisonTable: {
          type: Type.OBJECT,
          properties: {
            optionNames: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Exact list of option names in the same order as provided by the user.',
            },
            rows: {
              type: Type.ARRAY,
              description: '5 to 7 important decision criteria comparing every option side-by-side.',
              items: {
                type: Type.OBJECT,
                properties: {
                  criterion: {
                    type: Type.STRING,
                    description: 'Name of the comparison factor (e.g. Upfront Cost, Learning Curve, Long-Term Value).',
                  },
                  importance: {
                    type: Type.STRING,
                    enum: ['High', 'Medium', 'Low'],
                    description: 'Relative importance of this criterion for this specific decision.',
                  },
                  cells: {
                    type: Type.ARRAY,
                    description: 'One cell per option, in the exact order of optionNames.',
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        optionName: { type: Type.STRING },
                        assessment: {
                          type: Type.STRING,
                          description: 'Concise 1-2 sentence practical comparison note for this option on this criterion.',
                        },
                        standing: {
                          type: Type.STRING,
                          enum: ['Strong', 'Moderate', 'Limited'],
                          description: 'Relative standing on this criterion.',
                        },
                      },
                      required: ['optionName', 'assessment', 'standing'],
                    },
                  },
                },
                required: ['criterion', 'importance', 'cells'],
              },
            },
          },
          required: ['optionNames', 'rows'],
        },
      },
      required: ['decisionTitle', 'summary', 'tiebreakerTake', 'keyQuestions', 'comparisonTable'],
    };
  }

  return {
    type: Type.OBJECT,
    properties: {
      ...commonProperties,
      swotOptions: {
        type: Type.ARRAY,
        description: 'Full SWOT analysis for each option provided by the user.',
        items: {
          type: Type.OBJECT,
          properties: {
            optionName: { type: Type.STRING },
            overview: {
              type: Type.STRING,
              description: 'One-sentence strategic snapshot of this option.',
            },
            strengths: {
              type: Type.ARRAY,
              items: pointItemSchema,
              description: '2 to 4 internal strengths of this option.',
            },
            weaknesses: {
              type: Type.ARRAY,
              items: pointItemSchema,
              description: '2 to 4 internal weaknesses or limitations of this option.',
            },
            opportunities: {
              type: Type.ARRAY,
              items: pointItemSchema,
              description: '2 to 4 external opportunities or future upsides unlocked by this option.',
            },
            threats: {
              type: Type.ARRAY,
              items: pointItemSchema,
              description: '2 to 4 external risks, dependencies, or threats to watch out for.',
            },
          },
          required: ['optionName', 'overview', 'strengths', 'weaknesses', 'opportunities', 'threats'],
        },
      },
    },
    required: ['decisionTitle', 'summary', 'tiebreakerTake', 'keyQuestions', 'swotOptions'],
  };
}

export function buildUserPrompt(payload: DecisionRequest): string {
  const formatLabels: Record<AnalysisFormat, string> = {
    pros_cons: 'Pros and Cons List (advantages and disadvantages of each option)',
    comparison_table: 'Comparison Table (side-by-side comparison across 4-6 key criteria)',
    swot: 'SWOT Analysis (Strengths, Weaknesses, Opportunities, and Threats for each option)',
  };

  return `User's decision description:
${payload.decision.trim()}

Requested analysis format: ${formatLabels[payload.format]}

Carefully interpret the user's description to identify:
1. The main decision or problem.
2. The available options or natural alternatives mentioned in the description.
3. Key priorities, concerns, and goals mentioned by the user.
4. Constraints, limits, or context mentioned by the user.

Use those extracted details to build a clear, practical, beginner-friendly analysis in the requested format. Do not invent unrelated options or personal circumstances that the user did not mention. If the prompt is brief or leaves out key details (such as explicit alternatives, budget, or timeline), state your assumptions or note what clarification would help in the "assumptions" list.`;
}

const SYSTEM_INSTRUCTION = `You are The Tiebreaker, a calm, objective, and practical decision-making advisor.
Your job is to help everyday users think clearly through tough choices written in natural language, without jargon, filler, or hype.
Guidelines:
- Extract the main decision, options, priorities, constraints, and context directly from the user's description.
- Never invent extra options, budgets, timelines, or personal circumstances not stated by the user.
- If the user describes a yes/no choice or a single course of action without explicitly listing alternatives, compare the natural paths (e.g., proceeding vs. not proceeding / staying with the current situation) and clearly note that framing in "assumptions".
- If information is sparse or ambiguous, briefly state any assumptions or clarification needed in "assumptions" and "keyQuestions".
- Stay balanced and honest: acknowledge real trade-offs for every option.
- Keep every title short and every detail to 1 crisp, beginner-friendly sentence so responses stay fast and scannable.
- Aim for 3 pros and 3 cons per option, 4–6 criteria for tables, and 2–3 points per SWOT quadrant.
- Never invent arbitrary percentage scores or fake ratings.`;

const PRIMARY_TIMEOUT_MS = 45_000;
const FALLBACK_TIMEOUT_MS = 35_000;

export class RequestTimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RequestTimeoutError';
  }
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new RequestTimeoutError('The AI request timed out.'));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

export async function callGeminiWithRetry(
  ai: GoogleGenAI,
  payload: DecisionRequest
): Promise<string> {
  const attempts = [
    {
      model: MODEL_NAME,
      thinkingLevel: ThinkingLevel.LOW,
      timeoutMs: PRIMARY_TIMEOUT_MS,
    },
    {
      model: FALLBACK_MODEL_NAME,
      thinkingLevel: ThinkingLevel.MINIMAL,
      timeoutMs: FALLBACK_TIMEOUT_MS,
    },
  ];
  let lastError: unknown;

  for (let i = 0; i < attempts.length; i++) {
    const attemptConfig = attempts[i];
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: attemptConfig.model,
          contents: buildUserPrompt(payload),
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema: getResponseSchema(payload.format),
            thinkingConfig: {
              thinkingLevel: attemptConfig.thinkingLevel,
            },
          },
        }),
        attemptConfig.timeoutMs
      );

      const text = response.text?.trim();
      if (!text) {
        throw new Error('The AI returned an empty response. Please try again.');
      }
      return text;
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : undefined;
      const isRetryable =
        err instanceof RequestTimeoutError ||
        status === 500 ||
        status === 502 ||
        status === 503 ||
        status === 504 ||
        (err instanceof Error &&
          (err.message.includes('fetch failed') || err.message.includes('ECONNRESET')));

      if (!isRetryable || i === attempts.length - 1) {
        throw err;
      }

      const delayMs = err instanceof RequestTimeoutError ? 100 : 500;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  throw lastError;
}

export function classifyGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage =
    err instanceof Error ? err.message : typeof err === 'string' ? err : 'Unexpected error';
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: number }).status)
      : undefined;

  if (err instanceof RequestTimeoutError) {
    return {
      status: 408,
      message:
        'The AI analysis took longer than expected and timed out. Please try clicking Get Analysis again.',
    };
  }

  if (
    status === 403 ||
    rawMessage.includes('PERMISSION_DENIED') ||
    rawMessage.includes('API_KEY_INVALID') ||
    rawMessage.includes('API key not valid')
  ) {
    return {
      status: 401,
      message:
        'Your Gemini API key could not be verified. Please check or select a valid key in Settings > Secrets.',
    };
  }

  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Gemini rate limit or quota has been reached. Please wait a moment and try again, or check your API key billing tier in Settings > Secrets.',
    };
  }

  if (status === 404 || rawMessage.includes('NOT_FOUND')) {
    return {
      status: 500,
      message:
        'The configured AI model is currently unavailable. Please try again in a moment.',
    };
  }

  return {
    status: 500,
    message:
      'We could not complete the analysis right now due to a temporary AI service error. Please try again.',
  };
}

export type ValidationResult =
  | { ok: true; data: DecisionRequest }
  | { ok: false; error: string };

export function validateDecisionRequest(
  body: Partial<DecisionRequest> | undefined
): ValidationResult {
  const decision = typeof body?.decision === 'string' ? body.decision.trim() : '';
  const format = body?.format;

  if (decision.length < 3) {
    return {
      ok: false,
      error: 'Please describe the decision you are facing before generating an analysis.',
    };
  }

  if (decision.length > 4000) {
    return {
      ok: false,
      error: 'Your decision description is too long. Please keep it under 4,000 characters.',
    };
  }

  const validFormats: AnalysisFormat[] = ['pros_cons', 'comparison_table', 'swot'];
  if (!format || !validFormats.includes(format)) {
    return {
      ok: false,
      error: 'Please select a valid analysis format (Pros & Cons, Comparison Table, or SWOT).',
    };
  }

  return {
    ok: true,
    data: {
      decision,
      format,
    },
  };
}

export function parseAnalysisJson(jsonText: string): Record<string, unknown> {
  const cleanedJson = jsonText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const parsed: unknown = JSON.parse(cleanedJson);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Expected a JSON object from the analysis model.');
  }
  return parsed as Record<string, unknown>;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.post('/api/analyze', async (req, res) => {
    const validation = validateDecisionRequest(
      req.body as Partial<DecisionRequest> | undefined
    );

    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(400).json({
        error:
          'Gemini API key is not configured yet. Please add your GEMINI_API_KEY in Settings > Secrets and try again.',
      });
      return;
    }

    try {
      const jsonText = await callGeminiWithRetry(ai, validation.data);
      const parsed = parseAnalysisJson(jsonText);
      res.json({
        ...parsed,
        format: validation.data.format,
        generatedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const errSummary =
        err instanceof Error
          ? `${err.name}: ${err.message} (status=${(err as { status?: unknown }).status ?? 'n/a'})`
          : String(err);
      console.error('Gemini analysis failed:', errSummary);
      const { status, message } = classifyGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`The Tiebreaker server running on http://localhost:${PORT}`);
  });
}

const isDirectExecution =
  Boolean(process.argv[1]) && path.resolve(process.argv[1]) === __filename;

if (isDirectExecution) {
  startServer();
}
