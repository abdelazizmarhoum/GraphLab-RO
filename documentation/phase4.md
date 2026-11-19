# Phase 4 — Propriétés des graphes et matrice d'adjacence

**Durée :** Semaine 3  
**Statut :** ✅ Terminée  
**Tests :** 86/86 ✅

---

## Objectif

Implémenter le module M1/M2 du cours : calculer les propriétés principales
d'un graphe, détecter les chemins et cycles, classifier les graphes
eulériens et hamiltoniens, puis générer la matrice d'adjacence.

---

## Ce qui a été fait

### 1. Algorithmes de propriétés

`src/algorithms/properties.js` fournit des fonctions pures et sérialisables
pour :

- l'ordre et la taille ;
- le degré de chaque sommet ;
- le degré maximal `Δ(G)` ;
- la distinction graphe simple / multigraphe ;
- la connexité ;
- la complétude ;
- les voisins d'un sommet ;
- la recherche d'un chemin entre deux sommets ;
- la détection de cycles non orientés et circuits orientés ;
- la classification eulérienne ;
- la recherche de chemins et circuits hamiltoniens.

Les boucles et arêtes multiples sont prises en compte conformément au modèle
canonique du projet.

Pour les graphes orientés, les degrés entrant et sortant sont calculés
séparément. La connexité affichée correspond à la forte connexité.

### 2. Classification eulérienne

Le module distingue :

- graphe eulérien ;
- graphe semi-eulérien ;
- graphe non eulérien.

Pour un graphe non orienté, la classification utilise la parité des degrés
et la connexité du sous-graphe portant les arêtes.

Pour un graphe orienté, elle utilise l'équilibre entre degrés entrants et
sortants, ainsi que la connexité faible du sous-graphe actif.

### 3. Recherche hamiltonienne

La recherche par backtracking retourne :

- un chemin hamiltonien éventuel ;
- un circuit hamiltonien éventuel ;
- une justification textuelle ;
- un message explicite lorsque le graphe dépasse 12 sommets.

La limite de 12 sommets respecte la spécification du cahier des charges.

### 4. Matrice d'adjacence

`buildAdjacencyMatrix` génère une matrice adaptée au type de graphe :

- matrice symétrique pour un graphe non orienté ;
- matrice non nécessairement symétrique pour un graphe orienté ;
- valeurs `0/1` pour un graphe non valué ;
- poids pour un graphe valué ;
- sommets conservés dans leur ordre canonique.

### 5. Écran Analyse

`src/screens/AnalyseScreen.js` affiche :

- le résumé du graphe ;
- les degrés et le degré maximal ;
- simple/multigraphe ;
- connexité et complétude avec justification ;
- les voisins de chaque sommet ;
- les cycles ou circuits détectés ;
- la classification eulérienne ;
- la classification hamiltonienne ;
- la recherche interactive d'un chemin entre deux sommets ;
- la matrice d'adjacence avec en-têtes.

L'écran est connecté au graphe courant via `graphStore` et s'adapte aux
graphes orientés, non orientés, valués et non valués.

### 6. Historique local

`src/db/historyRepository.js` ajoute la persistance des résultats dans
`computation_history`.

Chaque analyse sauvegarde :

- le graphe au moment du calcul ;
- l'identifiant du graphe local éventuel ;
- le type `analyze` ;
- le résultat complet ;
- la date de création.

La consultation graphique de l'historique sera complétée en Phase 7.

### 7. Tests

Les tests Phase 4 couvrent :

- degrés et boucles ;
- simplicité, connexité et complétude ;
- chemins et cycles ;
- connexité orientée ;
- équilibre eulérien orienté ;
- matrices pondérées ;
- classification eulérienne ;
- classification hamiltonienne ;
- sérialisation du résultat d'analyse.

La suite globale contient désormais **86 tests passants**.

---

## Fichiers principaux

```text
src/algorithms/properties.js
src/db/historyRepository.js
src/screens/AnalyseScreen.js
src/__tests__/properties.test.js
```

---

## Limites restantes

- Dijkstra et Bellman-Ford seront implémentés en Phase 5.
- La coloration et la planification d'examens seront implémentées en Phase 6.
- L'écran Historique complet et la réouverture des résultats seront finalisés
  en Phase 7.

La prochaine étape est donc la **Phase 5 — Dijkstra et Bellman-Ford**.
