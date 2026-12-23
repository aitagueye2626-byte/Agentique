import { Router } from 'express';
import { requireAuth, requireRole } from '../middlewares/authMiddleware.js';
import * as membresService from '../services/membresService.js';

export const membresRouter = Router();

membresRouter.use(requireAuth);

membresRouter.get('/', (req, res) => {
  res.json(membresService.listerMembres(req.user));
});

membresRouter.post('/', requireRole('TRESORIERE', 'PRESIDENTE'), (req, res) => {
  const creee = membresService.creerMembre(req.user, req.body);
  res.status(201).json(creee);
});

membresRouter.patch('/:id/statut', requireRole('TRESORIERE', 'PRESIDENTE'), (req, res) => {
  const maj = membresService.changerStatutMembre(req.user, req.params.id, req.body);
  res.status(200).json(maj);
});

// RM-07 (CT-07) : interdiction absolue de suppression physique pour préserver l'intégrité comptable
membresRouter.delete('/:id', requireRole('TRESORIERE', 'PRESIDENTE'), (_req, res) => {
  res
    .status(405)
    .set('Allow', 'GET, POST, PATCH')
    .json({ erreur: 'Suppression physique interdite. Utilisez la désactivation (PATCH /api/membres/:id/statut).' });
});
