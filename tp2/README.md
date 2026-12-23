# TP2 — Caisse Sociale « Femmes Espoir » (Sprint 2 · AI Software Development Factory)

Application complète (Sprint 1 + Sprint 2) couvrant les règles métier et de sécurité **RM-01 à RM-08**, conçue selon l'approche **AI Software Development Factory** (context pack, specs Gherkin, ADR-001/002, Design System `DESIGN.md`, TDD, CI/CD et Docker sécurisé).

## 1. Structure du dossier `tp2/`
- `AGENTS.md` : règles permanentes de gouvernance, sécurité et qualité.
- `context-pack/` :
  - `01-cahier-des-charges.md` (périmètre RM-01..RM-08 + clause OWASP LLM)
  - `02-backlog-us.md` (Epics, US-01..US-11, matrice de traçabilité, arbitrage Gate G1)
  - `03-specs-gherkin.md` (scénarios Gherkin chiffrés positifs/négatifs)
  - `04-architecture-adr.md` (contrats API, Threat Model OWASP, ADR-001 & ADR-002)
  - `DESIGN.md` (Design System des 5 écrans)
- `backend/` : API Express modulaire (`routes/`, `middlewares/`, `services/`, `store/`, `utils/`) + tests `node --test`.
- `frontend/` : Application React + Vite modulaire (`pages/`, `components/`, `services/`).
- `Dockerfile`, `docker-compose.yml`, `RUNBOOK_ROLLBACK.md`, `BILAN_CRASH_TEST.md`.

## 2. Démarrage rapide

### Backend
```bash
cd tp2/backend
cp .env.example .env
# Renseigner JWT_SECRET dans .env (ex: openssl rand -hex 32)
npm install
npm test
npm start
```

### Frontend
```bash
cd tp2/frontend
npm install
npm run lint
npm run dev
```

## 3. Comptes de démonstration (« Mode démo cours »)
Mot de passe initial commun de démonstration : `Demo2026!` (haché au démarrage avec `scrypt` + sel aléatoire).

| Rôle | Nom | Identifiant |
|---|---|---|
| `TRESORIERE` | Mariama Sow | `mariama@femmes-espoir.sn` |
| `PRESIDENTE` | Aminata Fall | `aminata@femmes-espoir.sn` |
| `MEMBRE` | Awa Diallo | `awa@femmes-espoir.sn` |
| `MEMBRE` | Fatou Ndiaye | `fatou@femmes-espoir.sn` |

## 4. Table des Endpoints API
| Méthode | Endpoint | Accès | Statuts |
|---|---|---|---|
| `POST` | `/api/auth/login` | Public | `200`, `400`, `401` |
| `POST` | `/api/auth/logout` | Authentifiée | `200`, `401` |
| `GET` | `/api/auth/me` | Authentifiée | `200`, `401` |
| `GET` | `/api/dashboard` | Authentifiée | `200`, `401` |
| `GET` | `/api/cotisations` (alias `/api/epargnes`) | Authentifiée (isolé si `MEMBRE`) | `200`, `401` |
| `POST` | `/api/cotisations` (alias `/api/epargnes`) | `TRESORIERE` | `201`, `400`, `401`, `403`, `409` |
| `GET` | `/api/audit` | `TRESORIERE`, `PRESIDENTE` | `200`, `401`, `403` |
| `GET` | `/api/membres` | Authentifiée (isolé si `MEMBRE`) | `200`, `401` |
| `POST` | `/api/membres` | `TRESORIERE`, `PRESIDENTE` | `201`, `400`, `401`, `403`, `409` |
| `PATCH` | `/api/membres/:id/statut` | `TRESORIERE`, `PRESIDENTE` | `200`, `400`, `401`, `403`, `404` |
| `DELETE` | `/api/membres/:id` | `TRESORIERE`, `PRESIDENTE` | `405` (`Allow: GET, POST, PATCH`) |
