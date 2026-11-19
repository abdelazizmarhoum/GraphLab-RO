# Répartition des tâches

Cette fiche associe les livrables aux domaines du projet. Les noms peuvent être
remplacés par ceux des membres de l'équipe avant la remise finale.

| Domaine | Fichiers principaux | Livrables |
|---|---|---|
| Fondations et modèle | `src/graph/`, `src/db/migrations.js` | Format canonique, validation, SQLite |
| Authentification et serveur | `backend/src/`, `src/utils/authService.js` | API, JWT, session locale |
| Éditeur | `src/screens/EditorScreen.js`, `src/components/GraphCanvas.js` | Création, import, sauvegarde |
| Analyse | `src/algorithms/properties.js`, `src/screens/AnalyseScreen.js` | Propriétés et matrice |
| Plus courts chemins | `src/algorithms/dijkstra.js`, `bellmanFord.js` | Traces et chemins |
| Coloration | `src/algorithms/coloring.js`, `ColoringScreen.js` | Couleurs et examens |
| Intégration | `src/screens/HistoryScreen.js`, `CollectionScreen.js` | Historique, collection, hors ligne |
| Qualité et documentation | `src/__tests__/`, `documentation/` | Tests, rapport, guide et démonstration |

Avant la remise, compléter la colonne des responsables dans le rapport de
groupe et joindre les captures d'écran des scénarios de démonstration.
