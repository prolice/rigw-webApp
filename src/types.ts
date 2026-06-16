/**
 * Types alignés sur l'API REST RIGW (cf. resources/swagger-*.json et le code des
 * plugins JCR / JSP / JCC). Les formes sont volontairement tolérantes : les
 * plugins renvoient des structures riches dont on ne consomme qu'un sous-ensemble.
 */

// ===== Auth (plugin « Simple JWT Login » — POST simple-jwt-login/v1/auth) =====
// Réponse: { success: true, data: { jwt: "eyJ…" } } (jwt au 1er niveau sur d'anciennes versions).
export interface SimpleJwtAuthResponse {
  success?: boolean;
  data?: { jwt?: string; token?: string };
  jwt?: string;
}

// ===== Utilisateur courant (/wp/v2/users/me?context=edit) =====
export interface WpUser {
  id: number;
  name: string;
  slug: string;
  email?: string;
  roles?: string[];
  capabilities?: Record<string, boolean>;
  avatar_urls?: Record<string, string>;
}

export interface SessionUser extends WpUser {
  isAdmin: boolean;       // manage_options
  isSensei: boolean;      // jcr_view_fiches (les admins l'ont aussi)
  canViewFiches: boolean; // accès roster + planning
}

// ===== JCR — fiches membres (/jcr/v1/fiches) =====
export interface JcrIdentity {
  id?: string;
  first_name?: string;
  last_name?: string;
  birth_year?: string | number;
  gender?: string;
  license?: string;
  [k: string]: unknown;
}

export interface JcrParent {
  name: string;
  relation: string;
  phone: string;
  email: string;
}

export interface JcrProfile {
  competitor_status: string;
  level: string;
  kyu: string;
  group_ids: number[];
  parents: JcrParent[];
  emergency_phone: string;
  allergies: string;
  medical_notes: string;
  doctor: string;
  address: string;
  notes: string;
  license_expiry: string;
  medical_validity: string;
  [k: string]: unknown;
}

export interface JcrFiche {
  id: string;
  identity: JcrIdentity;
  profile: JcrProfile;
  owner: number;
}

/** Réponse paginée de /jcr/v1/fiches. */
export interface FichesPage {
  items: JcrFiche[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
}

// ===== JSP — planning (/jsp/v1/*) =====
export interface Sensei {
  id: number;
  name: string;
}

export interface AvailabilitySlot {
  slots: Record<string, string[]>; // { mon: ['morning','evening'], ... }
  note: string;
}
export type AvailabilityMap = Record<string, AvailabilitySlot>; // keyed by uid

export interface Absence {
  from: string;
  to: string;
  reason: string;
}
export type AbsenceMap = Record<string, Absence[]>; // keyed by uid

export interface AssignedSensei {
  id: number;
  name: string;
  role: 'titulaire' | 'remplacant' | string;
  absent: boolean;
}

export interface PlanningCourse {
  course_id: number;
  course: string;
  time: string;
  location: string;
  senseis: AssignedSensei[];
}

export interface AssignmentsResponse {
  date: string;
  courses: PlanningCourse[];
}

export interface WeekDay {
  date: string;
  courses: PlanningCourse[];
}
export interface WeekResponse {
  start: string;
  days: WeekDay[];
}

// ===== JCC — compétitions (/wp/v2/jcc_competition) =====
export interface WpRendered {
  rendered: string;
}

export interface JccCompetitionDetails {
  start_date?: string;
  end_date?: string;
  location?: string;
  address?: string;
  city?: string;
  map_url?: string;
  reg_url?: string;
  deadline?: string;
  fees?: string;
  fee_when?: string;
  age_fees?: string;
  coach_present?: string;
  coach_names?: string;
  contact?: string;
  notes?: string;
}

// Forme renvoyée par l'endpoint jcc/v1/competitions (titre = string brut).
export interface JccCompetition {
  id: number;
  title: string;
  link: string;
  start_date: string;
  end_date: string;
  location: string;
  city: string;
  deadline: string;
  details: JccCompetitionDetails | null; // rempli pour le staff uniquement
}

export interface JccRegistration {
  id: number;
  title: WpRendered;
  meta?: Record<string, unknown>;
}

// ===== RIGW Members — annonces (plugin rigw-members, rigw/v1) =====
export type AnnouncementTarget = 'all' | 'dojos';

/** Corps envoyé à POST /rigw/v1/announcements. */
export interface RigwAnnouncementInput {
  title: string;
  content: string;
  target: AnnouncementTarget;
  dojos: string[];
  /** ID d'attachement WP de l'image jointe (cf. uploadAnnouncementImage). */
  image_id?: number;
}

/** Annonce renvoyée par l'API (format complet). */
export interface RigwAnnouncement {
  id: number;
  title: string;
  excerpt: string;
  target: AnnouncementTarget;
  dojos: string[];
  published_at: number;
  read: boolean;
  content_html?: string;
  image_url?: string;
  image_thumb?: string;
}

/** Réponse de POST /rigw/v1/announcements/media. */
export interface UploadedMedia {
  id: number;
  url: string;
  thumb: string;
  full: string;
}
