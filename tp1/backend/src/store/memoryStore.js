// Store mémoire préparé pour migration PostgreSQL (contrainte UNIQUE(reference_recu))

export const UTILISATEURS = Object.freeze({
  TRESORIERE: 'Mariama Sow',
  PRESIDENTE: 'Aminata Fall',
  MEMBRE: 'Awa Diallo',
});

export const MEMBRES_INITIAUX = Object.freeze([
  'Mariama Sow',
  'Aminata Fall',
  'Awa Diallo',
  'Fatou Ndiaye',
]);

const COTISATIONS_DEMO = Object.freeze([
  { membre: 'Awa Diallo', montant: 10000, referenceRecu: 'REC-2026-001', libelle: 'Épargne mensuelle' },
  { membre: 'Fatou Ndiaye', montant: 15000, referenceRecu: 'REC-2026-002', libelle: 'Épargne mensuelle' },
  { membre: 'Aminata Fall', montant: 20000, referenceRecu: 'REC-2026-003', libelle: 'Épargne volontaire' },
]);

let membres = [];
let cotisations = [];
let audit = [];
let referencesIndex = new Set();

export function resetStore({ withDemoData = true } = {}) {
  membres = [...MEMBRES_INITIAUX];
  cotisations = [];
  audit = [];
  referencesIndex = new Set();

  if (withDemoData) {
    for (const demo of COTISATIONS_DEMO) {
      const date = new Date().toISOString();
      ajouterCotisationAvecAudit(
        {
          membre: demo.membre,
          montant: demo.montant,
          referenceRecu: demo.referenceRecu,
          libelle: demo.libelle,
          date,
        },
        {
          date,
          par: UTILISATEURS.TRESORIERE,
          action: 'ENREGISTREMENT_COTISATION',
          pour: demo.membre,
          montant: demo.montant,
          referenceRecu: demo.referenceRecu,
        },
      );
    }
  }
}

export function listerMembresStore() {
  return [...membres];
}

export function membreExiste(nom) {
  return membres.includes(nom);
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

  const entreeAudit = Object.freeze({
    id: audit.length + 1,
    ...auditData,
  });

  referencesIndex.add(cotisation.referenceRecu);
  cotisations.push(cotisation);
  audit.push(entreeAudit);

  return cotisation;
}

// Initialisation au démarrage
resetStore({ withDemoData: true });
