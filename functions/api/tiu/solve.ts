import { SolveTiuHttpError, solveTiuProblem, type SolveTiuPayload } from '../../../shared/tiuSolver';

interface PagesContext {
  request: Request;
  env: {
    GEMINI_API_KEY?: string;
  };
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const body = (await context.request.json().catch(() => ({}))) as SolveTiuPayload;
    const solution = await solveTiuProblem(body, context.env.GEMINI_API_KEY);
    return Response.json({ solution });
  } catch (err: unknown) {
    if (err instanceof SolveTiuHttpError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : 'Gagal menganalisis soal TIU.';
    return Response.json({ error: message }, { status: 500 });
  }
}
