# Journal de bord — Acte 1 (Sprint 1 · Vibe Coding)

- **Noms du binôme :** *(à compléter)*
- **Outil(s) IA utilisé(s) :** Assistant IA (Antigravity / Gemini)
- **Temps total pour obtenir un Sprint 1 qui tourne :** ~1 h 00 min
- **Nombre approximatif de prompts envoyés :** ~6
- **Tests automatisés (`node --test`) :** [x] Oui (6 tests couvrant RM-01 à RM-05) / [ ] Non
- **Score de confiance avant mise en production :** 6 / 10 (rôle simulé en en-tête, stockage mémoire non persistant)
- **Ce qui a semblé le plus facile / bluffant :** rapidité de création d'un MVP complet Express + React fonctionnel de bout en bout.
- **Premières frictions remarquées :**
  - Le sélecteur de rôle simulé côté client (`x-role`) ne convient pas à la production.
  - Sans structure stricte dès le départ, certains fichiers du template Vite restaient inutilisés, le frontend n'était pas suivi dans Git, et le store mémoire manquait de réinitialisation entre les tests.
