# Runbook d'exploitation & Plan de Rollback (TP2)

## 1. Prérequis de déploiement
- Générer un secret JWT robuste hors Git :
  ```bash
  openssl rand -hex 32
  ```
- Copier `tp2/backend/.env.example` vers `tp2/backend/.env` et renseigner `JWT_SECRET`.
- Vérifier que les tests passent (`cd tp2/backend && npm test`) et que le build frontend est vert (`cd tp2/frontend && npm run build`).

## 2. Vérification post-déploiement (Smoke Tests)
1. `GET http://localhost:3001/api/health` → `200 {"status":"ok","sprint":2}`.
2. `GET http://localhost:3001/api/epargnes` sans jeton → `401`.
3. `POST http://localhost:3001/api/auth/login` avec un compte actif → `200` + jeton JWT.

## 3. Procédure de Rollback en cas d'incident
1. Identifier le dernier commit stable : `git log --oneline -n 10`.
2. Revenir à l'image ou au commit précédent sans réécrire l'historique partagé :
   ```bash
   git revert <commit_fautif> --no-edit
   # ou redémarrage du conteneur précédent :
   docker compose -f tp2/docker-compose.yml down
   docker compose -f tp2/docker-compose.yml up -d --build
   ```
3. Invalider immédiatement les sessions compromises par rotation de `JWT_SECRET` dans `.env`, puis redémarrer le service backend.
4. Relancer la suite `node --test` pour confirmer la non-régression `RM-01..RM-08`.
