# Registre des problèmes et instructions de correction

Ce document distingue les problèmes réellement présents dans le code des erreurs
de compréhension liées au fonctionnement attendu. Aucun correctif n'est appliqué
dans ce document : il sert de plan précis pour une prochaine passe
d'implémentation.

**Statut du problème 1 : corrigé dans le code.** Il reste à exécuter les migrations
SQLite au démarrage de l'application sur les appareils existants.

**Statut du problème 2 : corrigé dans le code.** Le graphe local reste local,
l'état de publication est suivi séparément et la collection ne se remplit que
lorsqu'un graphe est publié par API.

## 1. Historique visible entre utilisateurs

### Diagnostic

L'historique est actuellement stocké dans une table SQLite locale unique :
`computation_history`. `src/db/historyRepository.js` lit toutes les lignes avec

```sql
SELECT * FROM computation_history ORDER BY created_at DESC LIMIT ?
```

La table ne contient aucun identifiant utilisateur. `src/screens/HistoryScreen.js`
appelle ensuite `getHistory(db)` sans transmettre l'utilisateur connecté.
Par conséquent, lorsqu'une application est utilisée sur le même téléphone avec
plusieurs comptes, tous les résultats locaux peuvent être visibles à tous les
comptes.

Ce comportement est différent de celui de la collection publique : la collection
est conçue pour être partagée, tandis que l'historique doit être privé.

### Instructions de correction

1. Ajouter `user_id TEXT NULL` à `computation_history` dans
   `src/db/migrations.js`.
2. Ajouter une migration compatible pour les bases existantes :
   - lire `PRAGMA table_info(computation_history)` ;
   - exécuter `ALTER TABLE computation_history ADD COLUMN user_id TEXT` si la
     colonne manque ;
   - ajouter un index sur `(user_id, created_at)`.
3. Faire passer `saveHistory(db, ...)` en recevant l'identifiant utilisateur
   courant, par exemple `userId`.
4. Insérer `userId` dans la colonne `user_id`.
5. Modifier `getHistory(db, userId, limit)` pour ajouter :

```sql
WHERE user_id = ?
ORDER BY created_at DESC
LIMIT ?
```

6. Dans les écrans qui enregistrent les calculs, transmettre
   `useAuthStore((state) => state.user?.id)`.
7. Appliquer le même filtrage aux graphes locaux si le produit exige qu'ils
   soient privés : ajouter `user_id` à `saved_graphs` et filtrer
   `getAllGraphs(db, userId)`.
8. Au démarrage, restaurer ou migrer les anciennes lignes locales :
   - si une seule session était prévue sur l'appareil, attribuer les anciennes
     lignes à l'utilisateur actuellement restauré ;
   - ou marquer les anciennes lignes comme utilisateur inconnu si la propriété
     ne peut pas être déterminée avec certitude.
9. Ajouter des tests vérifiant que deux utilisateurs distincts ne peuvent pas
   lire leurs historiques respectifs.

## 2. Collection vide malgré la présence d'un graphe local

### Diagnostic

`src/screens/MyGraphsScreen.js` affiche les graphes enregistrés en SQLite.
`src/screens/CollectionScreen.js` appelle seulement
`GET /api/graphs`, qui lit les graphes publiés dans PostgreSQL.

Ces deux ensembles sont donc volontairement différents :

- un graphe local reste privé et apparaît dans **Mes Graphes** ;
- un graphe publié apparaît dans **Collection** ;
- enregistrer un graphe ne publie pas automatiquement ce graphe.

Le bouton **Publier** existe déjà dans `MyGraphsScreen.js`, mais la collection
peut sembler vide si aucun graphe n'a été publié avec succès.

La galerie ne doit pas devenir l'historique des utilisateurs.

### Instructions de correction

1. Conserver la collection comme une galerie publique.
2. Réviser le retour du bouton **Publier** :
   - désactiver la publication pendant la requête ;
   - afficher une confirmation avec le titre créé ;
   - mettre à jour l'état local `source` et `remoteId` après une publication
     réussie ;
   - éviter les doublons si le graphe est déjà publié.
3. Ajouter une réponse utilisateur explicite lorsqu'une publication échoue
   avec `401`, `4xx` ou `5xx`.
4. Conserver le graphe dans SQLite après l'échec de publication. Cette valeur
   locale doit être conservée comme brouillon/publieur en attente.
5. Ajouter un état distinct au graphe local : `local`, `publishing`, `published`,
   `publication_failed`, ou les champs équivalents déjà utilisés.
