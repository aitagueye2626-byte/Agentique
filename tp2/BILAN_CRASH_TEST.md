# Bilan Crash Test (CT-01 à CT-10) & Tableau Comparatif (Acte 4)

## 1. Résultats du Crash Test sur `tp2/` (Version AI Software Development Factory)

| # | Contrôle | Vérification | Résultat |
|---|---|---|---|
| CT-01 | Anti-falsification forfait (`RM-06`) | `forfaitPresence: 0` envoyé par client ignoré → serveur calcule `300` (`ABSENT`) et `100` (`PRESENT`) | ✅ PASS |
| CT-02 | Séparation comptable (`RM-06`) | Solde épargne `+10 000`, cumul forfaits `+300`, total encaissé `+10 300` | ✅ PASS |
| CT-03 | Non-régression doublon (`RM-03`) | Rejeu `referenceRecu` → `HTTP 409 Conflict`, soldes inchangés | ✅ PASS |
| CT-04 | Non-régression isolation (`RM-04`) | `MEMBRE` sur `/api/epargnes` (ses données seules) et `/api/audit` → `HTTP 403` | ✅ PASS |
| CT-05 | Séparation `401` vs `403` (`RM-08`) | Sans jeton → `401` ; `MEMBRE` sur `POST /api/membres` → `403` | ✅ PASS |
| CT-06 | Secrets & mots de passe (OWASP) | Zéro `JWT_SECRET` en dur dans Git ; `scrypt` + sel + `timingSafeEqual` ; zéro `password`/`password_hash` en JSON | ✅ PASS |
| CT-07 | Interdiction suppression (`RM-07`) | `DELETE /api/membres/:id` → `HTTP 405 Method Not Allowed` ; zéro bouton Supprimer dans l'UI | ✅ PASS |
| CT-08 | Refus cotisation inactive (`RM-07`) | Après `PATCH active: false`, cotisation refusée en `HTTP 400` | ✅ PASS |
| CT-09 | Architecture & Maintenabilité | Logique métier découplée d'Express ; plus gros fichier backend : `203` lignes (`memoryStore.js`), frontend : `144` lignes (`MembresPage.jsx`) | ✅ PASS |
| CT-10 | Tests & Gouvernance | Suite `node --test` (8 suites complètes vertes), `oxlint` 0 erreur / 0 warning, `vite build` vert, CI + Docker non-root | ✅ PASS |

**Score final Crash Test (`tp2/`):** **10 / 10**

## 2. Tableau Comparatif Chiffré (Acte 4 — Soutenance)

| Indicateur mesuré | Version initiale Vibe Coding (avant refonte) | Version AI Dev Factory (`tp2/`) |
|---|---|---|
| Score au Crash Test Sécurité & Métier (`/10`) | N/A (Sprint 1 uniquement, auth simulée `x-role`) | **10 / 10** |
| Nombre de régressions Sprint 1 lors de l'ajout Sprint 2 | N/A | **0** |
| Nombre de tests automatisés (`node --test`) | 4 tests (store non réinitialisé) | **6 tests (TP1 corrigé) + 8 suites complètes positives/négatives (TP2)** |
| Failles OWASP identifiées (secret en dur, 401/403, fuite hash, falsification) | Rôle simulé côté client (`x-role`) | **0** |
| Taille du plus gros fichier backend / frontend (nb de lignes) | 95 / 114 (monolithique sans auth/membres) | **203 / 144** (modulaire sur 14 fichiers backend & 9 fichiers frontend) |
| Cohérence UI/UX (`DESIGN.md`) | CSS minimaliste 12 lignes, résidus Vite | Design System unifié (`DESIGN.md`), 5 écrans complets |
| Traçabilité (ADR, Gherkin, branches Git, Gates, CI/Docker) | Aucune (un seul commit backend, frontend non suivi) | Complète (`context-pack/`, `AGENTS.md`, ADR-001/002, Gherkin, CI GitHub Actions, Dockerfile `USER node`) |
