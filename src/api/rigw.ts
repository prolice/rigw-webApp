import { request } from '@/api/client';
import type { RigwAnnouncement, RigwAnnouncementInput } from '@/types';

/**
 * Plugin « RIGW Members » (namespace rigw/v1). L'app Sensei n'en consomme que
 * deux routes : la liste publique des dojos (pour le ciblage) et la création
 * d'annonce (réservée sensei/admin, publiée + push immédiat côté serveur).
 */

/** Liste des dojos du club (route publique GET /rigw/v1/dojos). */
export async function listDojos(): Promise<string[]> {
  const res = await request<{ dojos: string[] }>('/rigw/v1/dojos');
  return Array.isArray(res?.dojos) ? res.dojos : [];
}

/**
 * Crée et publie une annonce (POST /rigw/v1/announcements). Le serveur envoie
 * le push aux destinataires (membres ciblés) dès la publication.
 */
export function createAnnouncement(input: RigwAnnouncementInput): Promise<RigwAnnouncement> {
  return request<RigwAnnouncement>('/rigw/v1/announcements', {
    method: 'POST',
    body: input,
  });
}
