# Phase 7 — Historique, collection partagée et intégration

**Statut :** ✅ Terminée

## Réalisation

- L'historique SQLite est consultable depuis l'application, trié par date,
  avec affichage du résultat et de la trace sérialisés.
- Un calcul historique peut rouvrir son graphe hors ligne dans l'éditeur.
- La collection publique est paginée et permet l'import d'un graphe dans
  `saved_graphs`.
- Chaque graphe local peut être publié vers `POST /api/graphs`.
- Les erreurs de réseau et d'API sont signalées avec un bandeau de serveur
  indisponible et une action de nouvelle tentative.
- Les paramètres locaux prennent déjà en charge l'URL de l'API, la session et
  la déconnexion.
- La navigation principale relie Graphes, Collection, Historique et
  Paramètres.
- Les dépôts SQLite couvrent les graphes, l'historique, les brouillons, la
  session et les paramètres.

## Flux validé

```text
Créer / importer → sauvegarder localement → analyser ou calculer
→ consulter l'historique → rouvrir hors ligne
→ publier → importer depuis la collection
```

Les calculs restent disponibles sans réseau. Seules la collection et la
publication nécessitent le serveur.
