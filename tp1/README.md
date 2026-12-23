# TP1 — Caisse Sociale « Femmes Espoir » (Sprint 1 / MVP)

Application web de gestion de la Caisse Sociale du groupement **Femmes Espoir** réalisée pour la Partie 1 (Sprint 1 — MVP).

## Stack technique
- **Backend :** Node.js (ES Modules) + Express 5 + store mémoire modulaire (préparé pour PostgreSQL avec contrainte `UNIQUE(reference_recu)`), port `3001`.
- **Frontend :** React 19 + Vite, port `5173`.

## Architecture
- `backend/src/routes/apiRoutes.js` : routes HTTP + middleware de rôle simulé (`x-role`).
- `backend/src/services/caisseService.js` : règles métier `RM-01` à `RM-05`.
- `backend/src/store/memoryStore.js` : persistance mémoire avec index d'unicité `referenceRecu` et données de démo.
- `backend/test/api.test.js` : suite de tests automatisés (`node --test`).
- `frontend/src/` : interface React (Tableau de bord, Formulaire Trésorière, Historique filtré, Journal d'audit).

## Démarrage rapide

### 1. Backend
```bash
cd tp1/backend
npm install
npm test
npm start
```
L'API démarre sur `http://localhost:3001`.

### 2. Frontend
```bash
cd tp1/frontend
npm install
npm run dev
```
L'interface démarre sur `http://localhost:5173`.

## Règles métier couvertes
- **RM-01 :** Validation stricte du montant (entier `1..5 000 000 FCFA`) et des champs obligatoires (`membre`, `referenceRecu`) → `400`.
- **RM-02 :** RBAC — seule `TRESORIERE` enregistre une cotisation (`PRESIDENTE` / `MEMBRE` → `403`).
- **RM-03 :** Idempotence / anti-doublon sur `referenceRecu` (insensible à la casse) → `409`.
- **RM-04 :** Isolation ABAC — `MEMBRE` ne consulte que ses propres cotisations et son solde personnel ; accès refusé à `/api/audit` (`403`).
- **RM-05 :** Journal d'audit horodaté et immuable (`Object.freeze`).
