import { analyzeDecision } from '../server/analyze.js';

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    const rawText = await request.text();
    body = rawText.trim() ? JSON.parse(rawText) : undefined;
  } catch {
    return Response.json(
      { error: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const result = await analyzeDecision(body);
  return Response.json(result.body, { status: result.status });
}
