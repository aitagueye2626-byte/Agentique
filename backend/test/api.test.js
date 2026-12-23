import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/app.js';

let serveur, base;
before(() => new Promise((ok) => {
  serveur = app.listen(0, () => {
    base = `http://localhost:${serveur.address().port}/api`;
    ok();
  });
}));
after(() => serveur.close());

const poster = (role, corps) => fetch(`${base}/cotisations`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-role': role },
  body: JSON.stringify(corps),
});
const valide = { membre: 'Awa Diallo', montant: 5000, referenceRecu: 'REC-TEST-1' };

test('création puis doublon', async () => {
  assert.equal((await poster('TRESORIERE', valide)).status, 201);
  assert.equal((await poster('TRESORIERE', valide)).status, 409);
});

test('montant invalide', async () => {
  for (const montant of [0, -5, 10.5, '100', 5_000_001]) {
    assert.equal((await poster('TRESORIERE', { ...valide, montant })).status, 400);
  }
});

test('rôle interdit', async () => {
  assert.equal((await poster('PRESIDENTE', valide)).status, 403);
  assert.equal((await poster('MEMBRE', valide)).status, 403);
});

test('isolation de la membre', async () => {
  const headers = { 'x-role': 'MEMBRE' };
  const liste = await (await fetch(`${base}/cotisations`, { headers })).json();
  assert.ok(liste.every((c) => c.membre === 'Awa Diallo'));
  assert.equal((await fetch(`${base}/audit`, { headers })).status, 403);
});
