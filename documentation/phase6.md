# Phase 6 — Coloration et planification d'examens

**Statut :** ✅ Terminée

## Objectif

Implémenter la coloration exacte d'un graphe et réutiliser cette coloration
pour produire un planning d'examens sans conflit.

## Réalisation

`src/algorithms/coloring.js` fournit :

- une coloration exacte par backtracking ;
- le nombre chromatique et les classes de couleurs ;
- la construction d'un graphe de conflits à partir d'une liste d'examens ;
- la planification par périodes ;
- la validation des conflits inconnus et des boucles ;
- une limite explicite de 12 sommets pour maîtriser la complexité exponentielle.

`src/screens/ColoringScreen.js` fournit deux onglets :

- **Coloration pure** : calcul et affichage de la coloration du graphe courant,
  avec mise en évidence des couleurs dans le canvas ;
- **Planning d'examens** : saisie des examens et des conflits, puis affichage
  période par période.

Les résultats sont enregistrés dans l'historique SQLite via le dépôt existant.

## Tests

Les tests couvrent :

- la coloration exacte de K4 ;
- la limite au-delà de 12 sommets ;
- la planification d'un graphe de conflits nécessitant trois périodes ;
- le rejet des conflits qui référencent un examen inconnu.

La suite globale contient désormais **94 tests passants**.

## Fichiers principaux

```text
src/algorithms/coloring.js
src/screens/ColoringScreen.js
src/__tests__/coloring.test.js
```

La prochaine étape est la **Phase 7 — historique et expérience utilisateur**.
