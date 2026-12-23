import {
  estTokenRevoque,
  revoquerToken,
  sanitizeMembre,
  trouverMembreParId,
  trouverMembreParIdentifiant,
} from '../store/memoryStore.js';
import { verifyPassword } from '../utils/crypto.js';
import { ErreurMetier } from '../utils/errors.js';
import { signToken, verifyToken } from '../utils/jwt.js';

export function connecter({ identifiant, password } = {}) {
  if (typeof identifiant !== 'string' || !identifiant.trim() || typeof password !== 'string' || !password) {
    throw new ErreurMetier(400, 'Identifiant et mot de passe obligatoires.');
  }

  const membre = trouverMembreParIdentifiant(identifiant);
  if (!membre || !verifyPassword(password, membre.passwordHash)) {
    throw new ErreurMetier(401, 'Identifiant ou mot de passe incorrect.');
  }

  if (!membre.active) {
    throw new ErreurMetier(401, 'Compte désactivé. Contactez le bureau.');
  }

  const token = signToken({
    sub: membre.id,
    role: membre.role,
    nom: membre.nom,
  });

  return {
    token,
    utilisatrice: sanitizeMembre(membre),
  };
}

export function deconnecter(jti) {
  revoquerToken(jti);
  return { message: 'Déconnexion effectuée.' };
}

export function verifierSession(token) {
  const claims = verifyToken(token);
  if (!claims || estTokenRevoque(claims.jti)) {
    throw new ErreurMetier(401, 'Session invalide, expirée ou révoquée.');
  }

  const membre = trouverMembreParId(claims.sub);
  if (!membre || !membre.active) {
    throw new ErreurMetier(401, 'Compte inexistant ou désactivé.');
  }

  return {
    claims,
    utilisatrice: sanitizeMembre(membre),
  };
}
