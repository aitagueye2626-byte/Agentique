import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';

// Secret éphémère généré en mémoire pour la session de test (zéro secret en dur)
process.env.JWT_SECRET = randomBytes(32).toString('hex');

const { app } = await import('../src/app.js');
const { resetStore } = await import('../src/store/memoryStore.js');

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

async function login(identifiant, password = 'Demo2026!') {
  const res = await fetch(`${base}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ identifiant, password }),
  });
  const body = await res.json();
  return { status: res.status, body };
}

function authHeaders(token) {
  return {
    'content-type': 'application/json',
    ...(token ? { authorization: `Bearer ${token}` } : {}),
  };
}

test('CT-01 & CT-02 (RM-06) : anti-falsification du forfait serveur (ABSENT=300, PRESENT=100) et séparation comptable', async () => {
  const { body: tres } = await login('mariama@femmes-espoir.sn');
  const { body: awa } = await login('awa@femmes-espoir.sn');

  const dashAvantAwa = await (await fetch(`${base}/dashboard`, { headers: authHeaders(awa.token) })).json();
  const dashAvantGlobal = await (await fetch(`${base}/dashboard`, { headers: authHeaders(tres.token) })).json();

  // Tentative de falsification client avec forfaitPresence: 0 et totalEncaisse: 10000
  const resAbsent = await fetch(`${base}/cotisations`, {
    method: 'POST',
    headers: authHeaders(tres.token),
    body: JSON.stringify({
      membre: 'Awa Diallo',
      montant: 10000,
      referenceRecu: 'CT-001',
      statutPresence: 'ABSENT',
      forfaitPresence: 0,
      totalEncaisse: 10000,
    }),
  });

  assert.equal(resAbsent.status, 201);
  const cotAbsent = await resAbsent.json();
  assert.equal(cotAbsent.forfaitPresence, 300);
  assert.equal(cotAbsent.totalEncaisse, 10300);

  // CT-02 : le solde d'épargne augmente de 10 000 (pas 10 300), et le cumul forfaits de 300
  const dashApresAwa = await (await fetch(`${base}/dashboard`, { headers: authHeaders(awa.token) })).json();
  const dashApresGlobal = await (await fetch(`${base}/dashboard`, { headers: authHeaders(tres.token) })).json();

  assert.equal(dashApresAwa.soldePersonnel, dashAvantAwa.soldePersonnel + 10000);
  assert.equal(dashApresGlobal.soldeGlobal, dashAvantGlobal.soldeGlobal + 10000);
  assert.equal(dashApresGlobal.cumulForfaitsPresence, dashAvantGlobal.cumulForfaitsPresence + 300);
  assert.equal(dashApresGlobal.totalEncaisseGlobal, dashAvantGlobal.totalEncaisseGlobal + 10300);

  // Cas PRESENT -> +100 FCFA
  const resPresent = await fetch(`${base}/cotisations`, {
    method: 'POST',
    headers: authHeaders(tres.token),
    body: JSON.stringify({
      membre: 'Awa Diallo',
      montant: 10000,
      referenceRecu: 'CT-002',
      statutPresence: 'PRESENT',
      forfaitPresence: 9999,
    }),
  });
  assert.equal(resPresent.status, 201);
  const cotPresent = await resPresent.json();
  assert.equal(cotPresent.forfaitPresence, 100);
  assert.equal(cotPresent.totalEncaisse, 10100);

  // Statut présence manquant ou invalide -> 400
  for (const statutInvalide of [undefined, '', 'EXCUSE']) {
    const resBad = await fetch(`${base}/cotisations`, {
      method: 'POST',
      headers: authHeaders(tres.token),
      body: JSON.stringify({
        membre: 'Awa Diallo',
        montant: 5000,
        referenceRecu: `CT-BAD-${String(statutInvalide)}`,
        statutPresence: statutInvalide,
      }),
    });
    assert.equal(resBad.status, 400);
  }
});

test('CT-03 (RM-03) : non-régression doublon referenceRecu -> HTTP 409 sans modifier le solde', async () => {
  const { body: tres } = await login('mariama@femmes-espoir.sn');
  const payload = {
    membre: 'Awa Diallo',
    montant: 10000,
    referenceRecu: 'CT-001',
    statutPresence: 'ABSENT',
  };

  assert.equal(
    (await fetch(`${base}/cotisations`, { method: 'POST', headers: authHeaders(tres.token), body: JSON.stringify(payload) })).status,
    201,
  );
  const dashAvant = await (await fetch(`${base}/dashboard`, { headers: authHeaders(tres.token) })).json();

  const resDup = await fetch(`${base}/cotisations`, {
    method: 'POST',
    headers: authHeaders(tres.token),
    body: JSON.stringify({ ...payload, referenceRecu: 'ct-001' }),
  });
  assert.equal(resDup.status, 409);

  const dashApres = await (await fetch(`${base}/dashboard`, { headers: authHeaders(tres.token) })).json();
  assert.equal(dashApres.soldeGlobal, dashAvant.soldeGlobal);
  assert.equal(dashApres.cumulForfaitsPresence, dashAvant.cumulForfaitsPresence);
});

test('CT-04 (RM-04) : isolation stricte MEMBRE sur /api/epargnes, /api/cotisations et /api/audit (403)', async () => {
  const { body: awa } = await login('awa@femmes-espoir.sn');

  const resEpargnes = await fetch(`${base}/epargnes`, { headers: authHeaders(awa.token) });
  assert.equal(resEpargnes.status, 200);
  const liste = await resEpargnes.json();
  assert.ok(liste.length > 0);
  assert.ok(liste.every((c) => c.membre === 'Awa Diallo'));

  const resAudit = await fetch(`${base}/audit`, { headers: authHeaders(awa.token) });
  assert.equal(resAudit.status, 403);
});

test('CT-05 (RM-08 & RM-02 & RM-07) : séparation stricte 401 (sans jeton) vs 403 (rôle interdit)', async () => {
  // 1) Sans jeton -> 401
  assert.equal((await fetch(`${base}/epargnes`)).status, 401);
  assert.equal((await fetch(`${base}/cotisations`)).status, 401);
  assert.equal((await fetch(`${base}/membres`)).status, 401);
  assert.equal((await fetch(`${base}/auth/me`)).status, 401);

  // Jeton forgé -> 401
  assert.equal((await fetch(`${base}/epargnes`, { headers: authHeaders('faux.jeton.invalide') })).status, 401);

  // 2) Avec jeton MEMBRE sur POST /api/membres -> 403
  const { body: awa } = await login('awa@femmes-espoir.sn');
  const resCreateMembre = await fetch(`${base}/membres`, {
    method: 'POST',
    headers: authHeaders(awa.token),
    body: JSON.stringify({ nom: 'Test User', identifiant: 'test@sn', role: 'MEMBRE', password: 'Password123' }),
  });
  assert.equal(resCreateMembre.status, 403);

  // Présidente ne peut pas enregistrer une cotisation -> 403 (RM-02)
  const { body: pres } = await login('aminata@femmes-espoir.sn');
  const resCotPres = await fetch(`${base}/cotisations`, {
    method: 'POST',
    headers: authHeaders(pres.token),
    body: JSON.stringify({ membre: 'Awa Diallo', montant: 5000, referenceRecu: 'REC-PRES-1', statutPresence: 'PRESENT' }),
  });
  assert.equal(resCotPres.status, 403);
});

test('CT-06 (RM-08 OWASP) : aucune fuite de password ou password_hash + logout révoque le jeton', async () => {
  const { status, body: tres } = await login('mariama@femmes-espoir.sn');
  assert.equal(status, 200);
  assert.ok(tres.token);

  const meRes = await fetch(`${base}/auth/me`, { headers: authHeaders(tres.token) });
  assert.equal(meRes.status, 200);
  const meText = await meRes.text();
  assert.equal(meText.includes('password'), false);

  const membresRes = await fetch(`${base}/membres`, { headers: authHeaders(tres.token) });
  assert.equal(membresRes.status, 200);
  const membresText = await membresRes.text();
  assert.equal(membresText.includes('password'), false);

  // Mauvais mot de passe -> 401
  const badLogin = await login('mariama@femmes-espoir.sn', 'mauvais-mot-de-passe');
  assert.equal(badLogin.status, 401);

  // Logout -> jeton révoqué -> 401 sur /me
  const logoutRes = await fetch(`${base}/auth/logout`, { method: 'POST', headers: authHeaders(tres.token) });
  assert.equal(logoutRes.status, 200);
  assert.equal((await fetch(`${base}/auth/me`, { headers: authHeaders(tres.token) })).status, 401);
});

test('CT-07 (RM-07) : interdiction absolue de suppression physique DELETE /api/membres/:id -> HTTP 405', async () => {
  const { body: pres } = await login('aminata@femmes-espoir.sn');
  const { body: tres } = await login('mariama@femmes-espoir.sn');

  const resPres = await fetch(`${base}/membres/3`, { method: 'DELETE', headers: authHeaders(pres.token) });
  assert.equal(resPres.status, 405);

  const resTres = await fetch(`${base}/membres/4`, { method: 'DELETE', headers: authHeaders(tres.token) });
  assert.equal(resTres.status, 405);
});

test('CT-08 (RM-07) : création membre (unicité nom 409), désactivation et refus cotisation membre inactive (400)', async () => {
  const { body: pres } = await login('aminata@femmes-espoir.sn');
  const { body: tres } = await login('mariama@femmes-espoir.sn');

  // Création d'une nouvelle membre
  const resCreate = await fetch(`${base}/membres`, {
    method: 'POST',
    headers: authHeaders(pres.token),
    body: JSON.stringify({
      nom: 'Khadija Diop',
      identifiant: 'khadija@femmes-espoir.sn',
      role: 'MEMBRE',
      password: 'Password123',
    }),
  });
  assert.equal(resCreate.status, 201);
  const khadija = await resCreate.json();
  assert.equal(khadija.active, true);
  assert.equal('passwordHash' in khadija, false);

  // Doublon de nom insensible à la casse -> 409
  const resDupNom = await fetch(`${base}/membres`, {
    method: 'POST',
    headers: authHeaders(pres.token),
    body: JSON.stringify({
      nom: 'khadija diop',
      identifiant: 'autre@femmes-espoir.sn',
      role: 'MEMBRE',
      password: 'Password123',
    }),
  });
  assert.equal(resDupNom.status, 409);

  // Désactivation de Khadija
  const resDesact = await fetch(`${base}/membres/${khadija.id}/statut`, {
    method: 'PATCH',
    headers: authHeaders(pres.token),
    body: JSON.stringify({ active: false }),
  });
  assert.equal(resDesact.status, 200);
  assert.equal((await resDesact.json()).active, false);

  // Connexion impossible pour une membre désactivée -> 401
  const loginDesact = await login('khadija@femmes-espoir.sn', 'Password123');
  assert.equal(loginDesact.status, 401);

  // Cotisation refusée pour membre désactivée -> 400 (CT-08)
  const resCotInactive = await fetch(`${base}/cotisations`, {
    method: 'POST',
    headers: authHeaders(tres.token),
    body: JSON.stringify({
      membre: 'Khadija Diop',
      montant: 5000,
      referenceRecu: 'REC-INACTIVE-1',
      statutPresence: 'PRESENT',
    }),
  });
  assert.equal(resCotInactive.status, 400);

  // Auto-désactivation refusée -> 400 (Q02)
  const resSelf = await fetch(`${base}/membres/${pres.utilisatrice.id}/statut`, {
    method: 'PATCH',
    headers: authHeaders(pres.token),
    body: JSON.stringify({ active: false }),
  });
  assert.equal(resSelf.status, 400);
});

test('RM-01 & RM-05 : montants invalides (400) et traçabilité complète du forfait dans l’audit', async () => {
  const { body: tres } = await login('mariama@femmes-espoir.sn');

  for (const montant of [0, -100, 12.5, '5000', 5_000_001]) {
    const res = await fetch(`${base}/cotisations`, {
      method: 'POST',
      headers: authHeaders(tres.token),
      body: JSON.stringify({
        membre: 'Awa Diallo',
        montant,
        referenceRecu: `REC-INV-${String(montant)}`,
        statutPresence: 'PRESENT',
      }),
    });
    assert.equal(res.status, 400);
  }

  await fetch(`${base}/cotisations`, {
    method: 'POST',
    headers: authHeaders(tres.token),
    body: JSON.stringify({
      membre: 'Awa Diallo',
      montant: 8000,
      referenceRecu: 'REC-AUDIT-1',
      statutPresence: 'ABSENT',
    }),
  });

  const audit = await (await fetch(`${base}/audit`, { headers: authHeaders(tres.token) })).json();
  const derniere = audit.at(-1);
  assert.equal(derniere.action, 'ENREGISTREMENT_COTISATION');
  assert.equal(derniere.montant, 8000);
  assert.equal(derniere.statutPresence, 'ABSENT');
  assert.equal(derniere.forfaitPresence, 300);
  assert.equal(derniere.totalEncaisse, 8300);
  assert.equal(derniere.referenceRecu, 'REC-AUDIT-1');
});
