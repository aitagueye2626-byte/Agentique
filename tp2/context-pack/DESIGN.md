# DESIGN.md — Design System « Femmes Espoir » (Sprint 2)

## 1. Identité visuelle & Tokens
- **Palette :**
  - Primaire (confiance & épargne) : `#14532d` (hover `#0f3f22`)
  - Accent doux : `#ecfdf5` / bordure `#a7f3d0`
  - Secondaire (forfaits & transparence) : `#b45309` / fond `#fffbeb`
  - Surface : `#ffffff` sur fond neutre `#f4f7f5`
  - Texte principal : `#14221a`, secondaire : `#4b5e53`
  - États : Succès `#15803d`, Erreur `#b91c1c`, Désactivée `#6b7280`
- **Typographie :** `Inter`, `system-ui`, sans-serif. Montants financiers en `font-variant-numeric: tabular-nums`.
- **Rayons & Espacements :** cartes `12px`, champs/boutons `8px`, grille responsive `max-width: 1100px`.

## 2. Les 5 Écrans & Règles UX / Accessibilité
1. **Écran Connexion (`LoginPage`) :**
   - Carte centrée avec champs `Identifiant` et `Mot de passe`.
   - Alerte `role="alert"` dédiée aux erreurs `401 Unauthorized`.
   - Bloc distinct clairement intitulé **« Mode démo cours »** permettant de pré-remplir les identifiants de démo (Trésorière, Présidente, Membre) avant de soumettre le vrai formulaire `POST /api/auth/login`.
2. **Tableau de bord (`DashboardKpis`) :**
   - Cartes KPI : **Solde global d'épargne**, **Cumul forfaits de présence**, **Total encaissé global**, **Cotisations**, **Membres actives**.
   - Pour `MEMBRE` : carte mise en avant **Mon solde personnel d'épargne** (distinct des forfaits).
3. **Formulaire Cotisation (`CotisationForm` — Trésorière uniquement) :**
   - Liste déroulante filtrée sur les membres actives (avec possibilité d'afficher les retours d'erreur serveur `400`/`403`/`409`).
   - Sélecteur radio/boutons explicite : **Présent (+100 FCFA)** / **Absent (+300 FCFA)**.
   - Encart d'aperçu en direct : *Épargne + Forfait présence = Total encaissé estimé* (avec mention « calcul définitif validé côté serveur »).
4. **Historique & Audit (`HistoriquePanel`) :**
   - Tableau détaillé : Date, Membre, Statut présence (badge), Épargne (`montant`), Forfait (`forfaitPresence`), Total encaissé (`totalEncaisse`), Référence reçu.
   - Journal d'audit immuable visible uniquement pour `TRESORIERE` et `PRESIDENTE`.
5. **Gestion des Membres (`MembresPage` — Trésorière & Présidente uniquement) :**
   - Formulaire de création (Nom complet, Identifiant, Rôle, Mot de passe initial).
   - Tableau des membres avec badge `Active` / `Désactivée` et bouton unique **Désactiver / Activer**.
   - **Règle d'or UI :** zéro bouton Supprimer (conformité `RM-07` / `CT-07`).
