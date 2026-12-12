import { getHealthPayload } from '../server/analyze.js';

export function GET(): Response {
  return Response.json(getHealthPayload(), { status: 200 });
}
