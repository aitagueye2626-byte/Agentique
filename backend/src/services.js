import { membres, cotisations, audit, utilisateurs } from './store.js';

export class ErreurMetier extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const total = (liste) => liste.reduce((somme, c) => somme + c.montant, 0);

// RM-04 : une MEMBRE ne voit que ses opérations
export function listerCotisations(role) {
  if (role !== 'MEMBRE') return [...cotisations];
  return cotisations.filter((c) => c.membre === utilisateurs.MEMBRE);
}

export function enregistrerCotisation(role, donnees = {}) {
  // RM-02
  if (role !== 'TRESORIERE') {
    throw new ErreurMetier(403, 'Seule la trésorière peut enregistrer une cotisation.');
  }

  // RM-01
  const { membre, montant, referenceRecu, libelle } = donnees;
  if (!membres.includes(membre)) {
    throw new ErreurMetier(400, 'Membre obligatoire et existante.');
  }
  if (!Number.isInteger(montant) || montant <= 0 || montant > 5_000_000) {
    throw new ErreurMetier(400, 'Le montant doit être un entier entre 1 et 5 000 000 FCFA.');
  }
  if (typeof referenceRecu !== 'string' || !referenceRecu.trim()) {
    throw new ErreurMetier(400, 'La référence de reçu est obligatoire.');
  }

  // RM-03
  const reference = referenceRecu.trim().toUpperCase();
  if (cotisations.some((c) => c.referenceRecu === reference)) {
    throw new ErreurMetier(409, `La référence ${reference} existe déjà.`);
  }

  const date = new Date().toISOString();
  const cotisation = Object.freeze({
    id: cotisations.length + 1,
    membre,
    montant,
    referenceRecu: reference,
    libelle: String(libelle ?? '').trim() || 'Épargne',
    date,
  });
  cotisations.push(cotisation);

  // RM-05
  audit.push(Object.freeze({
    date,
    par: utilisateurs[role],
    action: 'ENREGISTREMENT_COTISATION',
    pour: membre,
    montant,
    referenceRecu: reference,
  }));

  return cotisation;
}

export function lireAudit(role) {
  if (role === 'MEMBRE') {
    throw new ErreurMetier(403, "Accès au journal d'audit interdit.");
  }
  return [...audit];
}

export function tableauDeBord(role) {
  const visibles = listerCotisations(role);
  const resultat = {
    utilisatrice: utilisateurs[role],
    soldeGlobal: total(cotisations),
    nombreCotisations: visibles.length,
    nombreMembresActives: new Set(cotisations.map((c) => c.membre)).size,
  };
  if (role === 'MEMBRE') resultat.soldePersonnel = total(visibles);
  return resultat;
}

export function listerMembres(role) {
  return role === 'MEMBRE' ? [utilisateurs.MEMBRE] : [...membres];
}

// Données de démonstration
[
  ['Awa Diallo', 10000, 'REC-2026-001'],
  ['Fatou Ndiaye', 15000, 'REC-2026-002'],
  ['Aminata Fall', 20000, 'REC-2026-003'],
].forEach(([membre, montant, referenceRecu]) =>
  enregistrerCotisation('TRESORIERE', { membre, montant, referenceRecu }));
