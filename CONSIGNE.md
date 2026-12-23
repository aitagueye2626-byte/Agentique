# TP Étudiants — Partie 1 : réalisation du MVP en « Vibe Coding »

**Projet :** Caisse Sociale — Groupement de femmes « Femmes Espoir »
**Phase :** Sprint 1 (MVP) · **Format :** binôme (2 étudiants)
**Stack imposée :** React (Vite) + Node.js (Express) + store mémoire (compatible évolution PostgreSQL)

> ⚠️ Ce document couvre uniquement la Partie 1 (Sprint 1). La suite du sujet sera distribuée une fois le MVP livré et démontré.

## 1. Contexte et objectif

Le groupement de femmes « Femmes Espoir » souhaite remplacer son cahier papier par une application web simple, fiable et transparente pour gérer sa Caisse Sociale :

- enregistrer les cotisations d'épargne régulières et volontaires des membres ;
- suivre en temps réel le solde individuel de chaque membre et le solde global de la caisse ;
- garantir la confidentialité des épargnes personnelles et tracer chaque opération financière.

## 2. Mission (mode « Vibe Coding »)

Livrer une première version fonctionnelle le plus rapidement possible :

- utiliser son assistant IA habituel en promptant librement ;
- aucun formalisme préalable imposé (pas de spécifications Gherkin, pas d'ADR, pas de maquette obligatoire, pas d'équipe de sous-agents) ;
- privilégier la rapidité jusqu'à obtenir une application utilisable de bout en bout dans le navigateur.

## 3. Veille préparatoire

### A. Domaine métier et produit

- [ ] **MVP et exclusions explicites :** livrer le cœur utile sans s'éparpiller (ex. Mobile Money, SMS).
- [ ] **Caisse d'épargne communautaire :** séparation des responsabilités entre Trésorière (saisie), Présidente (supervision) et Membres (consultation personnelle).
- [ ] **Audit Trail :** toute opération financière validée laisse une trace horodatée et non modifiable (qui, quoi, pour qui, combien, quelle référence).

### B. API REST, règles métier et contrôle d'accès

- [ ] **Verbes et codes HTTP :** GET (lire), POST (créer), 200, 201, 400 (montant/champ invalide), 403 (accès interdit), 409 (référence de reçu existante).
- [ ] **RBAC :** autoriser ou bloquer une action selon le rôle (seule TRESORIERE enregistre une cotisation).
- [ ] **ABAC / isolation :** filtrer par propriétaire (`membre === utilisateur connecté`) pour qu'une MEMBRE ne voie jamais les cotisations d'une autre.
- [ ] **Idempotence :** un double clic ou un rejeu réseau ne doit pas créditer deux fois la caisse, grâce à une `referenceRecu` unique.

### C. Stack technique

- [ ] **Node.js et Express :** modules ES, routes, middlewares, `express.json()`, lecture d'un en-tête de rôle simulé, CORS entre `localhost:5173` et `localhost:3001`.
- [ ] **Monolithe modulaire :** séparer les routes HTTP (`server.js` / `routes`), la logique métier (`services`) et le stockage (store mémoire préparé pour PostgreSQL et sa contrainte UNIQUE).
- [ ] **React + Vite :** `useState`, `useEffect`, `fetch`, état du formulaire, rechargement au changement de rôle, affichage des erreurs 400, 403, 409.

### D. Pratique et outillage

- [ ] **Git :** dépôt local, branche `vibe-sprint1`, commits lisibles.
- [ ] **Vibe Coding :** développement conversationnel par prompts, en gardant un œil critique sur ce que l'IA génère ou oublie de sécuriser.

## 4. Cahier des charges — Sprint 1

### 4.1 Acteurs et rôles

Un sélecteur de rôle simulé dans l'en-tête permet de basculer entre les trois profils de démonstration.

| Rôle | Utilisatrice de démo | Droits attendus |
|---|---|---|
| TRESORIERE | Mariama Sow | Enregistre les cotisations, consulte le solde global, l'historique complet et le journal d'audit. |
| PRESIDENTE | Aminata Fall | Supervise, consulte le solde global, l'historique complet et le journal d'audit. Ne saisit pas les cotisations. |
| MEMBRE | Awa Diallo | Consulte uniquement ses cotisations, son solde personnel et le solde global anonyme. Aucun accès aux autres membres ni au journal d'audit. |

Pré-remplir 3 ou 4 membres (Mariama Sow, Aminata Fall, Awa Diallo, Fatou Ndiaye) et quelques cotisations d'exemple.

### 4.2 Règles métier impératives

- **RM-01 (validation) :** montant entier, strictement positif et inférieur ou égal à 5 000 000 FCFA. Nom de la membre et `referenceRecu` obligatoires. Données invalides : HTTP 400.
- **RM-02 (RBAC) :** seule la TRESORIERE enregistre une épargne. PRESIDENTE ou MEMBRE : HTTP 403.
- **RM-03 (anti-doublon) :** `referenceRecu` unique (ex. `REC-2026-001`). Référence déjà enregistrée : HTTP 409, sans jamais créditer deux fois.
- **RM-04 (isolation) :** une MEMBRE ne reçoit que ses propres opérations. Aucun accès aux épargnes des autres ni au journal d'audit (HTTP 403).
- **RM-05 (audit) :** chaque opération validée génère une entrée horodatée et immuable (qui a enregistré quoi, pour qui, quel montant, quelle référence).

### 4.3 Écrans attendus

1. **Tableau de bord :** solde global, nombre de cotisations, nombre de membres actives (et solde personnel pour une MEMBRE), sélecteur de rôle.
2. **Formulaire de cotisation (Trésorière) :** membre, montant (FCFA), `referenceRecu`, type/libellé éventuel. Retours clairs : succès, 400, 403, 409.
3. **Historique et journal d'audit :** vue globale (Trésorière / Présidente) avec audit ; vue personnelle strictement isolée (Membre).

### 4.4 Contraintes techniques

- **Frontend :** React + Vite (port 5173).
- **Backend :** Node.js + Express (port recommandé 3001), monolithe modulaire.
- **Stockage :** store mémoire JavaScript, préparé pour PostgreSQL avec `UNIQUE(reference_recu)`.

**Hors périmètre (à ne pas implémenter) :**

- paiement Mobile Money automatisé (Orange Money / Wave / MTN MoMo) ;
- intérêts composés sur prêts longue durée ;
- envoi automatique de SMS / WhatsApp.

## 5. Livrables

1. Dépôt Git (tagué ou commité sur la branche `vibe-sprint1`) contenant :
   - `backend/` démarrable via `npm start` (ou `npm run dev`) ;
   - `frontend/` démarrable via `npm run dev`.
2. Démonstration de 2 minutes :
   - enregistrer une cotisation en TRESORIERE (Mariama Sow) ;
   - basculer en MEMBRE (Awa Diallo) et montrer son solde personnel ;
   - basculer en PRESIDENTE (Aminata Fall) et montrer le solde global et l'audit.
3. Journal de bord à compléter avant de recevoir la Partie 2.

## 6. Journal de bord — Acte 1 (à remplir par le binôme)

- Noms du binôme :
- Outil(s) IA utilisé(s) :
- Temps total pour obtenir un Sprint 1 qui tourne : ___ h ___ min
- Nombre approximatif de prompts envoyés :
- Tests automatisés (`node --test`) : [ ] Oui (combien : ___) / [ ] Non
- Score de confiance avant mise en production : ___ / 10
- Le plus facile ou bluffant dans cette approche :
- Premières frictions remarquées :

✋ **Stop ici !** Appeler l'enseignant pour valider la démonstration et recevoir la Partie 2.