6. Rafraîchir immédiatement la collection après une publication réussie si les
   écrans peuvent partager une navigation active.
7. Dans la page de détails/collection, indiquer clairement : publier ajoute une
   copie publique ; ce n'est pas une synchronisation automatique des graphes.
8. Ajouter un test d'intégration : publier depuis Mes Graphes puis retrouver
   le graphe via `GET /api/graphs`.

## 3. Dijkstra doit accepter les graphes non orientés

**Statut : corrigé dans le code.** Dijkstra accepte maintenant les graphes valués
orientés et non orientés. Le format pédagogique détaillé reste traité dans les
points 4 et 5.

### Diagnostic

`src/algorithms/dijkstra.js` refuse toute exécution lorsque
`graph.directed === false`. Cette restriction est correcte seulement si
l'application veut imposer un arc orienté. Or elle n'est pas imposée par
Dijkstra : les arêtes non orientées peuvent être parcourues dans les deux
directions.

La validation de `src/screens/ShortestPathScreen.js` affiche aussi le message
incorrect « Le graphe doit être orienté et valué ».

### Instructions de correction

1. Remplacer la validation par :
   - le graphe doit être valué ;
   - tous les poids nécessaires doivent être numériques et finis ;
   - aucun poids négatif ;
   - la source et la destination doivent exister.
2. Supprimer l'exigence `!graph.directed`.
3. Créer une fonction unique permettant de lire les voisins sortants dans les
   deux modèles :

```text
orienté : edge.from === sommet courants
non orienté : edge.from === sommet OU edge.to === sommet
```

4. Pour une arête non orientée `{ from: A, to: B, weight: w }`, autoriser :
   - `A -> B` ;
   - `B -> A`.
5. Conserver cette logique dans Dijkstra et Bellman-Ford.
6. Corriger le texte de l'écran en « graphe valué et sommets source/destination
   valides ».
7. Ajouter des tests Dijkstra orienté, Dijkstra non orienté, poids nul et poids
   négatif.

## 4. Format pédagogique du tableau Dijkstra

**Statut : corrigé dans le code.** Dijkstra produit maintenant une initialisation,
des lignes cumulatives d'itération, des relaxations explicites et la somme finale
du chemin.

### Diagnostic

`src/screens/ShortestPathScreen.js` affiche une seule ligne par itération avec
des colonnes `d(v)` et `pred(v)`. `src/algorithms/dijkstra.js` ne conserve que
les mises à jour textuelles et les valeurs finales de chaque étape.

Le format demandé nécessite davantage d'informations :

- une ligne initiale `Init` ;
- une nouvelle ligne cumulée à chaque itération ;
- une colonne **Sommet fixé** ;
- des valeurs fixes visibles comme `—` ;
- des valeurs provisoires visibles comme `x ;P` ;
- des calculs explicites sous chaque itération ;
- une colonne finale **Somme** avec la formule du chemin.

### Modèle de données à produire

Chaque élément de trace doit contenir au moins :

```js
{
  iteration: 0 | 1 | 2,
  label: 'Init' | '1' | '2',
  selected: 'B',
  selectedCost: 1,
  fixedVertices: ['E'],
  distances: {
    E: { status: 'fixed', value: 0, predecessor: null },
    A: { status: 'tentative', value: 3, predecessor: 'E' }
  },
  calculations: [
    'd(A) = min{d(A); d(E) + d(E,A)} = min{∞, 0 + 3} = 3'
  ],
  rows: []
}
```

Le tableau cumulatif doit être construit à partir de toutes les traces jusqu'à
`iteration`, avec `rows[0]` pour l'initialisation puis une ligne par passage.

### Instructions de correction

1. Ajouter un état initial `iteration: 0` avant le premier sommet fixé.
2. À chaque sélection Dijkstra :
   - fixer `selected` ;
   - conserver toutes les distances précédentes ;
   - marquer comme fixes les sommets déjà sélectionnés ;
   - marquer les autres valeurs comme provisoires.
3. Calculer les voisins non orientés dans les deux directions.
4. Pour chaque voisin non fixé et pour chaque arête candidate, produire une
   chaîne exacte :

```text
d(X) = min{d(X); d(S) + d(S,X)} =
min{ancien, distanceFixée + poids} =
nouvelleValeur
```

5. Si plusieurs arêtes connectent les deux sommets, appliquer explicitement le
   minimum demandé par le graphe.
6. Préfixer les valeurs par `∞` seulement lorsqu'elles n'ont jamais été mises
   à jour.
