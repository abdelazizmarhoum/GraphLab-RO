# Phase 9 — Documentation et présentation

**Statut :** ✅ Terminée

## Livrables

- [Architecture technique](./architecture.md)
- [Guide utilisateur](./guide-utilisateur.md)
- [Scénarios de démonstration](./scenarios-demo.md)
- [Répartition des tâches](./repartition-taches.md)
- [Rapports des phases 1 à 8](./phase1.md)

Le [README](../README.md) contient l'installation client et serveur, les
variables d'environnement, les routes API, le format canonique et l'état
d'avancement.

## Revue finale

- Les calculs restent côté client et ne transmettent pas les graphes à un
  service tiers.
- Les tokens sont conservés dans `expo-secure-store` et la session locale.
- Les limites de complexité sont affichées pour les algorithmes exponentiels.
- Les erreurs réseau et les erreurs de saisie sont affichées explicitement.
- La suite contient 102 tests Jest passants ; Expo lint ne signale aucune
  erreur.

Le projet est prêt pour la démonstration finale et la remise.
