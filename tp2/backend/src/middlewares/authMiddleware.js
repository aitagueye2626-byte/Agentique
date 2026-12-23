import { verifierSession } from '../services/authService.js';
import { ErreurMetier } from '../utils/errors.js';

function extraireToken(req) {
  const authHeader = req.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }

  const cookieHeader = req.get('cookie');
  if (cookieHeader) {
    for (const part of cookieHeader.split(';')) {
      const [name, ...rest] = part.trim().split('=');
      if (name === 'auth_token') {
        return decodeURIComponent(rest.join('='));
      }
    }
  }

  return null;
}

// RM-08 : 401 Unauthorized systématiquement vérifié avant toute règle RBAC (403)
export function requireAuth(req, _res, next) {
  const token = extraireToken(req);
  if (!token) {
    return next(new ErreurMetier(401, 'Authentification requise (jeton manquant).'));
  }

  try {
    const { claims, utilisatrice } = verifierSession(token);
    req.user = utilisatrice;
    req.tokenJti = claims.jti;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireRole(...rolesAutorises) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ErreurMetier(401, 'Authentification requise.'));
    }
    if (!rolesAutorises.includes(req.user.role)) {
      return next(new ErreurMetier(403, 'Accès interdit pour votre rôle.'));
    }
    next();
  };
}
