import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  analyzeDecision,
  buildUserPrompt,
  callGeminiWithRetry,
  classifyGeminiError,
  getAiClient,
  getHealthPayload,
  getResponseSchema,
  parseAnalysisJson,
  RequestTimeoutError,
  validateDecisionRequest,
  type AnalyzeDecisionOptions,
  type ValidationResult,
} from './server/analyze.ts';

export {
  analyzeDecision,
  buildUserPrompt,
  callGeminiWithRetry,
  classifyGeminiError,
  getAiClient,
  getHealthPayload,
  getResponseSchema,
  parseAnalysisJson,
  RequestTimeoutError,
  validateDecisionRequest,
  type AnalyzeDecisionOptions,
  type ValidationResult,
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

export function createApiApp(options?: AnalyzeDecisionOptions): express.Express {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json(getHealthPayload());
  });

  app.post('/api/analyze', async (req, res) => {
    const result = await analyzeDecision(req.body, options);
    res.status(result.status).json(result.body);
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return app;
}

async function startServer() {
  const app = createApiApp();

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
