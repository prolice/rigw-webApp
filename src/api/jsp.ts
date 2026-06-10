import { request } from '@/api/client';
import type { AbsenceMap, AssignmentsResponse, AvailabilityMap, Sensei } from '@/types';

/** Liste des Sensei (cap jcr_view_fiches). */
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

/** Affectations d'une date (Y-m-d) : cours du jour + Sensei affectés. */
export function getAssignments(date: string): Promise<AssignmentsResponse> {
  return request<AssignmentsResponse>('/jsp/v1/assignments', { query: { date } });
}
