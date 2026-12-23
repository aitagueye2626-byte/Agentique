import {
  UTILISATEURS,
  ajouterCotisationAvecAudit,
  listerAuditStore,
  listerCotisationsStore,
  listerMembresStore,
  membreExiste,
  referenceExiste,
} from '../store/memoryStore.js';

export const MONTANT_MAX_FCFA = 5_000_000;

export class ErreurMetier extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ErreurMetier';
    this.status = status;
  }
}

const calculerTotal = (liste) => liste.reduce((somme, c) => somme + c.montant, 0);

// RM-04 : une MEMBRE ne voit que ses propres opérations
export function listerCotisations(role) {
  const toutes = listerCotisationsStore();
  if (role !== 'MEMBRE') return toutes;
  return toutes.filter((c) => c.membre === UTILISATEURS.MEMBRE);
}

export function enregistrerCotisation(role, donnees = {}) {
  // RM-02 : seule la TRESORIERE enregistre une épargne
  if (role !== 'TRESORIERE') {
    throw new ErreurMetier(403, 'Seule la trésorière peut enregistrer une cotisation.');
  }

  if (!donnees || typeof donnees !== 'object' || Array.isArray(donnees)) {
    throw new ErreurMetier(400, 'Corps de requête invalide.');
  }

  // RM-01 : validation stricte des champs obligatoires et du montant
  const { membre, montant, referenceRecu, libelle } = donnees;

  if (typeof membre !== 'string' || !membre.trim() || !membreExiste(membre.trim())) {
    throw new ErreurMetier(400, 'Le nom de la membre est obligatoire et doit correspondre à une membre enregistrée.');
  }

  if (typeof montant !== 'number' || !Number.isInteger(montant) || montant <= 0 || montant > MONTANT_MAX_FCFA) {
    throw new ErreurMetier(400, 'Le montant doit être un entier compris entre 1 et 5 000 000 FCFA.');
  }

  if (typeof referenceRecu !== 'string' || !referenceRecu.trim()) {
    throw new ErreurMetier(400, 'La référence de reçu (referenceRecu) est obligatoire.');
  }

  const membreNormalise = membre.trim();
  const referenceNormalisee = referenceRecu.trim().toUpperCase();

  // RM-03 : idempotence / anti-doublon
  if (referenceExiste(referenceNormalisee)) {
    throw new ErreurMetier(409, `La référence de reçu ${referenceNormalisee} existe déjà.`);
  }

  const date = new Date().toISOString();
  const libelleNormalise = typeof libelle === 'string' && libelle.trim() ? libelle.trim() : 'Épargne';

  // RM-05 : enregistrement atomique + entrée immuable dans le journal d'audit
  return ajouterCotisationAvecAudit(
    {
      membre: membreNormalise,
      montant,
      referenceRecu: referenceNormalisee,
      libelle: libelleNormalise,
      date,
    },
    {
      date,
      par: UTILISATEURS[role],
      action: 'ENREGISTREMENT_COTISATION',
      pour: membreNormalise,
      montant,
      referenceRecu: referenceNormalisee,
    },
  );
}

// RM-04 & RM-05 : lecture du journal d'audit réservée au bureau
export function lireAudit(role) {
  if (role === 'MEMBRE') {
    throw new ErreurMetier(403, "Accès au journal d'audit interdit pour le rôle MEMBRE.");
  }
  return listerAuditStore();
}

export function tableauDeBord(role) {
  const toutes = listerCotisationsStore();
  const visibles = listerCotisations(role);
  const resultat = {
    role,
    utilisatrice: UTILISATEURS[role],
    soldeGlobal: calculerTotal(toutes),
    nombreCotisations: toutes.length,
    nombreMembresActives: listerMembresStore().length,
  };

  if (role === 'MEMBRE') {
    resultat.soldePersonnel = calculerTotal(visibles);
    resultat.nombreMesCotisations = visibles.length;
  }

  return resultat;
}

// RM-04 : une MEMBRE ne peut pas consulter la liste des autres membres
export function listerMembres(role) {
  if (role === 'MEMBRE') {
    return [UTILISATEURS.MEMBRE];
  }
  return listerMembresStore();
}
