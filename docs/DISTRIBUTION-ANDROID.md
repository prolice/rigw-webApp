# Distribution Android auto-hébergée (sans store)

Diffuser l'app **RIGW Judo** en `.apk` téléchargeable depuis **rigw.be**, sans passer par le Google Play Store.

> Pas de compte Google Play requis. Aucun frais. Seul un compte **Expo gratuit** suffit pour builder.

## Vue d'ensemble

```
[ eas build ]  →  rigw-judo.apk  →  [ médiathèque WordPress ]  →  page rigw.be/app/  →  QR code
```

- **URL stable de l'APK** : `https://www.rigw.be/app/rigw-judo.apk` (toujours la dernière version)
- **Page d'atterrissage** : `https://www.rigw.be/app/` (bouton + instructions + QR)
- **QR code** : `dist/qr-download.png` → pointe vers la page d'atterrissage

---

## Étape 1 — Builder l'APK

```bash
npm install -g eas-cli
eas login
eas init                                   # une seule fois (crée le projectId)
eas build -p android --profile release-apk
```

EAS compile dans le cloud puis donne un lien. **Télécharge le `.apk`** depuis ce lien
et renomme-le `rigw-judo.apk`.

> ⚠️ **Keystore** : à la 1re fois, EAS génère et conserve la clé de signature. Garde le même
> keystore pour toutes les versions — sinon les utilisateurs ne pourront pas installer la mise
> à jour par-dessus l'ancienne (Android refuse un APK signé par une autre clé).

---

## Étape 2 — Autoriser les .apk dans WordPress

WordPress bloque l'upload des `.apk` par défaut. Ajoute le contenu de
[`dist/wordpress-apk-snippet.php`](../dist/wordpress-apk-snippet.php) dans le `functions.php`
du thème actif, ou via un plugin « Code Snippets ».

---

## Étape 3 — Publier le fichier et la page

1. **Médiathèque** → téléverse `rigw-judo.apk` et `dist/qr-download.png`.
   - Pour garder l'URL stable `…/app/rigw-judo.apk`, le plus simple est de déposer le fichier
     par FTP/gestionnaire de fichiers dans un dossier `/app/` à la racine du site, plutôt que la
     médiathèque (qui range par `/wp-content/uploads/AAAA/MM/`). Sinon, mets simplement le lien
     réel de la médiathèque dans la page.
2. **Crée la page** `rigw.be/app` : colle le contenu de
   [`dist/download-page.html`](../dist/download-page.html) dans un bloc **« HTML personnalisé »**
   et remplace `{{APK_URL}}`, `{{VERSION}}`, `{{TAILLE_MB}}` ainsi que le `src` du QR.

---

## Étape 4 — Tester

1. Scanne `qr-download.png` avec un téléphone Android → la page s'ouvre.
2. Bouton **Télécharger** → Android propose d'installer (autoriser « sources inconnues »).
3. L'app s'installe, l'icône RIGW apparaît, l'ouverture mène à l'écran de connexion.

---

## Publier une mise à jour

1. Monte `"version"` (et idéalement `android.versionCode`) dans `app.json`.
   - `versionCode` **doit augmenter** à chaque build pour qu'Android accepte la mise à jour.
2. `eas build -p android --profile release-apk` (même keystore automatiquement).
3. Remplace `rigw-judo.apk` sur le serveur + mets à jour `{{VERSION}}` sur la page.
4. Les utilisateurs reviennent sur `rigw.be/app/`, retéléchargent → la mise à jour s'installe par-dessus.

> 💡 **Plus tard** : pour éviter aux utilisateurs de retélécharger l'APK à chaque correctif JS,
> on peut ajouter **EAS Update** (mises à jour OTA). Le natif (nouvelles libs/permissions)
> nécessitera toujours un nouvel APK.

---

## Limites à connaître

- **Pas de mise à jour automatique** : l'utilisateur doit revenir télécharger (sauf EAS Update pour le JS).
- **Avertissements Android** : « sources inconnues » + éventuellement un message Play Protect au 1er lancement (normal pour un APK hors store).
- **iOS impossible ainsi** : aucun équivalent à l'APK. iOS exigera un compte Apple Developer (TestFlight ou App Store).
