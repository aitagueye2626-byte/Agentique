import express from 'express';
import cors from 'cors';
import { apiRouter } from './routes/apiRoutes.js';

export const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', sprint: 1 });
});

app.use('/api', apiRouter);

// Gestion centralisée des erreurs (SyntaxError JSON -> 400, ErreurMetier -> status)
app.use((err, _req, res, _next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ erreur: 'JSON malformé.' });
  }
  const status = err.status ?? 500;
  res.status(status).json({
    erreur: status === 500 ? 'Erreur serveur.' : err.message,
  });
});
