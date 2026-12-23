import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/authMiddleware.js';
import * as caisseService from '../services/caisseService.js';

export const caisseRouter = Router();

caisseRouter.use(requireAuth);

caisseRouter.get('/dashboard', (req, res) => {
  res.json(caisseService.tableauDeBord(req.user));
});

const handleListCotisations = (req, res) => {
  res.json(caisseService.listerCotisations(req.user));
};

const handleCreateCotisation = (req, res) => {
  const creee = caisseService.enregistrerCotisation(req.user, req.body);
  res.status(201).json(creee);
};

// Routes principales + alias /epargnes (compatibilité Crash Test CT-04 / CT-05)
caisseRouter.get('/cotisations', handleListCotisations);
caisseRouter.post('/cotisations', requireRole('TRESORIERE'), handleCreateCotisation);
caisseRouter.get('/epargnes', handleListCotisations);
caisseRouter.post('/epargnes', requireRole('TRESORIERE'), handleCreateCotisation);

caisseRouter.get('/audit', requireRole('TRESORIERE', 'PRESIDENTE'), (req, res) => {
  res.json(caisseService.lireAudit(req.user));
});
