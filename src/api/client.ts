import { getApiBase, getToken } from '@/config';

/**
 * Erreur API typée — porte le statut HTTP et le code WordPress (`rest_forbidden`,
 * `jcr_rest_forbidden`, `jwt_auth_*`, etc.) pour un affichage clair côté UI.
 */
export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
  /** 401/403 ⇒ session invalide / droits insuffisants. */
  get isAuth(): boolean {
    return this.status === 401 || this.status === 403;
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  query?: Query;
  body?: unknown;
  /** N'envoie pas le Bearer (ex. endpoint de login). */
  noAuth?: boolean;
  /** Surcharge ponctuelle de la base (utilisée avant la persistance du réglage). */
  baseOverride?: string;
}

function buildUrl(base: string, path: string, query?: Query): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  let url = base + clean;
  if (query) {
    // Construction manuelle : le polyfill URLSearchParams de React Native est
    // incomplet, on évite donc d'en dépendre.
    const parts: string[] = [];
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null) {
        parts.push(`${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`);
      }
    }
    if (parts.length) url += (url.includes('?') ? '&' : '?') + parts.join('&');
  }
  return url;
}

/**
 * Cœur du client REST. Ajoute le JWT, parse le JSON, et normalise les erreurs
 * WordPress (`{ code, message, data:{status} }`).
 */
export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const base = opts.baseOverride ?? (await getApiBase());
  const url = buildUrl(base, path, opts.query);

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (!opts.noAuth) {
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(url, {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch (e: unknown) {
    // Échec réseau / CORS / DNS — pas de réponse HTTP.
    const msg = e instanceof Error ? e.message : 'Erreur réseau';
    throw new ApiError(
      `Connexion impossible à l'API (${msg}). Vérifie l'URL, la connexion et le CORS.`,
      0
    );
  }

  const text = await res.text();
  let data: unknown = undefined;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    // Format d'erreur WordPress standard ({message, code}) OU Simple JWT Login
    // ({success:false, data:{message, errorCode}}).
    const obj = (data ?? {}) as {
      message?: string;
      code?: string;
      data?: { message?: string; errorCode?: number };
    };
    const message =
      obj.message ||
      obj.data?.message ||
      (typeof data === 'string' && data) ||
      `Erreur HTTP ${res.status}`;
    const code =
      obj.code ?? (obj.data?.errorCode != null ? String(obj.data.errorCode) : undefined);
    throw new ApiError(message, res.status, code);
  }

  return data as T;
}
