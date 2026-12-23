import express from 'express';
import cors from 'cors';
import { authRouter } from './routes/authRoutes.js';
import { membresRouter } from './routes/membresRoutes.js';
import { caisseRouter } from './routes/caisseRoutes.js';

export const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
    credentials: true,
  }),
);
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', sprint: 2 });
});

app.use('/api/auth', authRouter);
app.use('/api/membres', membresRouter);
app.use('/api', caisseRouter);

app.use((err, _req, res, _next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ erreur: 'JSON malformé.' });
  }
  const status = err.status ?? 500;
  res.status(status).json({
    erreur: status === 500 ? 'Erreur serveur.' : err.message,
  });
});
