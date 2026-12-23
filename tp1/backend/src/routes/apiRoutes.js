import { Router } from 'express';
import { UTILISATEURS } from '../store/memoryStore.js';
import * as caisseService from '../services/caisseService.js';

export const apiRouter = Router();

// Middleware de rôle simulé (Sprint 1) via l'en-tête x-role
apiRouter.use((req, res, next) => {
  const role = req.get('x-role');
  if (!role || !Object.hasOwn(UTILISATEURS, role)) {
    return res.status(403).json({ erreur: 'Rôle absent ou inconnu.' });
  }
  req.role = role;
  next();
});

apiRouter.get('/dashboard', (req, res) => {
  res.json(caisseService.tableauDeBord(req.role));
});

apiRouter.get('/membres', (req, res) => {
  res.json(caisseService.listerMembres(req.role));
});

apiRouter.get('/cotisations', (req, res) => {
  res.json(caisseService.listerCotisations(req.role));
});

apiRouter.post('/cotisations', (req, res) => {
  const creee = caisseService.enregistrerCotisation(req.role, req.body);
  res.status(201).json(creee);
});

apiRouter.get('/audit', (req, res) => {
  res.json(caisseService.lireAudit(req.role));
});
