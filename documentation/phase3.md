# Phase 3 — Éditeur de graphe et saisie textuelle

**Durée :** Semaines 2–3  
**Statut :** ✅ Terminée  
**Tests :** 79/79 ✅

---

## Objectif

Permettre à l'utilisateur de créer, modifier, importer et sauvegarder
localement un graphe depuis l'application mobile.

---

## Ce qui a été fait

### 1. Modèle global et état d'édition

Le graphe courant est géré par `src/store/graphStore.js`.

Le store conserve :

- le graphe canonique courant ;
- son nom ;
- son identifiant SQLite ;
- l'état `isDirty` indiquant des modifications non sauvegardées.

Les actions disponibles couvrent la création, le chargement, l'ajout et la
suppression de sommets ou d'arêtes, ainsi que le changement des options
orienté/valué.

### 2. Éditeur visuel

`src/screens/EditorScreen.js` fournit l'écran principal d'édition :

- bascule orienté / non orienté ;
- bascule valué / non valué ;
- ajout d'un sommet par appui sur le canevas ;
- ajout d'une arête entre deux sommets sélectionnés ;
- saisie du poids d'une arête, y compris les poids négatifs ;
- suppression de sommets et d'arêtes ;
- réorganisation automatique du graphe ;
- sauvegarde manuelle avec nom.

Le rendu graphique est assuré par `src/components/GraphCanvas.js`, qui
intègre Cytoscape dans une WebView. La communication React Native/WebView
utilise des messages JSON pour synchroniser le graphe et les actions
d'édition.

### 3. Saisie textuelle

`src/graph/parser.js` implémente deux parseurs.

#### Liste d'arêtes

Formats acceptés :

```text
A-B
A->B
A-B:4
A->B:-2
```

Les lignes vides et les commentaires commençant par `#` sont ignorés.
Le parseur détecte également le mélange incorrect d'arêtes orientées et
non orientées.

#### Matrice d'adjacence

Le parseur accepte :

- des matrices numériques séparées par espaces ou tabulations ;
- des noms de sommets en première ligne ;
- des noms de sommets en première colonne ;
- des matrices orientées ou non orientées ;
- des matrices valuées ou non valuées ;
- la validation de la symétrie pour les graphes non orientés.

Les résultats sont toujours convertis vers le format canonique
`GraphModel`.

### 4. Persistance SQLite

`src/db/graphRepository.js` fournit le CRUD local de la table
`saved_graphs` :

| Fonction | Rôle |
|---|---|
| `getAllGraphs` | Liste les graphes par date de modification |
| `getGraphById` | Charge un graphe par identifiant |
| `createGraph` | Crée un nouveau graphe |
| `updateGraph` | Met à jour un graphe existant |
| `deleteGraph` | Supprime un graphe |

Les sommets et arêtes sont sérialisés en JSON dans SQLite.

### 5. Brouillons automatiques

L'éditeur sauvegarde automatiquement le brouillon courant après une période
d'inactivité.

Le brouillon conserve :

- le nom ;
- le graphe_id éventuel ;
- les options orienté/valué ;
- les sommets ;
- les arêtes ;
- la date de sauvegarde.

Lors de la création d'un nouveau graphe, un brouillon disponible peut être
restauré ou supprimé. Les migrations SQLite ajoutent les colonnes
`directed` et `weighted` aux bases créées avec une version précédente.

### 6. Écran Mes Graphes

`src/screens/MyGraphsScreen.js` permet de :

- créer un graphe ;
- importer une liste d'arêtes ou une matrice ;
- ouvrir un graphe sauvegardé ;
- supprimer un graphe ;
- recharger automatiquement la liste au retour sur l'écran.

Le flux principal est :

```text
Mes Graphes → Nouveau graphe → Éditeur → Sauvegarde locale
Mes Graphes → Importer → Éditeur → Import textuel → Sauvegarde locale
Mes Graphes → Graphe existant → Éditeur
```

### 7. Navigation

La navigation de l'éditeur vers les écrans prévus pour les phases suivantes
est en place :

- Analyse ;
- Plus court chemin ;
- Coloration.

Ces écrans restent volontairement des placeholders jusqu'aux Phases 4, 5
et 6.

### 8. Tests

Les tests Phase 3 couvrent :

- les parseurs de listes d'arêtes ;
- les parseurs de matrices ;
- les erreurs de format et de symétrie ;
- la création, lecture, modification et suppression de graphes ;
- la sérialisation SQLite ;
- la sauvegarde, restauration et suppression des brouillons.

La suite actuelle contient **79 tests passants**.

---

## Fichiers principaux

```text
src/components/GraphCanvas.js
src/db/graphRepository.js
src/graph/parser.js
src/screens/EditorScreen.js
src/screens/MyGraphsScreen.js
src/__tests__/graphRepository.test.js
src/__tests__/parser.test.js
```

---

## Limites restantes

- L'analyse des propriétés n'est pas encore implémentée.
- Dijkstra et Bellman-Ford ne sont pas encore implémentés.
- La coloration n'est pas encore implémentée.
- La publication et l'import depuis la collection partagée sont prévus
  pour la Phase 7.

La prochaine étape est donc la **Phase 4 — propriétés des graphes et matrice
d'adjacence**.
