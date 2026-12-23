import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/app.js';
import { resetStore } from '../src/store/memoryStore.js';

let serveur;
let base;

before(
  () =>
    new Promise((resolve) => {
      serveur = app.listen(0, () => {
        base = `http://localhost:${serveur.address().port}/api`;
        resolve();
      });
    }),
);

after(() => serveur.close());

beforeEach(() => {
  resetStore({ withDemoData: true });
});

const posterCotisation = (role, corps) =>
  fetch(`${base}/cotisations`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(role ? { 'x-role': role } : {}),
    },
    body: JSON.stringify(corps),
  });

const payloadValide = {
  membre: 'Awa Diallo',
  montant: 5000,
  referenceRecu: 'REC-TEST-001',
  libelle: 'Épargne test',
};

test('RM-01 & RM-03 : création valide (201) puis rejet du doublon (409) sans double crédit', async () => {
  const avant = await (await fetch(`${base}/dashboard`, { headers: { 'x-role': 'TRESORIERE' } })).json();

  const res1 = await posterCotisation('TRESORIERE', payloadValide);
  assert.equal(res1.status, 201);
  const creee = await res1.json();
  assert.equal(creee.montant, 5000);
  assert.equal(creee.referenceRecu, 'REC-TEST-001');

  // Rejeu insensible à la casse
  const res2 = await posterCotisation('TRESORIERE', { ...payloadValide, referenceRecu: 'rec-test-001' });
  assert.equal(res2.status, 409);

  const apres = await (await fetch(`${base}/dashboard`, { headers: { 'x-role': 'TRESORIERE' } })).json();
  assert.equal(apres.soldeGlobal, avant.soldeGlobal + 5000);
});

test('RM-01 : montant invalide rejeté avec HTTP 400', async () => {
  for (const montant of [0, -500, 10.5, '1000', null, 5_000_001]) {
    const res = await posterCotisation('TRESORIERE', { ...payloadValide, montant });
    assert.equal(res.status, 400, `montant ${String(montant)} doit renvoyer 400`);
  }
});

test('RM-01 : membre ou referenceRecu manquant/invalide rejeté avec HTTP 400', async () => {
  const casInvalides = [
    { ...payloadValide, membre: '' },
    { ...payloadValide, membre: 'Inconnue' },
    { ...payloadValide, referenceRecu: '' },
    { ...payloadValide, referenceRecu: '   ' },
    { montant: 5000 },
  ];
  for (const cas of casInvalides) {
    const res = await posterCotisation('TRESORIERE', cas);
    assert.equal(res.status, 400);
  }
});

test('RM-02 : seule la TRESORIERE peut enregistrer une cotisation (403 sinon)', async () => {
  assert.equal((await posterCotisation('PRESIDENTE', payloadValide)).status, 403);
  assert.equal((await posterCotisation('MEMBRE', payloadValide)).status, 403);
  assert.equal((await posterCotisation(null, payloadValide)).status, 403);
  assert.equal((await posterCotisation('INCONNU', payloadValide)).status, 403);
});

test('RM-04 : isolation stricte de la MEMBRE sur cotisations, membres, dashboard et audit', async () => {
  const headers = { 'x-role': 'MEMBRE' };

  const cotisations = await (await fetch(`${base}/cotisations`, { headers })).json();
  assert.ok(cotisations.length > 0);
  assert.ok(cotisations.every((c) => c.membre === 'Awa Diallo'));

  const membres = await (await fetch(`${base}/membres`, { headers })).json();
  assert.deepEqual(membres, ['Awa Diallo']);

  const dashboard = await (await fetch(`${base}/dashboard`, { headers })).json();
  assert.equal(dashboard.soldePersonnel, 10000);
  assert.equal(dashboard.soldeGlobal, 45000);
  assert.equal(dashboard.nombreMembresActives, 4);

  const resAudit = await fetch(`${base}/audit`, { headers });
  assert.equal(resAudit.status, 403);
});

test('RM-05 : chaque cotisation crée une trace horodatée dans le journal d’audit lisible par le bureau', async () => {
  const res = await posterCotisation('TRESORIERE', payloadValide);
  assert.equal(res.status, 201);

  const resAudit = await fetch(`${base}/audit`, { headers: { 'x-role': 'PRESIDENTE' } });
  assert.equal(resAudit.status, 200);
  const entries = await resAudit.json();
  const derniere = entries.at(-1);

  assert.equal(derniere.par, 'Mariama Sow');
  assert.equal(derniere.action, 'ENREGISTREMENT_COTISATION');
  assert.equal(derniere.pour, 'Awa Diallo');
  assert.equal(derniere.montant, 5000);
  assert.equal(derniere.referenceRecu, 'REC-TEST-001');
  assert.ok(Date.parse(derniere.date));
});
