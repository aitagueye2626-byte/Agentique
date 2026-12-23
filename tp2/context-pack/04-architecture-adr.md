# Project Context Pack — 04 : Architecture, Contrats API, Threat Model & ADRs

## 1. Architecture Modulaire (Backend)
```
tp2/backend/src/
├── server.js                  # Point d'entrée HTTP (charge .env, vérifie JWT_SECRET)
├── app.js                     # Assemblage Express, CORS, JSON parser, gestionnaire d'erreurs
├── middlewares/
│   └── authMiddleware.js      # requireAuth (401) -> requireRole (403)
├── routes/
│   ├── authRoutes.js          # /api/auth/login, /logout, /me
│   ├── membresRoutes.js       # /api/membres (GET, POST, PATCH /:id/statut, DELETE -> 405)
│   └── caisseRoutes.js        # /api/dashboard, /api/cotisations, /api/epargnes, /api/audit
├── services/
│   ├── authService.js         # Login, Logout (révocation), Me
│   ├── membresService.js      # CRUD sans DELETE, unicité, soft delete, guards bureau
│   └── caisseService.js       # RM-01..RM-06 (calcul serveur 100/300 FCFA, séparation comptable)
├── store/
│   └── memoryStore.js         # Abstraction mémoire prête pour PostgreSQL (index uniques)
└── utils/
    ├── crypto.js              # scrypt + sel aléatoire + timingSafeEqual
    ├── errors.js              # ErreurMetier(status, message)
    └── jwt.js                 # Signature/vérification HS256 via process.env.JWT_SECRET
```

## 2. Contrats API REST
| Méthode | Route | Auth / Rôle | Codes HTTP |
|---|---|---|---|
| `POST` | `/api/auth/login` | Public | `200`, `400`, `401` |
| `POST` | `/api/auth/logout` | Authentifiée | `200`, `401` |
| `GET` | `/api/auth/me` | Authentifiée | `200`, `401` |
| `GET` | `/api/dashboard` | Authentifiée | `200`, `401` |
| `GET` | `/api/cotisations` & `/api/epargnes` | Authentifiée (filtré si `MEMBRE`) | `200`, `401` |
| `POST` | `/api/cotisations` & `/api/epargnes` | `TRESORIERE` | `201`, `400`, `401`, `403`, `409` |
| `GET` | `/api/audit` | `TRESORIERE`, `PRESIDENTE` | `200`, `401`, `403` |
| `GET` | `/api/membres` | Authentifiée (isolé si `MEMBRE`) | `200`, `401` |
| `POST` | `/api/membres` | `TRESORIERE`, `PRESIDENTE` | `201`, `400`, `401`, `403`, `409` |
| `PATCH` | `/api/membres/:id/statut` | `TRESORIERE`, `PRESIDENTE` | `200`, `400`, `401`, `403`, `404` |
| `DELETE` | `/api/membres/:id` | `TRESORIERE`, `PRESIDENTE` | `405` (`401` si non auth, `403` si `MEMBRE`) |

## 3. Threat Model OWASP Top 10
- **A01 Broken Access Control :** contournement RBAC/ABAC ou appel `DELETE /api/membres/:id`. Mitigation : pipeline strict `requireAuth` (`401`) puis `requireRole` (`403`), filtrage ABAC côté service sur `req.user.nom`, route `DELETE` explicitement bloquée en `405`.
- **A02 Cryptographic Failures :** fuite de `JWT_SECRET` dans Git ou stockage de mots de passe faibles. Mitigation : `process.env.JWT_SECRET` obligatoire sans fallback codé en dur, `scrypt` + sel 16 octets + `timingSafeEqual`, DTO `sanitizeMembre` excluant toujours `passwordHash`.
- **A04 Insecure Design :** falsification client du forfait de présence (`forfaitPresence: 0`) ou double encaissement. Mitigation : recalcul serveur pur (`FORFAITS_PRESENCE[statutPresence]`), contrainte d'unicité `referenceRecu`, audit immuable (`Object.freeze`).

## 4. ADR-001 : Monolithe modulaire & Store abstrait compatible PostgreSQL
- **Options comparées :** (A) Script Express monolithique unique vs (B) Monolithe modulaire `routes/services/store` avec contrats de persistance isolés.
- **Décision :** Option B. La logique métier n'importe jamais Express (`req`/`res`), et `memoryStore.js` applique les contraintes d'unicité équivalentes aux index SQL `UNIQUE(reference_recu)`, `UNIQUE(LOWER(nom))`, `UNIQUE(LOWER(identifiant))`.

## 5. ADR-002 : Authentification `scrypt` + JWT HS256 sans dépendance externe fragile
- **Options comparées :** (A) Bibliothèques externes (`bcrypt` natif C++ + `jsonwebtoken`) vs (B) `node:crypto` natif (`scrypt`, `randomBytes`, `timingSafeEqual`, `createHmac('sha256')`) avec gestion de `exp` et liste de révocation au logout.
- **Décision :** Option B. Zéro dépendance native à compiler dans Docker (`node:20-alpine`), auditabilité totale du code cryptographique, et conformité stricte à `process.env.JWT_SECRET`.
