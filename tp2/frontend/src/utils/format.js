export const FORFAITS_PREVIEW = {
  PRESENT: 100,
  ABSENT: 300,
};

export const fcfa = (n) => `${Number(n ?? 0).toLocaleString('fr-FR')} FCFA`;

export const quand = (iso) => new Date(iso).toLocaleString('fr-FR');
