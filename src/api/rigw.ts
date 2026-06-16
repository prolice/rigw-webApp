import { ApiError, request } from '@/api/client';
import { getApiBase, getToken } from '@/config';
import type { RigwAnnouncement, RigwAnnouncementInput, UploadedMedia } from '@/types';

/**
 * Plugin « RIGW Members » (namespace rigw/v1). L'app Sensei consomme : la liste
 * publique des dojos (ciblage), l'upload d'image (médiathèque WP) et la création
 * d'annonce (réservée sensei/admin, publiée + push immédiat côté serveur).
 */

/** Liste des dojos du club (route publique GET /rigw/v1/dojos). */
export async function listDojos(): Promise<string[]> {
  const res = await request<{ dojos: string[] }>('/rigw/v1/dojos');
  return Array.isArray(res?.dojos) ? res.dojos : [];
}

/**
 * Envoie une image dans la médiathèque WP (POST /rigw/v1/announcements/media,
 * multipart). Renvoie l'ID d'attachement à passer en `image_id` à la création.
 *
 * Le client REST partagé envoie du JSON ; l'upload multipart se fait donc en
 * fetch direct (FormData), sans fixer Content-Type (React Native gère le
 * boundary). Le Bearer JWT est ajouté manuellement.
 */
export async function uploadAnnouncementImage(file: {
  uri: string;
  name: string;
  type: string;
}): Promise<UploadedMedia> {
  const base = await getApiBase();
  const token = await getToken();

  const form = new FormData();
  // En React Native, un fichier se décrit par { uri, name, type }.
  form.append('file', { uri: file.uri, name: file.name, type: file.type } as any);

  let res: Response;
  try {
    res = await fetch(`${base}/rigw/v1/announcements/media`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: form,
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Erreur réseau';
    throw new ApiError(`Envoi de l'image impossible (${msg}).`, 0);
  }

  const text = await res.text();
  let data: any;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const message = data?.message || (typeof data === 'string' && data) || `Erreur HTTP ${res.status}`;
    throw new ApiError(message, res.status, data?.code);
  }
  return data as UploadedMedia;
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
