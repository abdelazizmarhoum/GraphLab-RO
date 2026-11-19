# Guide utilisateur

## Installation et démarrage

```bash
npm install
npm start
```

Pour la collection partagée, démarrer également PostgreSQL et le serveur :

```bash
cd backend
npm install
npm run db:migrate
npm start
```

Renseigner l'URL de l'API dans **Paramètres** lorsque le téléphone utilise une
adresse réseau différente de `localhost`.

## Créer un graphe

1. Ouvrir **Graphes** puis **Nouveau graphe**.
2. Ajouter des sommets et des arêtes dans l'éditeur visuel.
3. Activer **Orienté** ou **Valué** selon l'exercice.
4. Utiliser **Importer** pour saisir une liste (`A-B`, `A->B:4`) ou une
   matrice d'adjacence.
5. Donner un nom et appuyer sur **Sauvegarder**.

Un brouillon est sauvegardé automatiquement. Il peut être restauré lors d'une
nouvelle ouverture de l'éditeur.

## Analyser un graphe

Depuis l'éditeur, ouvrir **Analyse**. L'écran affiche l'ordre, les degrés, la
connexité, la complétude, les classifications eulérienne et hamiltonienne,
ainsi que la matrice d'adjacence.

## Calculer un plus court chemin

1. Ouvrir **Plus Court Chemin**.
2. Choisir Dijkstra ou Bellman-Ford.
3. Renseigner la source et la destination.
4. Lire le chemin, le coût et le tableau d'itérations.

Dijkstra refuse les poids négatifs ; utiliser Bellman-Ford dans ce cas.

## Colorer et planifier des examens

Dans **Coloration** :

- **Coloration pure** calcule les classes stables et le nombre chromatique.
- **Planification d'examens** accepte les examens et les conflits, puis
  transforme chaque couleur en période.

La coloration exacte est limitée à 12 sommets.

## Historique et mode hors ligne

L'onglet **Historique** conserve les calculs localement. Appuyer sur une entrée
pour afficher son résultat et sa trace, puis sur **Rouvrir le graphe hors ligne**
pour reprendre le graphe dans l'éditeur.

Les calculs et les graphes locaux restent accessibles sans serveur. Seules la
collection et la publication nécessitent une connexion.
