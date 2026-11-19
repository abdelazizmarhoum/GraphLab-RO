# Phase 2 — Backend : authentification + collection partagée

**Durée :** Semaine 2  
**Statut :** ✅ Terminée  
**Tests :** 45/45 ✅ (38 Phase 1 + 7 nouveaux)

---

## Objectif

Brancher le serveur Express sur le client React Native : session locale persistante (SQLite + SecureStore), client HTTP Axios, service d'authentification, et tous les écrans associés (Auth, Paramètres, Collection, placeholders des onglets). L'application démarre connectée sans réseau si un token valide existe localement.

---

## Ce qui a été fait

### 1. Repository de session — `src/db/sessionRepository.js`

Couche d'accès à la table `session` SQLite et à `expo-secure-store`.

**Stratégie double stockage :**
- **SQLite** : fallback hors-ligne, lu au démarrage sans SecureStore.
- **expo-secure-store** : stockage chiffré du token sur l'appareil.

**Fonctions exportées :**

| Fonction | Description |
|---|---|
| `saveSession(db, { userId, email, name, token, expiresAt })` | Insère ou remplace la session dans SQLite + SecureStore |
| `loadSession(db)` | Lit la session depuis SQLite (retourne `null` si absente) |
| `clearSession(db)` | Supprime la session de SQLite et de SecureStore |
| `isSessionValid(expiresAt)` | Vérifie si la date d'expiration est dans le futur (sans vérifier la signature JWT) |
| `saveTokenSecure(token)` | Écrit le token dans SecureStore (silencieux en cas d'échec) |
| `getTokenSecure()` | Lit le token depuis SecureStore |
| `deleteTokenSecure()` | Supprime le token de SecureStore |

**Comportement hors-ligne :** les opérations SecureStore sont enveloppées dans `try/catch` — un échec (émulateur, appareil non supporté) n'empêche pas le fonctionnement via SQLite.

---

### 2. Repository de paramètres — `src/db/settingsRepository.js`

Accès à la table `app_settings` SQLite.

| Fonction | Description |
|---|---|
| `getSetting(db, key, defaultValue)` | Lit une valeur par clé |
| `setSetting(db, key, value)` | Écrit ou met à jour une valeur |
| `getServerUrl(db)` | Raccourci → clé `server_url` |
| `setServerUrl(db, url)` | Raccourci → met à jour `server_url` |

---

### 3. Client HTTP — `src/utils/api.js`

Instance Axios partagée avec configuration dynamique.

**Fonctions de configuration :**

| Fonction | Description |
|---|---|
| `setBaseURL(url)` | Met à jour l'URL de base (appelée au démarrage et depuis Paramètres) |
| `setAuthToken(token)` | Injecte ou retire le header `Authorization: Bearer <token>` |
| `setUnauthorizedHandler(fn)` | Enregistre le callback appelé sur toute réponse 401 |

**Intercepteur 401 global :** toute réponse 401 du serveur déclenche automatiquement le callback (vide la session, déconnecte l'utilisateur), sans que chaque écran ait à le gérer individuellement.

**APIs exposées :**

```js
// Authentification
authAPI.register(email, password, name)  // POST /auth/register
authAPI.login(email, password)            // POST /auth/login
authAPI.me()                              // GET  /auth/me

// Collection partagée
graphsAPI.list(limit, offset)            // GET  /graphs?limit&offset
graphsAPI.get(id)                        // GET  /graphs/:id
graphsAPI.publish(graph)                 // POST /graphs

// Santé du serveur
healthAPI.check()                        // GET  /health (timeout 3s)
```

---

### 4. Service d'authentification — `src/utils/authService.js`

Coordonne API REST ↔ SQLite ↔ SecureStore ↔ header Axios. Toutes les fonctions reçoivent l'instance `db` en paramètre (testables sans contexte React).

| Fonction | Description |
|---|---|
| `register(db, email, password, name)` | Appelle l'API, persiste la session, configure Axios. Retourne `{ user, token }` |
| `login(db, email, password)` | Idem pour la connexion |
| `logout(db)` | Vide SQLite, SecureStore et le header Axios |
| `restoreSession(db)` | Lit SQLite au démarrage, vérifie la validité du token, configure Axios si valide. Retourne la session ou `null` |

**Extraction de l'expiration JWT :** décode le payload base64 du token pour lire `exp` sans vérifier la signature (vérification réelle uniquement côté serveur).

---

### 5. Écran Authentification — `src/screens/AuthScreen.js`

Formulaire unique basculant entre connexion et inscription.

**Champs :**
- Prénom/nom (inscription uniquement)
- Email
- Mot de passe

**Validation locale (avant l'appel API) :**
- Champs obligatoires remplis
- Mot de passe ≥ 6 caractères

**Gestion des erreurs serveur :**

| Code API | Message affiché |
|---|---|
| `INVALID_CREDENTIALS` | Email ou mot de passe incorrect |
| `EMAIL_TAKEN` | Email déjà utilisé, invitation à se connecter |
| `INVALID_INPUT` | Message du serveur |
| Pas de réponse | Serveur inaccessible — message avec renvoi vers Paramètres |
| Autre | Message générique |

**UX :**
- `KeyboardAvoidingView` + `ScrollView` pour éviter le masquage du formulaire par le clavier.
- Bouton désactivé et `ActivityIndicator` pendant le chargement.
- Bascule connexion/inscription réinitialise le formulaire.
- Note hors-ligne visible en bas : les calculs restent accessibles sans réseau.

---

### 6. Écran Paramètres — `src/screens/SettingsScreen.js`

**Section Compte :**
- Affiche le nom et l'email de l'utilisateur connecté.
- Bouton de déconnexion avec `Alert` de confirmation (les graphes locaux sont conservés).

**Section Serveur :**
- Champ de saisie pour modifier l'URL de l'API.
- Sauvegarde dans `app_settings` SQLite et met à jour Axios immédiatement.
- Confirmation visuelle « ✓ Sauvegardé » pendant 2 secondes.

**Section À propos :**
- Nom de l'application, version, module académique.

---

### 7. Écran Collection — `src/screens/CollectionScreen.js`

Affiche les graphes publics depuis `GET /api/graphs`.

- `FlatList` paginée (limite 20 par défaut).
- Affiche : titre, auteur, orienté/non orienté, valué/non valué.
- État de chargement avec `ActivityIndicator`.
- État d'erreur avec bouton « Réessayer ».
- Message si la collection est vide.

> L'import local et la publication seront complétés en Phase 7.

---

### 8. Écrans placeholder

| Écran | Fichier | Complété en |
|---|---|---|
| Mes Graphes | `src/screens/MyGraphsScreen.js` | Phase 3 |
| Historique | `src/screens/HistoryScreen.js` | Phase 7 |

---

### 9. Navigation — `src/navigation/AppNavigator.js`

**Structure :**
```
NavigationContainer
├── AuthNavigator (Stack)        ← si !isAuthenticated
│   └── AuthScreen
└── MainTabNavigator (BottomTab) ← si isAuthenticated
    ├── Graphes     → MyGraphsScreen
    ├── Collection  → CollectionScreen
    ├── Historique  → HistoryScreen
    └── Paramètres  → SettingsScreen
```

**Principes :**
- La bascule Auth ↔ Tabs est entièrement pilotée par `authStore.isAuthenticated` — aucune navigation impérative (`navigation.navigate`, `navigation.reset`).
- Un écran de chargement (`ActivityIndicator`) s'affiche pendant `isLoading = true` (restauration de session au démarrage).
- Les headers sont stylisés (fond blanc, titre en gras, couleur primaire `#1a56db`).

---

### 10. Point d'entrée — `App.js`

**Flux de démarrage :**

```
App monte
  └── SQLiteProvider (onInit)
        ├── PRAGMA WAL + foreign_keys
        ├── CREATE TABLE IF NOT EXISTS × 5
        └── INSERT OR IGNORE app_settings (valeurs par défaut)
              └── AppBootstrap (useEffect)
                    ├── getServerUrl(db) → setBaseURL(url)
                    ├── setUnauthorizedHandler(...)
                    └── restoreSession(db)
                          ├── Session valide → authLogin(user, token)
                          └── Pas de session → setLoaded()
```

**`SQLiteProvider`** de `expo-sqlite` fournit la DB à toute l'arborescence via `useSQLiteContext()`. Les migrations sont exécutées dans le callback `onInit`, garantissant que toutes les tables existent avant le premier rendu.

---

### 11. Tests — 7 nouveaux tests

#### `src/__tests__/authService.test.js`

**`isSessionValid` (3 tests) :**
- Retourne `true` si la date est dans le futur
- Retourne `false` si la date est passée
- Retourne `false` sur valeur vide / null / undefined

**`sessionRepository` (4 tests) :**
- `saveSession` appelle `runAsync` avec les bons paramètres
- `loadSession` retourne la session sauvegardée
- `loadSession` retourne `null` si aucune session
- `clearSession` supprime la session (vérifiée par `loadSession` → `null`)

---

## Flux complet Auth (récapitulatif)

```
┌─────────────────────────────────────────────────────────────────┐
│  Démarrage de l'app                                             │
│    SQLiteProvider.onInit → tables créées                        │
│    AppBootstrap → restoreSession(db)                            │
│      ├── Token valide → authStore.login() → MainTabs            │
│      └── Pas de token → authStore.setLoaded() → AuthScreen      │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  Connexion (AuthScreen)                                         │
│    Saisie email + mot de passe → handleSubmit()                 │
│    authService.login(db, email, password)                       │
│      → authAPI.login() → POST /api/auth/login                  │
│      → saveSession(db, ...) → SQLite + SecureStore              │
│      → setAuthToken(token) → Axios header                       │
│    authStore.login(user, token) → isAuthenticated = true        │
│    AppNavigator bascule automatiquement vers MainTabs           │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  Déconnexion (SettingsScreen)                                   │
│    Alert.alert confirmation                                     │
│    authService.logout(db)                                       │
│      → clearSession(db) → SQLite + SecureStore vidés           │
│      → setAuthToken(null) → Axios header retiré                 │
│    authStore.logout() → isAuthenticated = false                 │
│    AppNavigator bascule automatiquement vers AuthScreen         │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  Token expiré (intercepteur Axios)                              │
│    Réponse 401 du serveur                                       │
│    → unauthorizedHandler() → clearSession(db) + authLogout()   │
│    AppNavigator bascule vers AuthScreen, session locale gardée  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Fichiers créés

```
src/db/sessionRepository.js
src/db/settingsRepository.js
src/utils/api.js
src/utils/authService.js
src/screens/AuthScreen.js
src/screens/CollectionScreen.js
src/screens/HistoryScreen.js      (placeholder)
src/screens/MyGraphsScreen.js     (placeholder)
src/screens/SettingsScreen.js
src/navigation/AppNavigator.js
src/__tests__/authService.test.js
App.js                            (réécrit)
```