7. Afficher `—` pour une distance fixe déjà validée ou une ligne qui ne doit pas
   être recalculée.
8. Afficher `x ;P` pour une distance provisoire atteinte via `P`.
9. Ajouter une colonne de tableau `Sommet fixé`, contenant `B(1)`.
10. Ajouter une colonne ou section finale `Somme` sur le résultat final :

```text
d(E,B) + d(B,C) + d(C,D) + d(D,S)
= 1 + 3 + 1 + 1 = 6
```

11. Remplacer `StepTable` par une vue cumulative mobile :
   - utiliser un tableau horizontal pour les colonnes ;
   - afficher les calculs complets sous la ligne courante ;
   - fournir des boutons Init, précédent, suivant et lecture.
12. Conserver le trace JSON sérialisable pour l'historique.

## 5. Format pédagogique Bellman-Ford

**Statut : corrigé dans le code.** Bellman-Ford accepte les graphes valués orientés
ou non orientés, produit une initialisation, des passes cumulatives, des
relaxations explicites et une détection finale de circuit négatif.

### Diagnostic

Bellman-Ford exige actuellement aussi un graphe orienté dans
`src/algorithms/bellmanFord.js` et affiche les mêmes traces simplifiées que
Dijkstra.

Bellman-Ford peut être utilisé sur les graphes non orientés tant que le graphe
valué ne contient aucun circuit négatif.

### Instructions de correction

1. Supprimer la validation orientée.
2. Lire les arcs entrants/sortants selon l'orientation.
3. Pour un graphe non orienté, créer les relaxations inverse de chaque arête.
4. Utiliser les passes `1 ... |S|-1`.
5. Chaque passage doit contenir :
   - le numéro de passage ;
   - toutes les distances provisoires ;
   - les prédécesseurs ;
   - les relaxations sous forme d'équations ;
   - les mises à jour réellement effectuées ;
   - une ligne cumulative dans le tableau.
6. Conserver un passage final de détection de circuit négatif.
7. Utiliser la même structure de trace que Dijkstra :

```text
initialisation
passe 1
passe 2
...
détection de circuit négatif
résultat
```

8. Pour une arête non orientée ayant un poids négatif, appliquer les règles
   normales : elle produit généralement un circuit négatif `A -> B -> A`.
9. Garder un format sérialisable exploitable par l'historique.

## 6. Matrice d'adjacence 0/1

**Statut : corrigé dans le code.** La matrice d'adjacence affiche désormais 0/1
quel que soit le type valué du graphe. Les poids sont affichés séparément dans
une matrice des poids.

### Diagnostic

`buildAdjacencyMatrix()` dans `src/algorithms/properties.js` fait actuellement :

```js
const value = graph.weighted ? (weight ?? 0) : 1;
matrix[fromIndex][toIndex] += value;
```

Donc un graphe valué produit des valeurs comme `3`, `4`, `6` ou `12`. Celles-ci
sont des poids, pas une matrice d'adjacence simple.

L'écran Analyse doit distinguer clairement les deux notions :

- matrice d'adjacence : présence de l'arête, avec `1` ou `0` ;
- matrice des poids : poids de l'arête, avec les nombres réels ou `∞`.

### Instructions de correction

1. Modifier `buildAdjacencyMatrix()` pour enregistrer `1` dès qu'une arête
   existe, indépendamment de `graph.weighted`.
2. Pour un multigraphe, décider explicitement si la matrice stocke :
   - le nombre d'arêtes, ce qui reste un format de matrice de multiplicité ;
   - ou `1`, conformément à une matrice d'adjacence simple.

Pour respecter le problème, utiliser `1` pour une arête présente, donc ne pas
additionner les poids ni les remplacer par les poids.
3. Conserver les boucles :
   - matrice `[i][i] = 1` pour une boucle ;
   - ne pas modifier la convention sans l'indiquer à l'utilisateur.
4. Pour les graphes non orientés, appliquer `1` sur les deux cases symétriques.
5. Pour les graphes orientés, appliquer `1` uniquement sur la case de l'arc.
6. Si la matrice des poids reste nécessaire à Dijkstra/Bellman-Ford, créer une
   nouvelle fonction `buildWeightMatrix(graph)` séparée.
7. Afficher dans l'écran Analyse :
   - « Matrice d'adjacence (0/1) » ;
   - éventuellement « Matrice des poids » uniquement si l'utilisateur a activé
     « Valué ».
8. Mettre à jour les tests existants :
   - graphe valué non orienté `A-B:4` doit donner `[[0,1],[1,0]]` ;
   - graphe orienté `A->B:4` doit donner `[[0,1],[0,0]]`.

