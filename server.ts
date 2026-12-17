import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  SolveTiuHttpError,
  solveTiuProblem,
  type SolveTiuPayload,
} from './shared/tiuSolver';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function createServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '12mb' }));

  app.post('/api/tiu/solve', async (req, res) => {
    try {
      const body = req.body as SolveTiuPayload;
      const solution = await solveTiuProblem(body, process.env.GEMINI_API_KEY);
      res.json({ solution });
    } catch (err: unknown) {
      if (err instanceof SolveTiuHttpError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      const message =
        err instanceof Error ? err.message : 'Gagal menganalisis soal TIU.';
      res.status(500).json({ error: message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
