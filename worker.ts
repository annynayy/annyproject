import {
  SolveTiuHttpError,
  solveTiuProblem,
  type SolveTiuPayload,
} from './shared/tiuSolver';

interface Env {
  GEMINI_API_KEY?: string;
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/tiu/solve') {
      if (request.method !== 'POST') {
        return Response.json({ error: 'Method not allowed' }, { status: 405 });
      }

      try {
        const body = (await request.json().catch(() => ({}))) as SolveTiuPayload;
        const solution = await solveTiuProblem(body, env.GEMINI_API_KEY);
        return Response.json({ solution });
      } catch (err: unknown) {
        if (err instanceof SolveTiuHttpError) {
          return Response.json({ error: err.message }, { status: err.status });
        }
        const message =
          err instanceof Error ? err.message : 'Gagal menganalisis soal TIU.';
        return Response.json({ error: message }, { status: 500 });
      }
    }

    return env.ASSETS.fetch(request);
  },
};
