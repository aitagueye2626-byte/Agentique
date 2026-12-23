import {
  FORFAITS_PRESENCE,
  ajouterCotisationAvecAudit,
  listerAuditStore,
  listerCotisationsStore,
  listerMembresStore,
  referenceExiste,
  trouverMembreParNom,
} from '../store/memoryStore.js';
import { ErreurMetier } from '../utils/errors.js';

export const MONTANT_MAX_FCFA = 5_000_000;

const sommer = (liste, champ) => liste.reduce((acc, item) => acc + item[champ], 0);

// RM-04 : une MEMBRE ne consulte que ses propres cotisations
export function listerCotisations(user) {
  const toutes = listerCotisationsStore();
  if (user.role !== 'MEMBRE') return toutes;
  return toutes.filter((c) => c.membre === user.nom);
}

export function enregistrerCotisation(actor, donnees = {}) {
  // RM-02 : seule la TRESORIERE enregistre une cotisation
  if (actor.role !== 'TRESORIERE') {
    throw new ErreurMetier(403, 'Seule la trésorière peut enregistrer une cotisation.');
  }

  if (!donnees || typeof donnees !== 'object' || Array.isArray(donnees)) {
    throw new ErreurMetier(400, 'Corps de requête invalide.');
  }

  // RM-01 : validation des champs obligatoires et du montant
  const { membre, montant, referenceRecu, statutPresence, libelle } = donnees;

  if (typeof membre !== 'string' || !membre.trim()) {
    throw new ErreurMetier(400, 'Le nom de la membre est obligatoire.');
  }

  const membreEnregistree = trouverMembreParNom(membre);
  if (!membreEnregistree) {
    throw new ErreurMetier(400, 'Membre introuvable dans le groupement.');
  }

  // RM-07 (CT-08) : impossible de cotiser pour une membre désactivée
  if (!membreEnregistree.active) {
    throw new ErreurMetier(400, `Impossible d'enregistrer une cotisation : la membre ${membreEnregistree.nom} est désactivée.`);
  }

  if (typeof montant !== 'number' || !Number.isInteger(montant) || montant <= 0 || montant > MONTANT_MAX_FCFA) {
    throw new ErreurMetier(400, 'Le montant doit être un entier compris entre 1 et 5 000 000 FCFA.');
  }

  if (typeof referenceRecu !== 'string' || !referenceRecu.trim()) {
    throw new ErreurMetier(400, 'La référence de reçu (referenceRecu) est obligatoire.');
  }

  // RM-06 (CT-01) : statutPresence obligatoire + calcul forfait EXCLUSIVEMENT côté serveur
  if (typeof statutPresence !== 'string' || !Object.hasOwn(FORFAITS_PRESENCE, statutPresence)) {
    throw new ErreurMetier(400, 'Le statut de présence est obligatoire et doit être PRESENT ou ABSENT.');
  }

  const referenceNormalisee = referenceRecu.trim().toUpperCase();

  // RM-03 (CT-03) : anti-doublon sur referenceRecu
  if (referenceExiste(referenceNormalisee)) {
    throw new ErreurMetier(409, `La référence de reçu ${referenceNormalisee} existe déjà.`);
  }

  // Never Trust the Client : tout forfaitPresence/totalEncaisse envoyé par le client est ignoré
  const forfaitPresence = FORFAITS_PRESENCE[statutPresence];
  const totalEncaisse = montant + forfaitPresence;
  const date = new Date().toISOString();
  const libelleNormalise = typeof libelle === 'string' && libelle.trim() ? libelle.trim() : 'Épargne';

  // RM-05 : enregistrement atomique + trace d'audit horodatée et immuable
  return ajouterCotisationAvecAudit(
    {
      membre: membreEnregistree.nom,
      montant,
      statutPresence,
      forfaitPresence,
      totalEncaisse,
      referenceRecu: referenceNormalisee,
      libelle: libelleNormalise,
      date,
    },
    {
      date,
      par: actor.nom,
      action: 'ENREGISTREMENT_COTISATION',
      pour: membreEnregistree.nom,
      montant,
      statutPresence,
      forfaitPresence,
      totalEncaisse,
      referenceRecu: referenceNormalisee,
    },
  );
}

// RM-04 & RM-05 : journal d'audit réservé au bureau
export function lireAudit(user) {
  if (user.role === 'MEMBRE') {
    throw new ErreurMetier(403, "Accès au journal d'audit interdit.");
  }
  return listerAuditStore();
}

// Séparation comptable stricte (RM-06 / CT-02)
export function tableauDeBord(user) {
  const toutes = listerCotisationsStore();
  const visibles = listerCotisations(user);
  const membres = listerMembresStore();

  const soldeGlobal = sommer(toutes, 'montant');
  const cumulForfaitsPresence = sommer(toutes, 'forfaitPresence');
  const totalEncaisseGlobal = sommer(toutes, 'totalEncaisse');

  const resultat = {
    utilisatrice: user,
    soldeGlobal,
    cumulForfaitsPresence,
    totalEncaisseGlobal,
    nombreCotisations: toutes.length,
    nombreMembresActives: membres.filter((m) => m.active).length,
    nombreMembresTotal: membres.length,
  };

  if (user.role === 'MEMBRE') {
    resultat.soldePersonnel = sommer(visibles, 'montant');
    resultat.mesForfaitsPresence = sommer(visibles, 'forfaitPresence');
    resultat.nombreMesCotisations = visibles.length;
  }

  return resultat;
}
