# Phase 8 — Tests, robustesse et mode hors ligne

**Statut :** ✅ Terminée

## Couverture automatisée

La suite Jest couvre désormais :

| Domaine | Vérifications |
|---|---|
| Modèle et validation | graphe vide, champs invalides, sommets dupliqués, boucles, poids manquants, matrice non carrée et asymétrique |
| Parseurs | listes d'arêtes et matrices, formats invalides, poids négatifs |
| Propriétés | degrés, connexité, cycles, classification eulérienne/hamiltonienne et matrice |
| Plus courts chemins | Dijkstra, Bellman-Ford, poids nuls/négatifs et circuits négatifs |
| Coloration | K4, planning à trois périodes, conflits invalides et limite de 12 sommets |
| Persistance | CRUD local, brouillons, session et relecture historique avec trace |
| Robustesse | graphe vide, sommet isolé, boucle, entrée invalide et sommet inexistant |

## Scénarios hors ligne et erreurs

- Les calculs sont exécutés localement et restent disponibles sans serveur.
- L'historique est lu depuis SQLite et permet de rouvrir le graphe hors ligne.
- La collection affiche un bandeau de serveur indisponible et propose une
  nouvelle tentative.
- La publication et l'import affichent une erreur explicite sans masquer le
  résultat local ni supprimer le brouillon.
- Les limites algorithmiques sont signalées à l'utilisateur, notamment pour
  Hamiltonien et coloration au-delà de 12 sommets.

## Résultat

La suite complète passe avec **102 tests**. Expo lint passe sans erreur ; les
avertissements restants concernent des fichiers existants hors de cette phase.

Les tests manuels recommandés avant la présentation sont listés dans
`PHASES.txt` : mode avion, serveur injoignable, saisies invalides et token
expiré.
