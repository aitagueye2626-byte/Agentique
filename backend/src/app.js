import express from 'express';
import cors from 'cors';
import { utilisateurs } from './store.js';
import * as service from './services.js';

export const app = express();
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// Rôle simulé, envoyé dans l'en-tête x-role
app.use('/api', (req, res, next) => {
  const role = req.get('x-role');
  if (!Object.hasOwn(utilisateurs, role ?? '')) {
    return res.status(403).json({ erreur: 'Rôle absent ou inconnu.' });
  }
  req.role = role;
  next();
});

app.get('/api/dashboard', (req, res) => res.json(service.tableauDeBord(req.role)));
app.get('/api/membres', (req, res) => res.json(service.listerMembres(req.role)));
app.get('/api/cotisations', (req, res) => res.json(service.listerCotisations(req.role)));
app.get('/api/audit', (req, res) => res.json(service.lireAudit(req.role)));
app.post('/api/cotisations', (req, res) =>
  res.status(201).json(service.enregistrerCotisation(req.role, req.body)));

app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  res.status(status).json({ erreur: status === 500 ? 'Erreur serveur.' : err.message });
});
