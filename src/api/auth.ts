import { ApiError, request } from '@/api/client';
import type { SessionUser, SimpleJwtAuthResponse, WpUser } from '@/types';

/**
 * Authentification via le plugin « Simple JWT Login » (namespace simple-jwt-login/v1).
 * Endpoint POST /simple-jwt-login/v1/auth → renvoie un JWT échangé contre identifiants.
 * Le token est ensuite envoyé en `Authorization: Bearer <jwt>` (réglage « Header » = On,
 * « All WordPress endpoints checks for JWT authentication » coché). Cf. docs/WORDPRESS-SETUP.md.
 *
 * Le plugin rigw.be est en mode « Both » (email ET username acceptés). On
 * privilégie le LOGIN (username) ; on bascule sur le champ `email` uniquement si
 * l'identifiant contient « @ ».
 */
export async function login(
  identifier: string,
  password: string,
  baseOverride?: string
): Promise<string> {
  const id = identifier.trim();
  const body: Record<string, string> = id.includes('@')
    ? { email: id, password }
    : { username: id, password };
  const res = await request<SimpleJwtAuthResponse>('/simple-jwt-login/v1/auth', {
    method: 'POST',
    body,
    noAuth: true,
    baseOverride,
  });
  const token = res?.data?.jwt ?? res?.data?.token ?? res?.jwt;
  if (!token) {
    throw new ApiError('Réponse du serveur sans token JWT. Vérifie la config Simple JWT Login.', 500);
  }
  return token;
}

/** Vérifie le token courant en interrogeant un endpoint protégé (users/me). */
export async function validateToken(): Promise<boolean> {
  try {
    await request<WpUser>('/wp/v2/users/me', { query: { context: 'view' } });
    return true;
  } catch {
    return false;
  }
}

/**
 * Récupère l'utilisateur courant avec ses rôles + capacités (context=edit),
 * puis en dérive les droits applicatifs (admin / sensei).
 */
export async function fetchMe(): Promise<SessionUser> {
  const u = await request<WpUser>('/wp/v2/users/me', { query: { context: 'edit' } });
  const caps = u.capabilities ?? {};
  const roles = u.roles ?? [];
  const isAdmin = caps.manage_options === true || roles.includes('administrator');
  const isSensei =
    caps.jcr_view_fiches === true || roles.includes('jcr_sensei') || isAdmin;
  return {
    ...u,
    isAdmin,
    isSensei,
    canViewFiches: isSensei || isAdmin,
  };
}
