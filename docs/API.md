# Couche 2 — Référence API REST (consommée par l'app)

Base : `https://www.rigw.be/wp-json`. Sources : `resources/swagger-jcr.json`, `resources/swagger-jsp.json`, `resources/swagger-wp-v2.json` + code des plugins JCR/JSP/JCC.

Toutes les routes ci-dessous (sauf login) exigent l'en-tête `Authorization: Bearer <token>`.

## Authentification (plugin « Simple JWT Login »)

| Méthode | Route | Corps | Réponse |
|---------|-------|-------|---------|
| `POST` | `/simple-jwt-login/v1/auth` | `{username, password}` (ou `{email, password}`) | `{success:true, data:{jwt:"eyJ…"}}` ; erreur : `{success:false, data:{message, errorCode}}` (HTTP 400, errorCode 48 = identifiants) |

> Plugin configuré en mode **« Both »** : `username` **et** `email` fonctionnent. L'app privilégie le **login** (username) et n'utilise `email` que si l'identifiant contient « @ ».

Le token est ensuite envoyé sur **toutes** les routes via l'en-tête `Authorization: Bearer <jwt>`
(réglage plugin « Header » = On + « All WordPress endpoints checks for JWT authentication » coché).
La validité est vérifiée par l'app en appelant `GET /wp/v2/users/me` (200 = token valide).
Base utilisable indifféremment en `…/wp-json` ou `…/?rest_route=`.

## Utilisateur courant

| Méthode | Route | Notes |
|---------|-------|-------|
| `GET` | `/wp/v2/users/me?context=edit` | renvoie `roles[]` + `capabilities{}` → l'app calcule `isAdmin` (`manage_options`) et `isSensei` (`jcr_view_fiches`) |

## JCR — Effectifs (cap `jcr_view_fiches`)

| Méthode | Route | Param | Réponse |
|---------|-------|-------|---------|
| `GET` | `/jcr/v1/fiches` | `page`, `per_page` (≤100), `search`, `expired` (1) | `{items:JcrFiche[], total, page, per_page, pages}` |
| `GET` | `/jcr/v1/fiches/{jid}` | — | `JcrFiche` — `{id, identity, profile, owner}` |
| `POST`/`PUT`/`PATCH` | `/jcr/v1/fiches/{jid}` | champs profil (partiels) | fiche mise à jour (merge ; identité non modifiable) |
| `GET` | `/wp/v2/jcr_group` | — | CPT groupes/cours (route verrouillée par capacité) |

## JSP — Planning Sensei (lecture : cap `jcr_view_fiches` ; écriture : admin **ou** son propre compte)

| Méthode | Route | Param/Corps | Réponse |
|---------|-------|-------|---------|
| `GET` | `/jsp/v1/senseis` | — | `{id, name}[]` (compte technique « Non Compétiteur » exclu) |
| `GET` | `/jsp/v1/availability` | `uid?` | `{ uid: {slots:{mon:[…]}, note} }` |
| `POST` | `/jsp/v1/availability` | `{uid?, slots, note}` | `{uid, availability}` |
| `GET` | `/jsp/v1/absences` | `uid?` | `{ uid: [{from,to,reason}] }` |
| `POST` | `/jsp/v1/absences` | `{uid?, from, to?, reason?}` | `{uid, absences}` |
| `DELETE` | `/jsp/v1/absences` | `{uid?, index}` | `{uid, absences}` |
| `GET` | `/jsp/v1/assignments` | `date` (Y-m-d, **requis**) | `{date, courses:[…]}` |
| `GET` | `/jsp/v1/week` | `date?` (Y-m-d) | `{start, days:[{date, courses:[…]}]}` (7 jours) |

`courses[]` = `{course_id, course, time, location, senseis:[{id,name,role,absent}]}`.

## JCC — Compétitions

| Méthode | Route | Cap | Notes |
|---------|-------|-----|-------|
| `GET` | `/jcc/v1/competitions?upcoming=1` | public | à venir, **triées par date asc** ; `details` (frais, contact…) rempli si `manage_options` |
| `GET` | `/wp/v2/jcc_competition` | public | champ `jcc_details` non-null seulement si `manage_options` |
| `GET` | `/wp/v2/jcc_registration` | `manage_options` | inscriptions (route verrouillée) |

## Codes d'erreur

- `401` : pas de token / token invalide → l'app déconnecte.
- `403` : token valide mais **capacité insuffisante** (`rest_forbidden`, `jcr_rest_forbidden`, `jcc_rest_forbidden`).
- `400` : paramètre manquant (ex. `assignments` sans `date`).
- `500` au login : probable crash miniOrange 2FA (voir `WORDPRESS-SETUP.md` §0).
