import { hashPassword } from '../utils/crypto.js';

export const ROLES_VALIDES = Object.freeze(['TRESORIERE', 'PRESIDENTE', 'MEMBRE']);

export const FORFAITS_PRESENCE = Object.freeze({
  PRESENT: 100,
  ABSENT: 300,
});

const DEMO_MOT_DE_PASSE_COURS = 'Demo2026!';

const MEMBRES_DEMO = Object.freeze([
  { nom: 'Mariama Sow', identifiant: 'mariama@femmes-espoir.sn', role: 'TRESORIERE' },
  { nom: 'Aminata Fall', identifiant: 'aminata@femmes-espoir.sn', role: 'PRESIDENTE' },
  { nom: 'Awa Diallo', identifiant: 'awa@femmes-espoir.sn', role: 'MEMBRE' },
  { nom: 'Fatou Ndiaye', identifiant: 'fatou@femmes-espoir.sn', role: 'MEMBRE' },
]);

const COTISATIONS_DEMO = Object.freeze([
  { membre: 'Awa Diallo', montant: 10000, statutPresence: 'PRESENT', referenceRecu: 'REC-2026-001', libelle: 'Épargne mensuelle' },
  { membre: 'Fatou Ndiaye', montant: 15000, statutPresence: 'ABSENT', referenceRecu: 'REC-2026-002', libelle: 'Épargne mensuelle' },
  { membre: 'Aminata Fall', montant: 20000, statutPresence: 'PRESENT', referenceRecu: 'REC-2026-003', libelle: 'Épargne volontaire' },
]);

let membres = [];
let cotisations = [];
let audit = [];
let referencesIndex = new Set();
let nomsIndex = new Set();
let identifiantsIndex = new Set();
let revokedTokens = new Set();

export function sanitizeMembre(membre) {
  if (!membre) return null;
  return {
    id: membre.id,
    nom: membre.nom,
    identifiant: membre.identifiant,
    role: membre.role,
    active: membre.active,
    createdAt: membre.createdAt,
  };
}

export function resetStore({ withDemoData = true } = {}) {
  membres = [];
  cotisations = [];
  audit = [];
  referencesIndex = new Set();
  nomsIndex = new Set();
  identifiantsIndex = new Set();
  revokedTokens = new Set();

  if (withDemoData) {
    const now = new Date().toISOString();
    for (const demo of MEMBRES_DEMO) {
      ajouterMembreStore({
        nom: demo.nom,
        identifiant: demo.identifiant,
        role: demo.role,
        passwordHash: hashPassword(DEMO_MOT_DE_PASSE_COURS),
        active: true,
        createdAt: now,
      });
    }

    for (const c of COTISATIONS_DEMO) {
      const forfaitPresence = FORFAITS_PRESENCE[c.statutPresence];
      const totalEncaisse = c.montant + forfaitPresence;
      const date = new Date().toISOString();
      ajouterCotisationAvecAudit(
        {
          membre: c.membre,
          montant: c.montant,
          statutPresence: c.statutPresence,
          forfaitPresence,
          totalEncaisse,
          referenceRecu: c.referenceRecu,
          libelle: c.libelle,
          date,
        },
        {
          date,
          par: 'Mariama Sow',
          action: 'ENREGISTREMENT_COTISATION',
          pour: c.membre,
          montant: c.montant,
          statutPresence: c.statutPresence,
          forfaitPresence,
          totalEncaisse,
          referenceRecu: c.referenceRecu,
        },
      );
    }
  }
}

export function listerMembresStore() {
  return membres.map((m) => ({ ...m }));
}

export function trouverMembreParId(id) {
  return membres.find((m) => m.id === id) ?? null;
}

export function trouverMembreParNom(nom) {
  const cle = nom.trim().toLowerCase();
  return membres.find((m) => m.nom.toLowerCase() === cle) ?? null;
}

export function trouverMembreParIdentifiant(identifiant) {
  const cle = identifiant.trim().toLowerCase();
  return membres.find((m) => m.identifiant.toLowerCase() === cle) ?? null;
}

export function nomExiste(nom) {
  return nomsIndex.has(nom.trim().toLowerCase());
}

export function identifiantExiste(identifiant) {
  return identifiantsIndex.has(identifiant.trim().toLowerCase());
}

export function ajouterMembreStore(membreData) {
  const nomCle = membreData.nom.trim().toLowerCase();
  const idCle = membreData.identifiant.trim().toLowerCase();
  if (nomsIndex.has(nomCle) || identifiantsIndex.has(idCle)) {
    const err = new Error('Contrainte UNIQUE violée sur membre.');
    err.code = 'UNIQUE_VIOLATION';
    throw err;
  }

  const record = {
    id: membres.length + 1,
    nom: membreData.nom.trim(),
    identifiant: membreData.identifiant.trim().toLowerCase(),
    role: membreData.role,
    passwordHash: membreData.passwordHash,
    active: membreData.active ?? true,
    createdAt: membreData.createdAt ?? new Date().toISOString(),
  };

  nomsIndex.add(nomCle);
  identifiantsIndex.add(idCle);
  membres.push(record);
  return { ...record };
}

export function mettreAJourStatutMembreStore(id, active) {
  const cible = membres.find((m) => m.id === id);
  if (!cible) return null;
  cible.active = active;
  return { ...cible };
}

export function referenceExiste(referenceRecu) {
  return referencesIndex.has(referenceRecu);
}

export function listerCotisationsStore() {
  return [...cotisations];
}

export function listerAuditStore() {
  return [...audit];
}

export function ajouterAuditStore(auditData) {
  const entree = Object.freeze({
    id: audit.length + 1,
    ...auditData,
  });
  audit.push(entree);
  return entree;
}

export function ajouterCotisationAvecAudit(cotisationData, auditData) {
  if (referencesIndex.has(cotisationData.referenceRecu)) {
    const err = new Error(`Contrainte UNIQUE violée sur reference_recu: ${cotisationData.referenceRecu}`);
    err.code = 'UNIQUE_VIOLATION';
    throw err;
  }

  const cotisation = Object.freeze({
    id: cotisations.length + 1,
    ...cotisationData,
  });

  referencesIndex.add(cotisation.referenceRecu);
  cotisations.push(cotisation);
  ajouterAuditStore(auditData);
  return cotisation;
}

export function revoquerToken(jti) {
  if (jti) revokedTokens.add(jti);
}

export function estTokenRevoque(jti) {
  return Boolean(jti && revokedTokens.has(jti));
}

resetStore({ withDemoData: true });
