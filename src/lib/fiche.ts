import type { JcrFiche, JcrProfile } from '@/types';

/** Nom affichable d'une fiche (identité JCC). */
export function ficheName(f: JcrFiche): string {
  const id = f.identity ?? {};
  const name = [id.first_name, id.last_name].filter(Boolean).join(' ').trim();
  return name || `Judoka ${f.id}`;
}

/** Téléphone d'urgence ou premier téléphone parent disponible. */
export function emergencyPhone(p: JcrProfile): string {
  if (p.emergency_phone) return p.emergency_phone;
  const withPhone = (p.parents ?? []).find((c) => c.phone);
  return withPhone?.phone ?? '';
}

/** Vrai si AUCUN contact d'urgence joignable (drapeau rouge, cf. JCR_Profiles). */
export function missingEmergency(p: JcrProfile): boolean {
  return emergencyPhone(p) === '';
}

/** Licence expirée : date renseignée (Y-m-d) et antérieure à aujourd'hui. */
export function isLicenseExpired(p: JcrProfile): boolean {
  const exp = (p.license_expiry ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(exp)) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(exp + 'T23:59:59') < today;
}

const STATUS_LABEL: Record<string, string> = {
  non_competiteur: 'Non Compétiteur',
  competiteur: 'Compétiteur',
};

export function statusLabel(p: JcrProfile): string {
  const base = STATUS_LABEL[p.competitor_status] ?? p.competitor_status ?? '';
  if (p.competitor_status === 'competiteur' && p.level) return `${base} — ${p.level}`;
  return base;
}
