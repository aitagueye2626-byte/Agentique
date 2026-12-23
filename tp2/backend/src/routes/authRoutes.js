import { Router } from 'express';
import { requireAuth } from '../middlewares/authMiddleware.js';
import * as authService from '../services/authService.js';

export const authRouter = Router();

authRouter.post('/login', (req, res) => {
  const resultat = authService.connecter(req.body);
  res.cookie('auth_token', resultat.token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
  res.status(200).json(resultat);
});

authRouter.post('/logout', requireAuth, (req, res) => {
  const resultat = authService.deconnecter(req.tokenJti);
  res.clearCookie('auth_token');
  res.status(200).json(resultat);
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.status(200).json(req.user);
});
