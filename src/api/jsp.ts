import { request } from '@/api/client';
import type {
  AbsenceMap,
  AssignmentsResponse,
  AvailabilityMap,
  AvailabilitySlot,
  Sensei,
  WeekResponse,
} from '@/types';

/** Liste des Sensei (compte technique « Non Compétiteur » exclu côté serveur). */
export function listSenseis(): Promise<Sensei[]> {
  return request<Sensei[]>('/jsp/v1/senseis');
}

/** Disponibilités hebdo, toutes ou pour un uid. */
export function getAvailability(uid?: number): Promise<AvailabilityMap> {
  return request<AvailabilityMap>('/jsp/v1/availability', {
    query: uid ? { uid } : undefined,
  });
}

/** Absences, toutes ou pour un uid. */
export function getAbsences(uid?: number): Promise<AbsenceMap> {
  return request<AbsenceMap>('/jsp/v1/absences', { query: uid ? { uid } : undefined });
}

/** Affectations d'une date (Y-m-d). */
export function getAssignments(date: string): Promise<AssignmentsResponse> {
  return request<AssignmentsResponse>('/jsp/v1/assignments', { query: { date } });
}

/** Semaine entière contenant `date` (7 jours). */
export function getWeek(date: string): Promise<WeekResponse> {
  return request<WeekResponse>('/jsp/v1/week', { query: { date } });
}

// ===== Écritures (compte propre, ou admin) =====

/** Enregistre les disponibilités d'un Sensei (uid omis ⇒ utilisateur courant). */
export function saveAvailability(
  slots: Record<string, string[]>,
  note: string,
  uid?: number
): Promise<{ uid: number; availability: AvailabilitySlot }> {
  return request('/jsp/v1/availability', {
    method: 'POST',
    body: { slots, note, ...(uid ? { uid } : {}) },
  });
}

/** Ajoute une absence (uid omis ⇒ utilisateur courant). */
export function addAbsence(
  from: string,
  to: string,
  reason: string,
  uid?: number
): Promise<{ uid: number; absences: AbsenceMap[string] }> {
  return request('/jsp/v1/absences', {
    method: 'POST',
    body: { from, to, reason, ...(uid ? { uid } : {}) },
  });
}

/** Supprime une absence par index. */
export function deleteAbsence(
  index: number,
  uid?: number
): Promise<{ uid: number; absences: AbsenceMap[string] }> {
  return request('/jsp/v1/absences', {
    method: 'DELETE',
    body: { index, ...(uid ? { uid } : {}) },
  });
}
