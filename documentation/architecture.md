# Architecture technique

## Vue d'ensemble

GraphLab RO est une application Expo/React Native organisée en deux parties :

```text
Application mobile
  ├─ écrans et navigation React Navigation
  ├─ Zustand : état du graphe et de la session
  ├─ algorithmes locaux : propriétés, chemins, coloration
  ├─ SQLite : graphes, brouillons, historique, session, paramètres
  └─ Axios : authentification et collection partagée

Serveur Express
  ├─ /api/auth : inscription, connexion, utilisateur courant
  ├─ /api/graphs : collection paginée et publication
  ├─ /api/health : disponibilité
  └─ PostgreSQL : utilisateurs et graphes publiés
```

Le serveur ne calcule aucun algorithme. Les calculs sont locaux afin de rester
disponibles hors ligne.

## Format canonique

Toutes les couches utilisent le même objet :

```json
{
  "directed": true,
  "weighted": true,
  "vertices": ["A", "B"],
  "edges": [{ "from": "A", "to": "B", "weight": 4 }]
}
```

Les graphes non valués utilisent `weight: null`.

## Navigation

- `AuthStack` : authentification.
- `MainTabs` : Graphes, Collection, Historique et Paramètres.
- `GraphesStack` : Mes Graphes, Éditeur, Analyse, Plus Court Chemin et
  Coloration.

## Persistance

SQLite contient `saved_graphs`, `computation_history`, `graph_drafts`,
`session` et `app_settings`. Le JWT est également protégé par
`expo-secure-store`. PostgreSQL contient uniquement les utilisateurs et les
graphes publiés.

## Contrat API

| Méthode | Route | Authentification | Fonction |
|---|---|---|---|
| POST | `/api/auth/register` | Non | Créer un compte |
| POST | `/api/auth/login` | Non | Ouvrir une session |
| GET | `/api/auth/me` | Bearer | Lire l'utilisateur |
| GET | `/api/graphs?limit&offset` | Non | Lister la collection |
| GET | `/api/graphs/:id` | Non | Lire un graphe public |
| POST | `/api/graphs` | Bearer | Publier un graphe |
| GET | `/api/health` | Non | Vérifier le serveur |

Les erreurs retournent un `code` stable et un message lisible.

## Limites connues

- La coloration exacte et la recherche hamiltonienne sont bornées à 12 sommets.
- Cytoscape est affiché dans une WebView ; le rendu dépend de la disponibilité
  de sa ressource de visualisation.
- La collection et la publication exigent un serveur accessible.
