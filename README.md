# RIGW Judo — App mobile (Sensei & Admin)

Application mobile **React Native (Expo + TypeScript)** donnant aux **Sensei** et **Administrateurs** du club un accès à l'API REST WordPress de [rigw.be](https://www.rigw.be) : planning des cours, effectifs (fiches membres), disponibilités/absences des Sensei et compétitions.

## Architecture en 3 couches

| Couche | Rôle | Où |
|--------|------|-----|
| **1 — App mobile** | UI React Native (cet dépôt) | `rigw-webApp/` |
| **2 — API REST WordPress** | Données (déjà en place) | `https://www.rigw.be/wp-json` — voir [`docs/API.md`](docs/API.md) |
| **3 — Plugins WordPress** | Auth JWT + CORS (à installer **manuellement** via le site) | voir [`docs/WORDPRESS-SETUP.md`](docs/WORDPRESS-SETUP.md) |

> ⚠️ **Avant tout** : lis [`docs/WORDPRESS-SETUP.md`](docs/WORDPRESS-SETUP.md). Sans les plugins JWT + CORS (couche 3), l'app ne pourra pas se connecter. Un **bug bloquant du plugin miniOrange 2FA** y est aussi signalé.

## Stack

- **Expo SDK 54** (workflow managé) + **React Native 0.81** + **React 19** + **TypeScript**
- **React Navigation** (stack + bottom tabs)
- **expo-secure-store** : stockage chiffré du token JWT
- `fetch` natif (aucune dépendance HTTP lourde)

## Fonctionnalités

- 🔐 **Login JWT** (URL d'API configurable depuis l'écran de connexion)
- 🗓️ **Planning** : cours d'une date donnée + Sensei affectés (titulaire/remplaçant, absents barrés, créneaux « à remplacer »)
- 🥋 **Sensei** : disponibilités hebdo (jour × période) + absences à venir
- 👥 **Effectifs** : liste + recherche des fiches, détail (contact d'urgence en priorité, responsables `tel:`/`mailto:`, médical, grade…)
- 🏆 **Compétitions** : liste ; détails complets réservés aux admins (champ `jcc_details`)
- 👤 **Profil** : rôles/capacités, URL d'API, déconnexion

L'affichage des onglets est **piloté par les droits** : Planning/Sensei/Effectifs exigent la capacité `jcr_view_fiches` (Sensei + admins) ; les détails compétitions exigent `manage_options` (admins).

## Démarrer en local

> Prérequis : **Node.js ≥ 18** et l'app **Expo Go** sur ton téléphone (iOS/Android), ou un simulateur.

```bash
cd rigw-webApp
npm install --legacy-peer-deps   # React Navigation 6 ⇒ peer deps souples
npm start                        # QR code → ouvrir dans Expo Go (SDK 54)
# Téléphone hors du réseau / WSL2 : npm run tunnel
# ou: npm run android / npm run ios / npm run web
```

À la première connexion, saisis tes identifiants WordPress. Pour pointer vers un WordPress de test, ouvre **« Réglages avancés (URL API) »** et change l'URL (`…/wp-json`).

## Vérifier le typage

```bash
npm run tsc
```

## Build (APK / IPA)

Via **EAS Build** (compte Expo requis) :

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview   # APK de test
eas build -p ios --profile preview
```

## Structure

```
src/
  api/          client REST + modules (auth, jcr, jsp, jcc)
  auth/         AuthContext (session JWT + rôles)
  components/   UI partagée (Screen, Card, Button, Badge…)
  lib/          helpers (dates, fiche)
  navigation/   RootNavigator + types
  screens/      Login, Planning, Sensei, Fiches(+Detail), Compétitions, Profil
  theme/        charte RIGW
  config.ts     base API + stockage token (SecureStore)
  types.ts      types alignés sur l'API
```
