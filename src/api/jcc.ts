import { request } from '@/api/client';
import type { JccCompetition, JccRegistration } from '@/types';

/**
 * Compétitions à venir, triées chronologiquement (la prochaine en tête).
 * Endpoint public ; l'objet `details` (frais, contact…) n'est rempli que pour le staff.
 */
export function listUpcomingCompetitions(): Promise<JccCompetition[]> {
  return request<JccCompetition[]>('/jcc/v1/competitions', {
    query: { upcoming: 1, per_page: 100 },
  });
}

/** Inscriptions (CPT privé jcc_registration) — route verrouillée manage_options. */
export function listRegistrations(): Promise<JccRegistration[]> {
  return request<JccRegistration[]>('/wp/v2/jcc_registration', {
    query: { per_page: 50, orderby: 'date', order: 'desc', _fields: 'id,title,meta' },
  });
}
