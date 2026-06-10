# Couche 3 — Configuration WordPress (à faire manuellement sur le site)

L'app mobile (couche 1) parle à l'API REST (couche 2) **par token JWT**. WordPress ne fournit pas JWT nativement : il faut installer **2 plugins** et ajouter quelques lignes de configuration. Tout se fait depuis l'admin du site `rigw.be` (et un accès FTP/gestionnaire de fichiers pour `wp-config.php` / `.htaccess`).

---

## 1. Plugin JWT — « Simple JWT Login » (celui installé sur rigw.be)

**Plugin :** *Simple JWT Login* (Nicu Micle), namespace `simple-jwt-login/v1/`.
L'app échange identifiants → JWT via **`POST /simple-jwt-login/v1/auth`**, puis envoie le token en `Authorization: Bearer <jwt>` sur toutes les routes.

> ✅ État constaté sur la capture de réglages : Algorithme **HS256**, **JWT Verification Key** définie (100%), recherche du JWT dans le **Header `Authorization`** = **On**, et **« All WordPress endpoints checks for JWT authentication » coché**. C'est exactement ce qu'il faut pour que `wp/v2/users/me`, `jcr/v1/*`, `jsp/v1/*` reconnaissent le token. Reste à valider les 2 points ci-dessous.

### a) Activer la génération de token (`/auth`)
Onglet **« Authentication »** (ou « Login Settings ») du plugin :
- **Allow Authentication** = **Yes** (sinon `/auth` renvoie une erreur « Authentication is not enabled »).
- **JWT login type** : choisir **Email** *ou* **WordPress username** selon ce que les Sensei/Admins saisiront. L'app envoie l'identifiant dans les deux champs (`email` et `username`), donc l'important est que la valeur saisie corresponde au type choisi.
- **Auth Code (AUTH KEY) requis** : laisser **désactivé** pour l'auth par mot de passe. (Si un Auth Code est imposé côté plugin, il faudra l'ajouter au corps de la requête dans `src/api/auth.ts` — me le signaler.)
- Vérifier que **REQUEST / Header** restent autorisés (déjà On sur la capture).

### b) En-tête `Authorization` transmis à PHP (Apache)
Pour que `Bearer` arrive jusqu'à PHP, à la racine du site dans `.htaccess`, **au-dessus** de `# BEGIN WordPress` :

```apache
RewriteEngine on
RewriteCond %{HTTP:Authorization} ^(.*)
RewriteRule ^(.*) - [E=HTTP_AUTHORIZATION:%1]
```
(Nginx : `fastcgi_param HTTP_AUTHORIZATION $http_authorization;` dans la conf PHP.)

### c) Tester
```bash
# Login type = Email :
curl -X POST "https://www.rigw.be/wp-json/simple-jwt-login/v1/auth" \
  -H "Content-Type: application/json" \
  -d '{"email":"MON_EMAIL","password":"MON_MDP"}'
# → {"success":true,"data":{"jwt":"eyJ…"}}

# Puis vérifier le token sur une route protégée :
curl "https://www.rigw.be/wp-json/wp/v2/users/me" \
  -H "Authorization: Bearer eyJ…"
```
> Si `/wp-json/…` renvoie 404 (permaliens non « jolis »), utilise la forme `?rest_route=` :
> `https://www.rigw.be/?rest_route=/simple-jwt-login/v1/auth`. **L'app accepte les deux** : il suffit de mettre `https://www.rigw.be/?rest_route=` comme « URL API » dans les Réglages avancés du login (au lieu de `…/wp-json`).

---

## 2. CORS — autoriser l'app à appeler l'API

Requis surtout pour la cible **web** (`expo start --web`) ; sur **mobile natif** (Expo Go / build) il n'y a pas de politique CORS de navigateur.

