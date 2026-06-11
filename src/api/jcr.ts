import { request } from '@/api/client';
import type { FichesPage, JcrFiche, JcrProfile } from '@/types';

export interface FichesQuery {
  page?: number;
  per_page?: number;
  search?: string;
  expired?: boolean;
}

/** Liste paginée des fiches (cap jcr_view_fiches). */
export function listFiches(q: FichesQuery = {}): Promise<FichesPage> {
  return request<FichesPage>('/jcr/v1/fiches', {
    query: {
      page: q.page ?? 1,
      per_page: q.per_page ?? 20,
      search: q.search || undefined,
      expired: q.expired ? 1 : undefined,
    },
  });
}

/** Fiche d'un judoka par son id JCC (jk_…). */
export function getFiche(jid: string): Promise<JcrFiche> {
  return request<JcrFiche>(`/jcr/v1/fiches/${encodeURIComponent(jid)}`);
}

/** Met à jour le profil étendu d'un judoka (champs partiels mergés côté serveur). */
export function updateFiche(jid: string, profile: Partial<JcrProfile>): Promise<JcrFiche> {
  return request<JcrFiche>(`/jcr/v1/fiches/${encodeURIComponent(jid)}`, {
    method: 'POST',
    body: profile,
  });
}
