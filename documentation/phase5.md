# Phase 5 — Dijkstra et Bellman-Ford

**Durée :** Semaines 4–5  
**Statut :** ✅ Terminée  
**Tests :** 90/90 ✅

---

## Objectif

Implémenter le module M4 du cours : calculer les plus courts chemins avec
Dijkstra et Bellman-Ford, produire les tableaux d'itérations pédagogiques,
reconstruire le chemin final et détecter les circuits négatifs.

---

## Ce qui a été fait

### 1. Algorithme de Dijkstra

`src/algorithms/dijkstra.js` fournit :

- validation d'un graphe orienté et valué ;
- rejet explicite des poids négatifs ;
- calcul des distances minimales ;
- calcul des prédécesseurs ;
- reconstruction du chemin entre la source et la destination ;
- calcul du coût final ;
- trace complète des sélections et mises à jour.

Les distances non atteintes sont représentées par `null` dans les résultats
sérialisables, ce qui correspond à l'affichage `∞` dans l'interface.

Un poids négatif produit le message :

```text
Dijkstra exige des poids non négatifs (Ch.2 p.29) — utilisez Bellman-Ford.
```

### 2. Algorithme de Bellman-Ford

`src/algorithms/bellmanFord.js` fournit :

- le calcul avec poids positifs, nuls ou négatifs ;
- les passages de relaxation ;
- le passage supplémentaire de détection ;
- les distances et prédécesseurs ;
- la reconstruction du chemin final ;
- le coût final lorsque le résultat est défini ;
- la détection des circuits négatifs accessibles depuis la source.

Chaque passage produit une trace contenant :

```json
{
  "iteration": 2,
  "selected": null,
  "d": { "A": 0, "B": 2 },
  "pred": { "A": null, "B": "A" },
  "updates": ["d(B) ← 2 via A (poids 2)"],
  "phase": "relaxation"
}
```

Le dernier passage utilise la phase
`negative-cycle-detection`. Lorsqu'un circuit négatif est trouvé, ses
sommets sont rapportés et le coût du chemin est déclaré indéfini.

### 3. État de navigation des itérations

`src/store/shortestPathStore.js` conserve :

- l'algorithme sélectionné ;
- la source et la destination ;
- le résultat du calcul ;
- la trace ;
- l'index de l'itération affichée ;
- l'état de lecture automatique ;
- les erreurs de validation.

Les actions disponibles permettent de naviguer vers l'itération précédente
ou suivante, de réinitialiser la lecture et de lancer le mode automatique.

### 4. Écran Plus court chemin

`src/screens/ShortestPathScreen.js` permet de :

- choisir Dijkstra ou Bellman-Ford ;
- renseigner la source et la destination ;
- exécuter le calcul ;
- afficher le chemin et son coût ;
- consulter les distances et prédécesseurs à chaque itération ;
- naviguer avec précédent/suivant ;
- lancer une lecture automatique ;
- sélectionner directement une itération ;
- afficher les erreurs de graphe ;
- afficher les circuits négatifs détectés.

L'écran rappelle que les deux algorithmes nécessitent un graphe orienté et
valué.

### 5. Historique local

Les calculs sont enregistrés dans `computation_history` via
`src/db/historyRepository.js` avec :

- le graphe utilisé ;
- la source et la destination ;
- l'algorithme ;
- le résultat complet ;
- la trace d'itérations ;
- la date du calcul.

La consultation complète de l'historique sera finalisée en Phase 7.

### 6. Tests

Les tests Phase 5 couvrent :

- le chemin de référence de Dijkstra ;
- les coûts et prédécesseurs ;
- le rejet des poids négatifs ;
- Bellman-Ford avec un arc négatif ;
- le passage de détection ;
- la détection d'un circuit négatif ;
- la production des traces d'itérations.

La suite globale contient désormais **90 tests passants**.

---

## Fichiers principaux

```text
src/algorithms/dijkstra.js
src/algorithms/bellmanFord.js
src/store/shortestPathStore.js
src/screens/ShortestPathScreen.js
src/__tests__/shortestPath.test.js
```

---

## Limites restantes

- La coloration et la planification d'examens seront implémentées en Phase 6.
- L'affichage des calculs sauvegardés dans l'écran Historique sera finalisé
  en Phase 7.
- Les tests manuels sur appareils Android/iOS restent prévus dans les phases
  d'intégration et de robustesse.

La prochaine étape est donc la **Phase 6 — coloration et planification
d'examens**.