- **Simple JWT Login** possède son propre onglet **CORS** (« General / CORS ») : activer `Access-Control-Allow-Origin`, `Access-Control-Allow-Headers` (inclure **`Authorization`** et `Content-Type`), `Access-Control-Allow-Methods`.
- Pour couvrir TOUTES les routes (jcr/v1, jsp/v1, wp/v2) tu peux aussi installer un plugin dédié **« WP CORS »** / **« Enable CORS »** :

```
Access-Control-Allow-Origin:  *        (ou l'origine exacte de l'app web)
Access-Control-Allow-Headers: Authorization, Content-Type
Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS
```

> Sécurité : en production, restreins `Allow-Origin` à l'origine réelle dès que l'app web a un domaine fixe.

---

## ⚠️ 3. À surveiller — bug latent miniOrange 2FA

`resources/debug.log` montre une **erreur fatale** du plugin **miniOrange 2FA** :

```
PHP Fatal error: Call to a member function get_client_ip() on null
in .../miniorange-2-factor-authentication/handler/class-mo2f-main-handler.php:661
… apply_filters('authenticate', NULL, 'christophe', …)
```

Ce crash survient sur le filtre WordPress **`authenticate`** (ici déclenché par l'ancien plugin Swagger en Basic-Auth). **Simple JWT Login vérifie le mot de passe sans repasser par ce filtre `authenticate`**, donc le login `/auth` ne devrait *pas* être impacté. Mais le bug reste latent :

- Si le test `curl` du point 1c renvoie une **500** → c'est probablement ce bug. Solution : **mettre à jour** ou **désactiver** miniOrange 2FA.
- Idéalement, corriger/màj le plugin pour assainir toute la chaîne d'auth.

---

## 3. Droits & comptes (déjà en place côté plugins)

L'app lit les capacités via `GET /wp/v2/users/me?context=edit` et en déduit l'accès :

| Accès app | Capacité WP | Détenue par |
|-----------|-------------|-------------|
| Planning, Sensei, Effectifs (fiches) | `jcr_view_fiches` | rôle **Sensei** (`jcr_sensei`) + administrateurs |
| Détails compétitions + inscriptions | `manage_options` | **administrateurs** |

Routes verrouillées côté serveur (renvoient **401/403** sans la capacité) — voir [`API.md`](API.md) :
- `jcr/v1/fiches*`, `wp/v2/jcr_group` → `jcr_view_fiches`
- `wp/v2/jcc_registration`, champ `jcc_details` → `manage_options`
- `jsp/v1/*` → `jcr_view_fiches`

Pour donner l'accès à un entraîneur : lui attribuer le rôle **Sensei** (créé par le plugin *Judo Club Roster*) ou l'ajouter comme Sensei d'un cours.

---

## 4. Droits & comptes (déjà en place côté plugins)

L'app lit les capacités via `GET /wp/v2/users/me?context=edit` et en déduit l'accès :

| Accès app | Capacité WP | Détenue par |
|-----------|-------------|-------------|
| Planning, Sensei, Effectifs (fiches) | `jcr_view_fiches` | rôle **Sensei** (`jcr_sensei`) + administrateurs |
| Détails compétitions + inscriptions | `manage_options` | **administrateurs** |

Pour donner l'accès à un entraîneur : lui attribuer le rôle **Sensei** (créé par *Judo Club Roster*) ou l'ajouter comme Sensei d'un cours.

---

## Récapitulatif checklist

- [ ] **1a.** Simple JWT Login : **Allow Authentication = Yes**, login type (email/username), pas d'Auth Code obligatoire
- [ ] **1b.** Règle `.htaccess` pour transmettre `Authorization` à PHP
- [ ] **1c.** Test `curl /auth` → `{"success":true,"data":{"jwt":…}}` puis `users/me` avec le Bearer
- [ ] **2.** CORS activé (onglet Simple JWT Login et/ou plugin WP CORS) — pour la cible web
- [ ] **3.** miniOrange 2FA : à màj/désactiver **si** le test `/auth` renvoie 500
- [ ] **4.** Comptes Sensei/Admin avec les bonnes capacités
