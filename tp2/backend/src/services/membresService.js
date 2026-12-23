import {
  ROLES_VALIDES,
  ajouterAuditStore,
  ajouterMembreStore,
  identifiantExiste,
  listerMembresStore,
  mettreAJourStatutMembreStore,
  nomExiste,
  sanitizeMembre,
  trouverMembreParId,
} from '../store/memoryStore.js';
import { hashPassword } from '../utils/crypto.js';
import { ErreurMetier } from '../utils/errors.js';

const ROLES_BUREAU = new Set(['TRESORIERE', 'PRESIDENTE']);

export function listerMembres(user) {
  if (user.role === 'MEMBRE') {
    return [sanitizeMembre(trouverMembreParId(user.id) ?? user)];
  }
  return listerMembresStore().map(sanitizeMembre);
}

export function creerMembre(actor, donnees = {}) {
  if (!ROLES_BUREAU.has(actor.role)) {
    throw new ErreurMetier(403, 'Gestion des membres réservée au bureau (Trésorière / Présidente).');
  }

  if (!donnees || typeof donnees !== 'object' || Array.isArray(donnees)) {
    throw new ErreurMetier(400, 'Corps de requête invalide.');
  }

  const { nom, identifiant, role, password } = donnees;

  if (typeof nom !== 'string' || !nom.trim()) {
    throw new ErreurMetier(400, 'Le nom complet est obligatoire.');
  }
  if (typeof identifiant !== 'string' || !identifiant.trim()) {
    throw new ErreurMetier(400, 'L’identifiant (email ou téléphone) est obligatoire.');
  }
  if (!ROLES_VALIDES.includes(role)) {
    throw new ErreurMetier(400, `Le rôle doit être parmi : ${ROLES_VALIDES.join(', ')}.`);
  }
  if (typeof password !== 'string' || password.length < 6) {
    throw new ErreurMetier(400, 'Le mot de passe initial doit contenir au moins 6 caractères.');
  }

  if (nomExiste(nom)) {
    throw new ErreurMetier(409, `Une membre nommée "${nom.trim()}" existe déjà.`);
  }
  if (identifiantExiste(identifiant)) {
    throw new ErreurMetier(409, `L’identifiant "${identifiant.trim()}" est déjà utilisé.`);
  }

  const creee = ajouterMembreStore({
    nom,
    identifiant,
    role,
    passwordHash: hashPassword(password),
    active: true,
  });

  ajouterAuditStore({
    date: new Date().toISOString(),
    par: actor.nom,
    action: 'CREATION_MEMBRE',
    pour: creee.nom,
    roleAttribue: creee.role,
  });

  return sanitizeMembre(creee);
}

export function changerStatutMembre(actor, idParam, donnees = {}) {
  if (!ROLES_BUREAU.has(actor.role)) {
    throw new ErreurMetier(403, 'Gestion des membres réservée au bureau.');
  }

  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ErreurMetier(400, 'Identifiant de membre invalide.');
  }

  if (!donnees || typeof donnees.active !== 'boolean') {
    throw new ErreurMetier(400, 'Le champ booléen "active" est obligatoire.');
  }

  const cible = trouverMembreParId(id);
  if (!cible) {
    throw new ErreurMetier(404, 'Membre introuvable.');
  }

  // Q02 : empêcher l'auto-désactivation ou la désactivation du dernier compte bureau actif
  if (donnees.active === false) {
    if (cible.id === actor.id) {
      throw new ErreurMetier(400, 'Vous ne pouvez pas désactiver votre propre compte.');
    }
    if (ROLES_BUREAU.has(cible.role)) {
      const autresBureauActifs = listerMembresStore().filter(
        (m) => m.active && ROLES_BUREAU.has(m.role) && m.id !== cible.id,
      );
      if (autresBureauActifs.length === 0) {
        throw new ErreurMetier(400, 'Impossible de désactiver le dernier compte bureau actif.');
      }
    }
  }

  const maj = mettreAJourStatutMembreStore(id, donnees.active);

  ajouterAuditStore({
    date: new Date().toISOString(),
    par: actor.nom,
    action: donnees.active ? 'ACTIVATION_MEMBRE' : 'DESACTIVATION_MEMBRE',
    pour: maj.nom,
  });

  return sanitizeMembre(maj);
}
