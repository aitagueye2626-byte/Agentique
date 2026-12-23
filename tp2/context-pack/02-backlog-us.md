# Project Context Pack — 02 : Backlog Rolling Wave, Traçabilité & Gate G1

## 1. Découpage en Epics et User Stories

### Sprint 1 (Socle MVP — Non-régression impérative)
| ID | Epic | User Story | Règles liées |
|---|---|---|---|
| US-01 | Épargne | En tant que Trésorière, je valide et enregistre une cotisation d'épargne (1 à 5 000 000 FCFA) avec référence de reçu. | RM-01, RM-02 |
| US-02 | Épargne | En tant que Trésorière, le système rejette tout doublon de `referenceRecu` (`409`) pour empêcher le double crédit. | RM-03 |
| US-03 | Isolation | En tant que Membre, je ne consulte que mes propres cotisations et mon solde personnel, sans voir les autres membres. | RM-04 |
| US-04 | Supervision | En tant que Présidente, je consulte le solde global et l'historique complet sans pouvoir saisir de cotisation (`403`). | RM-02, RM-04 |
| US-05 | Audit | En tant que membre du bureau, je consulte un journal d'audit horodaté et immuable de chaque opération validée. | RM-05 |
| US-06 | Pilotage | En tant qu'utilisatrice authentifiée, je vois les KPIs du tableau de bord adaptés à mon rôle. | RM-04 |
| US-07 | API | Exposer une API REST modulaire (`routes/services/store`) prête pour PostgreSQL. | RM-01..RM-05 |
| US-08 | UI | Disposer d'une interface React claire affichant tous les retours d'erreur métier (`400`, `403`, `409`). | RM-01..RM-05 |

### Sprint 2 (Évolutions Sécurité & Métier)
| ID | Epic | User Story | Règles liées |
|---|---|---|---|
| US-09 | Forfait Présence | En tant que Trésorière, j'indique `PRESENT` (`+100 FCFA`) ou `ABSENT` (`+300 FCFA`) ; le serveur calcule seul le forfait et sépare épargne / cumul forfaits / total encaissé. | RM-05, RM-06 |
| US-10 | Membres | En tant que membre du bureau (`TRESORIERE`/`PRESIDENTE`), je crée, liste et active/désactive des membres sans jamais pouvoir les supprimer (`405`). | RM-05, RM-07 |
| US-11 | Authentification | En tant qu'utilisatrice, je m'authentifie par identifiant + mot de passe (`scrypt` + JWT `JWT_SECRET`), me déconnecte (révocation), et reçois `401` si non authentifiée. | RM-08 |

## 2. Matrice de traçabilité RM ↔ US ↔ Crash Test
| Règle | User Stories | Contrôles Crash Test |
|---|---|---|
| RM-01 | US-01, US-08 | CT-08, CT-10 |
| RM-02 | US-01, US-04 | CT-05, CT-10 |
| RM-03 | US-02 | CT-03 |
| RM-04 | US-03, US-04, US-06 | CT-04 |
| RM-05 | US-05, US-09, US-10 | CT-01, CT-07, CT-10 |
| RM-06 | US-09 | CT-01, CT-02 |
| RM-07 | US-10 | CT-05, CT-07, CT-08 |
| RM-08 | US-11 | CT-05, CT-06 |

## 3. Arbitrage des questions ouvertes (Gate G1 — Validé)
- **Q01 (Connexion d'une membre désactivée) :** Une membre avec `active: false` ne peut plus se connecter (`401` / compte désactivé) et tout jeton existant est rejeté par `requireAuth` (`401`).
- **Q02 (Auto-désactivation / dernier compte bureau) :** Impossible pour une utilisatrice de se désactiver elle-même (`400`) ou de désactiver le dernier compte bureau actif (`TRESORIERE` ou `PRESIDENTE` → `400`).
- **Q03 (Routes `/api/cotisations` vs `/api/epargnes`) :** L'API expose `/api/cotisations` et l'alias strictement équivalent `/api/epargnes` pour garantir la compatibilité avec le Sprint 1 et le protocole de Crash Test.
- **Q04 (Traçabilité gestion des membres) :** La création et le changement de statut (`active`) d'une membre sont aussi journalisés dans l'audit.
- **Q05 (Unicité nom et identifiant) :** Le nom complet et l'identifiant (email/téléphone) sont tous deux uniques (comparaison insensible à la casse → `409 Conflict`).
- **Q06 (Mode démo sur l'écran Login) :** Raccourcis de remplissage des comptes de démo clairement étiquetés « Mode démo cours » sur l'écran Login, sans jamais contourner `POST /api/auth/login`.
