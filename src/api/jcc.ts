import { request } from '@/api/client';
import type { JccCompetition, JccRegistration } from '@/types';

/**
 * Compétitions (CPT public jcc_competition). Le champ `jcc_details` n'est rempli
 * que pour les utilisateurs `manage_options` (null sinon).
 */
export function listCompetitions(): Promise<JccCompetition[]> {
  return request<JccCompetition[]>('/wp/v2/jcc_competition', {
    query: { per_page: 50, orderby: 'date', order: 'desc', _fields: 'id,date,link,title,excerpt,jcc_details' },
  });
}

/** Inscriptions (CPT privé jcc_registration) — route verrouillée manage_options. */
export function listRegistrations(): Promise<JccRegistration[]> {
  return request<JccRegistration[]>('/wp/v2/jcc_registration', {
    query: { per_page: 50, orderby: 'date', order: 'desc', _fields: 'id,title,meta' },
  });
}
