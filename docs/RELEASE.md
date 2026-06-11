# Release Android & iOS — RIGW Judo

Guide de publication de l'app **RIGW Judo** (Expo / React Native) sur le **Google Play Store** et l'**Apple App Store**, via **EAS** (Expo Application Services).

> En *managed workflow* Expo, on ne compile pas localement avec Android Studio / Xcode.
> EAS compile dans le cloud (`eas build`) puis téléverse aux stores (`eas submit`).

---

## 1. Prérequis (à faire une seule fois)

### Comptes
| Service | Lien | Coût | Note |
|---------|------|------|------|
| Compte Expo | https://expo.dev | Gratuit | Quota de builds gratuit, sinon ~29 $/mois |
| Google Play Console | https://play.google.com/console | **25 $ une fois** | Inscription développeur |
| Apple Developer Program | https://developer.apple.com/programs | **99 $/an** | Obligatoire pour publier sur l'App Store |

### Outils locaux
```bash
npm install -g eas-cli
eas login                 # avec ton compte Expo
eas whoami                # vérifie la connexion
```

### Lier le projet à Expo (crée le projectId)
```bash
eas init
```
Cela ajoute `extra.eas.projectId` dans `app.json`. **Commit ce changement.**

---

## 2. Builds de test (recommandé avant la prod)

### Android — APK installable directement
```bash
eas build --platform android --profile preview
```
EAS renvoie un lien ; télécharge l'`.apk` et installe-le sur un téléphone Android (active « sources inconnues »). Idéal pour faire tester par les Senseis avant publication.

### iOS — test sur appareil
Le test iOS exige soit un build *internal distribution* (l'UDID des appareils doit être enregistré), soit **TestFlight** (voir §4). Le plus simple :
```bash
eas build --platform ios --profile production
```
puis distribution via TestFlight.

---

## 3. Builds de production

```bash
# Les deux plateformes d'un coup
eas build --platform all --profile production

# Ou séparément
eas build --platform android --profile production   # → AAB (Android App Bundle)
eas build --platform ios --profile production       # → IPA
```

**Gestion des signatures :**
- **Android** : à la première fois, EAS propose de générer le *keystore* et le garde en sécurité. ⚠️ Ne le perds jamais — c'est lui qui identifie l'app sur le Play Store.
- **iOS** : EAS peut gérer automatiquement certificats + provisioning profiles (il demande tes identifiants Apple, idéalement avec une *App Store Connect API Key*).

> Le profil `production` utilise `autoIncrement` + `appVersionSource: "remote"` (voir `eas.json`).
> EAS incrémente donc tout seul le `versionCode` (Android) / `buildNumber` (iOS) à chaque build.
> Pour une **nouvelle version visible par l'utilisateur**, monte `version` dans `app.json` (ex. `1.0.0` → `1.1.0`).

---

## 4. Soumission aux stores

### Android (Google Play)
1. Sur la Play Console : crée l'application « RIGW Judo », remplis la fiche store (description, captures d'écran, icône 512×512, bannière, politique de confidentialité, classification de contenu, questionnaire « Data safety »).
2. Pour la **toute première** soumission, il faut souvent téléverser un AAB manuellement une fois, ou configurer un *service account* Google pour `eas submit`. Voir https://docs.expo.dev/submit/android/
3. Ensuite :
```bash
eas submit --platform android --latest
```
Le profil `submit.production.android.track = "internal"` envoie d'abord en **test interne** (pas en prod direct) — promeus vers « production » depuis la Play Console quand tu es prêt.

### iOS (App Store)
1. Sur https://appstoreconnect.apple.com : crée l'app avec le bundle ID `be.rigw.judo`, remplis la fiche (description, captures par taille d'écran, mots-clés, URL de confidentialité, catégorie).
2. Téléverse le build :
```bash
eas submit --platform ios --latest
```
3. Le build apparaît dans **TestFlight** (test) puis tu le soumets en **revue Apple** depuis App Store Connect. La revue prend généralement 1–3 jours.

---

## 5. Mises à jour ultérieures

### Nouvelle version native (changement de code natif, libs, permissions)
```bash
# 1. Monter "version" dans app.json (ex. 1.1.0)
# 2. Rebuild + resubmit
eas build --platform all --profile production
eas submit --platform all --latest
```

### Mise à jour OTA (JS/TS uniquement, sans repasser par les stores)
Pour pousser un correctif JS instantanément sans nouvelle revue store, on peut ajouter **EAS Update** :
```bash
npx expo install expo-updates
eas update:configure
eas update --branch production --message "Correctif X"
```
> Utile pour les bugfixes UI/logique. Ne fonctionne **pas** pour un changement natif (nouvelle lib native, permission, version SDK).

---

## 6. Checklist avant chaque publication

- [ ] `npx tsc --noEmit` passe sans erreur
- [ ] `npx expo-doctor` ne signale rien de bloquant
- [ ] `version` dans `app.json` incrémentée si release utilisateur
- [ ] `extra.defaultApiBase` pointe bien sur la **prod** (`https://www.rigw.be/wp-json`)
- [ ] API joignable en HTTPS avec certificat valide
- [ ] Testé sur un APK `preview` réel avant la prod
- [ ] Icônes & splash corrects (voir note ci-dessous)
- [ ] Politique de confidentialité en ligne (exigée par les deux stores)
- [ ] Captures d'écran préparées pour les deux stores

---

## 7. ⚠️ Note sur les icônes

Les icônes (`assets/icon.png`, `assets/adaptive-icon.png`, `assets/splash.png`) ont été
**générées automatiquement à partir du logo de marque** (`website-design/.../brand/rigw-logo-transparent.png`),
qui est en **basse résolution (200×295)**. Elles permettent aux builds de passer mais
seront un peu floues.

**Avant publication store**, remplace-les par des PNG haute résolution :
- `icon.png` : **1024×1024**, sans transparence, sans coins arrondis (iOS les arrondit)
- `adaptive-icon.png` : **1024×1024**, logo centré dans la zone de sécurité (~66 % central), fond transparent
- `splash.png` : logo centré, fond `#0A0A0A`

Outil pratique : https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/
