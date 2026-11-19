# Scénarios de démonstration

## Scénario 1 — Création et analyse

1. Créer le graphe non orienté `A-B`, `B-C`, `C-A`.
2. Sauvegarder sous `Triangle`.
3. Ouvrir **Analyse**.
4. Montrer les degrés 2, la connexité, la complétude et la matrice.
5. Ouvrir **Historique** et afficher le résultat sauvegardé.

**Résultat attendu :** le graphe et l'analyse sont disponibles localement.

## Scénario 2 — Dijkstra

Créer le graphe orienté valué suivant :

```text
S->A:4
S->B:2
B->A:1
A->C:3
B->C:5
```

Choisir `S` comme source et `C` comme destination. Afficher le chemin
`S → B → A → C`, le coût `6`, puis avancer dans le tableau d'itérations.

## Scénario 3 — Bellman-Ford et poids négatif

Créer :

```text
A->B:2
B->C:-1
A->C:5
```

Dijkstra affiche son rejet des poids négatifs. Bellman-Ford calcule le chemin
`A → B → C`, de coût `1`.

## Scénario 4 — Coloration et examens

Saisir les examens `C, G, I, M, D` et les conflits :

```text
C-I
C-M
C-G
G-I
G-M
I-D
M-D
```

Le planning produit trois périodes.

## Scénario 5 — Collection et hors ligne

1. Publier un graphe depuis **Mes Graphes**.
2. Le retrouver dans **Collection**.
3. L'importer localement.
4. Couper le serveur.
5. Ouvrir **Historique** et rouvrir le graphe.

**Résultat attendu :** le calcul local fonctionne et la collection affiche un
bandeau de serveur indisponible.