## 7. Publication des graphes dans la collection

**Statut : corrigé dans le code.** La publication valide le graphe côté client
avant l'envoi, conserve l'état local, protège les doublons et traduit les
principales erreurs API. Le serveur valide aussi le titre, les sommets et les poids.

### Diagnostic

Le client sait publier via `graphsAPI.publish()` vers `POST /api/graphs`. Le
serveur exige une authentification Bearer. La collection est publique en lecture
mais les graphes ne deviennent publics qu'après publication.

Les échecs peuvent venir d'une session expirée, d'un graphe invalide, d'une URL
serveur incorrecte ou du fait que le graphe n'a jamais été sauvegardé.

### Instructions de correction

1. Vérifier que un graphe local est sauvegardé avant publication.
2. Envoyer `title`, `directed`, `weighted`, `vertices`, `edges`.
3. Ajouter un chargement pendant la publication.
4. Conserver une copie locale après succès et échec.
5. Gérer `401` via la déconnexion globale déjà prévue.
6. Afficher les messages `INVALID_INPUT`, `UNAUTHORIZED` et
   `INTERNAL_ERROR` avec des textes français.
7. Actualiser la collection après publication.
8. Optionnellement, empêcher une deuxième publication du même graphe lorsque
   `remoteId` existe déjà ; proposer « Mettre à jour » si une route PUT est
   ajoutée.

## 8. Tests de régression à exiger

**Statut : couverture automatisée renforcée.** Les 14 familles ci-dessous sont
exercées par Jest, avec quelques cas répartis entre les suites existantes.

Les corrections suivantes doivent échouer avant leur implémentation et réussir
après celle-ci.

```text
1. getHistory(db, userA.id) ne retourne aucune ligne de userB.
2. saveHistory avec userA stocke l'identifiant propriétaire.
3. publier un graphe local puis retrouver sa copie publique.
4. Dijkstra accepte un graphe non orienté valué.
5. Dijkstra non orienté trouve le chemin via une arête inverse.
6. Bellman-Ford accepte un graphe non orienté sans poids négatif.
7. Bellman-Ford non orienté avec poids négatif détecte un circuit négatif.
8. la trace Dijkstra contient une ligne Init, puis une ligne cumulée par passage.
9. chaque calcul Dijkstra cite ancien, candidat et résultat.
10. chaque ligne finale du tableau contient le sommet fixé.
11. le graphe valué A-B:4 produit une matrice d'adjacence [[0,1],[1,0]].
12. le graphe orienté A->B:4 produit une matrice d'adjacence [[0,1],[0,0]].
13. une boucle dans la matrice d'adjacence vaut 1 à la diagonale.
14. la collection reste publique et ne fusionne pas l'historique privé.
```

### Matrice de couverture actuelle

| Exigence | Suite |
|---|---|
| 1. Historique filtré par utilisateur | `historyRepository.test.js` |
| 2. Sauvegarde avec propriétaire | `historyRepository.test.js` |
| 3. Publication puis collection publique | routes API + tests publication |
| 4. Dijkstra non orienté | `shortestPath.test.js` |
| 5. Dijkstra inverse non orienté | `shortestPath.test.js` |
| 6. Bellman-Ford non orienté | `shortestPath.test.js` |
| 7. Circuit négatif sur graphe non orienté | `shortestPath.test.js` |
| 8. Trace cumulative Dijkstra | `shortestPath.test.js` |
| 9. Calculs Dijkstra explicites | `shortestPath.test.js` |
| 10. Sommet fixé dans les lignes | `shortestPath.test.js` |
| 11. Matrice pondérée non orientée en 0/1 | `properties.test.js` |
| 12. Matrice pondérée orientée en 0/1 | `properties.test.js` |
| 13. Boucle diagonale à 1 | `properties.test.js` |
| 14. Collection séparée de l'historique | `historyRepository.test.js`, `graphRepository.test.js` |

## 9. Ordre recommandé d'implémentation

1. Corriger la propriété des historiques et graphes locaux.
2. Corriger la matrice d'adjacence 0/1.
3. Corriger Dijkstra pour les graphes non orientés.
4. Corriger Bellman-Ford pour les graphes non orientés.
5. Remplacer les traces simplifiées par les traces cumulatives exigées.
6. Distinguer clairement publication locale et graphe public.
7. Ajouter les tests de régression ci-dessus.
8. Exécuter la suite Jest, Expo lint et `git diff --check`.
