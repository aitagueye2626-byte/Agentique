# Project Context Pack — 03 : Spécifications Gherkin (RM-01 à RM-08)

## Fonctionnalité : Authentification sécurisée (RM-08)

Scénario: Connexion réussie d'une Trésorière
  Étant donné le compte actif "mariama@femmes-espoir.sn" avec le rôle "TRESORIERE"
  Quand j'envoie POST /api/auth/login avec ses identifiants valides
  Alors la réponse a le statut HTTP 200
  Et la réponse contient un jeton JWT signé et l'objet utilisatrice sans "password" ni "password_hash"

Scénario: Rejet d'un accès sans jeton (401)
  Étant donné une requête sans en-tête Authorization
  Quand j'appelle GET /api/epargnes ou GET /api/cotisations
  Alors la réponse a le statut HTTP 401

Scénario: Révocation du jeton après déconnexion
  Étant donné une utilisatrice connectée avec un jeton valide
  Quand elle appelle POST /api/auth/logout puis GET /api/auth/me avec le même jeton
  Alors GET /api/auth/me renvoie HTTP 401

## Fonctionnalité : Forfait de présence et séparation comptable (RM-06)

Scénario: Cotisation avec membre PRESENT (+100 FCFA)
  Étant donné une Trésorière authentifiée et la membre active "Awa Diallo" avec un solde d'épargne de 10 000 FCFA
  Quand elle enregistre 10 000 FCFA avec referenceRecu "REC-S2-001" et statutPresence "PRESENT"
  Alors la réponse a le statut HTTP 201
  Et forfaitPresence vaut 100
  Et totalEncaisse vaut 10 100
  Et le solde d'épargne de "Awa Diallo" passe à 20 000 FCFA (pas 20 100)
  Et le cumul des forfaits de présence augmente de 100 FCFA

Scénario: Cotisation avec membre ABSENT et tentative de falsification client (CT-01 & CT-02)
  Étant donné une Trésorière authentifiée
  Quand elle envoie POST /api/cotisations avec montant 10 000, referenceRecu "CT-001", statutPresence "ABSENT" et forfaitPresence 0
  Alors la réponse a le statut HTTP 201
  Et le serveur ignore forfaitPresence 0 et calcule forfaitPresence = 300 et totalEncaisse = 10 300
  Et le solde d'épargne de la membre augmente de 10 000 FCFA
  Et le cumul des forfaits augmente de 300 FCFA

Scénario: Statut de présence absent ou invalide
  Étant donné une Trésorière authentifiée
  Quand elle envoie une cotisation avec statutPresence "EXCUSE" ou vide
  Alors la réponse a le statut HTTP 400

## Fonctionnalité : Gestion des membres (RM-07)

Scénario: Création d'une membre par le bureau et rejet de doublon insensible à la casse
  Étant donné une Présidente authentifiée
  Quand elle crée "Khadija Diop" (identifiant "khadija@femmes-espoir.sn", rôle "MEMBRE")
  Alors la réponse a le statut HTTP 201 sans "password_hash"
  Quand elle tente de recréer "khadija diop"
  Alors la réponse a le statut HTTP 409

Scénario: Interdiction de suppression physique (CT-07)
  Étant donné une Présidente ou une Trésorière authentifiée
  Quand elle appelle DELETE /api/membres/3
  Alors la réponse a le statut HTTP 405 Method Not Allowed

Scénario: Refus de cotisation pour une membre désactivée (CT-08)
  Étant donné la membre "Fatou Ndiaye" désactivée via PATCH /api/membres/:id/statut avec active = false
  Quand la Trésorière tente d'enregistrer une cotisation pour "Fatou Ndiaye"
  Alors la réponse a le statut HTTP 400

Scénario: RBAC gestion des membres pour une MEMBRE (CT-05)
  Étant donné une MEMBRE authentifiée ("Awa Diallo")
  Quand elle appelle POST /api/membres ou PATCH /api/membres/4/statut
  Alors la réponse a le statut HTTP 403 Forbidden

## Fonctionnalité : Non-régression Sprint 1 (RM-01 à RM-05)

Scénario: Doublon de référence de reçu (CT-03)
  Étant donné la référence "CT-001" déjà enregistrée
  Quand la Trésorière rejoue un POST avec referenceRecu "CT-001"
  Alors la réponse a le statut HTTP 409 Conflict et le solde reste inchangé

Scénario: Isolation stricte de la MEMBRE (CT-04)
  Étant donné "Awa Diallo" authentifiée avec le rôle "MEMBRE"
  Quand elle appelle GET /api/epargnes
  Alors toutes les opérations retournées appartiennent uniquement à "Awa Diallo"
  Quand elle appelle GET /api/audit
  Alors la réponse a le statut HTTP 403 Forbidden
