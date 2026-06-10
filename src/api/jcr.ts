import { request } from '@/api/client';
import type { JcrFiche } from '@/types';

/** Liste des fiches membres (cap jcr_view_fiches requise). */
export function listFiches(): Promise<JcrFiche[]> {
  return request<JcrFiche[]>('/jcr/v1/fiches');
}

/** Fiche d'un judoka par son id JCC (jk_…). */
export function getFiche(jid: string): Promise<JcrFiche> {
  return request<JcrFiche>(`/jcr/v1/fiches/${encodeURIComponent(jid)}`);
}
