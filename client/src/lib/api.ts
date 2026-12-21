// API Configuration for Smart Event Registration
import { API_BASE } from './apiBase';
import { clearStaffSession } from './staffSession';

export interface Participant {
  id: number;
  name: string;
  company: string;
  position: string;
  email: string;
  phone: string;
  status: 'Pending' | 'Checked-in';
  ticket_code?: string;
  registered_at?: string;
  profile_picture?: string;
  attendee_type?: string;
  // Organization type: a listed type (id) or free text for "อื่นๆ / Other"; both empty = not specified
  organization_type_id?: number | null;
  organization_type_other?: string | null;
  custom_fields?: Record<string, string | string[]>;
  award_rank?: 1 | 2 | 3 | null;
  checked_in_at?: string | null;
}

export interface PodiumWinner {
  id: number;
  name: string;
  company: string;
  position?: string;
  profile_picture?: string;
  award_rank: 1 | 2 | 3;
}

export type CustomFieldType = 'text' | 'textarea' | 'select' | 'checkbox' | 'radio' | 'image';

export interface CustomFieldDef {
  id: string;
  key: string;
  label: string;
  type: CustomFieldType;
  options: string[];
  required: boolean;
  placeholder?: string;
  image?: string;
}

export type BaseFieldKey =
  | 'profile_picture'
  | 'fullname'
  | 'company'
  | 'position'
  | 'organization_type'
  | 'email'
  | 'phone'
  | 'id_card_no'
  | 'birth_date'
  | 'gender'
  | 'id_card_address';

export interface BaseFieldConfig {
  enabled: boolean;
  required: boolean;
  label?: string;
  order?: number;
}

export const BASE_FIELD_ORDER: BaseFieldKey[] = [
  'profile_picture',
  'fullname',
  'company',
  'position',
  'organization_type',
  'email',
  'phone',
  'id_card_no',
  'birth_date',
  'gender',
  'id_card_address',
];

export const DEFAULT_BASE_FIELDS: Record<BaseFieldKey, BaseFieldConfig> = {
  profile_picture: { enabled: true, required: false, order: 0 },
  fullname: { enabled: true, required: true, order: 1 },
  company: { enabled: true, required: true, order: 2 },
  position: { enabled: true, required: false, order: 3 },
  organization_type: { enabled: true, required: true, order: 4 },
  email: { enabled: true, required: false, order: 5 },
  phone: { enabled: true, required: true, order: 6 },
  id_card_no: { enabled: false, required: false, order: 7 },
  birth_date: { enabled: false, required: false, order: 8 },
  gender: { enabled: false, required: false, order: 9 },
  id_card_address: { enabled: false, required: false, order: 10 },
};

export function getOrderedBaseFieldKeys(baseFields: Record<BaseFieldKey, BaseFieldConfig>): BaseFieldKey[] {
  return [...BASE_FIELD_ORDER].sort((a, b) => (baseFields[a]?.order ?? BASE_FIELD_ORDER.indexOf(a)) - (baseFields[b]?.order ?? BASE_FIELD_ORDER.indexOf(b)));
}

export function parseBaseFields(raw?: string): Record<BaseFieldKey, BaseFieldConfig> {
  const out: Record<BaseFieldKey, BaseFieldConfig> = {
    profile_picture: { ...DEFAULT_BASE_FIELDS.profile_picture },
    fullname: { ...DEFAULT_BASE_FIELDS.fullname },
    company: { ...DEFAULT_BASE_FIELDS.company },
    position: { ...DEFAULT_BASE_FIELDS.position },
    organization_type: { ...DEFAULT_BASE_FIELDS.organization_type },
    email: { ...DEFAULT_BASE_FIELDS.email },
    phone: { ...DEFAULT_BASE_FIELDS.phone },
    id_card_no: { ...DEFAULT_BASE_FIELDS.id_card_no },
    birth_date: { ...DEFAULT_BASE_FIELDS.birth_date },
    gender: { ...DEFAULT_BASE_FIELDS.gender },
    id_card_address: { ...DEFAULT_BASE_FIELDS.id_card_address },
  };
  if (!raw) return out;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return out;
    for (const key of Object.keys(DEFAULT_BASE_FIELDS) as BaseFieldKey[]) {
      const cfg = (parsed as Record<string, Partial<BaseFieldConfig>>)[key];
      if (cfg && typeof cfg === 'object') {
        out[key] = {
          enabled: key === 'fullname' ? true : cfg.enabled !== false,
          required: key === 'fullname' ? true : Boolean(cfg.required),
          label: typeof cfg.label === 'string' ? cfg.label : undefined,
          order: typeof cfg.order === 'number' ? cfg.order : DEFAULT_BASE_FIELDS[key].order,
        };
      }
    }
  } catch {
    return out;
  }
  return out;
}

export function parseCustomFields(raw?: string): CustomFieldDef[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((f): f is CustomFieldDef => Boolean(f && typeof f === 'object' && typeof f.key === 'string' && typeof f.label === 'string'));
  } catch {
    return [];
  }
}

// A choice on the registration form, managed in Settings → organization types
export interface OrganizationType {
  id: number;
  name_th: string;
  name_en: string;
  color: string; // chart color slot, see lib/orgTypes.ts
  sort_order: number;
  is_active: boolean;
  usage_count?: number;
}

export interface Stats {
  registered: number;
  checked_in: number;
  pending: number;
  show_up_percent?: number;
}

export interface SystemSettings {
  event_name: string;
  event_logo: string;
  event_logo_size: string;
  event_venue: string;
  event_address: string;
  event_building: string;
  event_floor: string;
  event_start: string;
  event_end: string;
  registration_hero_image: string;
  registration_brochure_image: string;
  registration_intro: string;
  registration_objectives: string;
  registration_terms: string;
  // Footer / help (ข้อมูลทั่วไป → ข้อมูลติดต่อและผู้จัดงาน)
  organizer_name: string;
  contact_phone: string;
  contact_email: string;
  contact_line: string;
  event_map_url: string;
  privacy_policy: string;
  // Event Theme & Visual Customizer
  theme_preset: string;
  theme_tone_count: string;
  theme_color_1: string;
  theme_color_2: string;
  theme_color_3: string;
  home_card_style: string;
  home_hero_image: string;
  home_bg_pattern: string;
  home_bg_image: string;
  footer_style: string;
  footer_bg_image: string;
  // Registration Layout & Dynamic Custom Fields
  registration_layout: string;
  registration_base_fields: string;
  registration_custom_fields: string;
  id_card_reader_enabled: string;
  id_card_reader_url: string;
  id_card_download_url: string;
}

export const DEFAULT_SETTINGS: SystemSettings = {
  event_name: 'SMART EVENT REGISTRATION',
  event_logo: '',
  event_logo_size: '48',
  event_venue: '',
  event_address: '',
  event_building: '',
  event_floor: '',
  event_start: '',
  event_end: '',
  registration_hero_image: '',
  registration_brochure_image: '',
  registration_intro: '',
  registration_objectives: '',
  registration_terms: '',
  organizer_name: '',
  contact_phone: '',
  contact_email: '',
  contact_line: '',
  event_map_url: '',
  privacy_policy: '',
  theme_preset: 'tech',
  theme_tone_count: '3',
  theme_color_1: '#6366f1',
  theme_color_2: '#8b5cf6',
  theme_color_3: '#06b6d4',
  home_card_style: 'holo',
  home_hero_image: '',
  home_bg_pattern: 'aurora',
  home_bg_image: '',
  footer_style: 'glass',
  footer_bg_image: '',
  registration_layout: 'classic',
  registration_base_fields: '{}',
  registration_custom_fields: '[]',
  id_card_reader_enabled: '1',
  id_card_reader_url: 'http://localhost:40300/api/thaiid/read',
  id_card_download_url: 'https://drive.google.com/file/d/1-xYbNN1GkoB0uh4f6rz-v_zH6p8lrFZh/view?usp=sharing',
};

// Formats event start/end into a readable date (or date range) for a locale ('th-TH' → Buddhist year)
export const formatEventDateRange = (start: string, end: string, locale = 'th-TH'): string => {
  const parse = (v: string) => {
    if (!v) return null;
    const d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  };
  const d1 = parse(start);
  const d2 = parse(end);
  const dateStr = (d: Date) => d.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
  if (d1 && d2) {
    return d1.toDateString() === d2.toDateString() ? dateStr(d1) : `${dateStr(d1)} - ${dateStr(d2)}`;
  }
  return d1 ? dateStr(d1) : '';
};

// Formats event start/end into a readable time range, e.g. "08:00 - 17:00 น." (Thai) / "08:00 - 17:00"
export const formatEventTimeRange = (start: string, end: string, locale = 'th-TH'): string => {
  const timeStr = (v: string) => {
    if (!v) return '';
    const d = new Date(v);
    return isNaN(d.getTime()) ? '' : d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hour12: false });
  };
  const suffix = locale.startsWith('th') ? ' น.' : '';
  const s = timeStr(start);
  const e = timeStr(end);
  if (s && e) return `${s} - ${e}${suffix}`;
  return s ? `${s}${suffix}` : '';
};

// Joins the venue/building/floor/address parts into a single location string
export const formatEventLocation = (s: {
  event_venue?: string;
  event_building?: string;
  event_floor?: string;
  event_address?: string;
}): string => {
  return [s.event_venue, s.event_building, s.event_floor, s.event_address].filter(Boolean).join(', ');
};

// Winner as shown on the LED signage (socket event and public winners list)
/** What a ticket shows (the public lookup returns only this) */
export type TicketInfo = Pick<Participant, 'name' | 'company' | 'position' | 'ticket_code' | 'status' | 'attendee_type'>;

export interface LuckyWinnerData {
  participant_id?: number;
  name: string;
  company: string;
  position?: string;
  profile_picture?: string | null;
  attendee_type?: string;
  prize_name: string;
  prize_image?: string | null;
  prize_description?: string;
  drawn_at?: string;
}

export interface LuckyDrawWinner {
  winner_id: number;
  fullname: string;
  company: string;
  prize_name: string;
  drawn_at: string;
}

export interface Prize {
  prize_id?: number;
  event_id?: number;
  name: string;
  code: string;
  description: string;
  image?: string;
  quantity: number;
  awarded_count?: number;
  remaining_count?: number;
  is_active: boolean;
  sort_order: number;
}

// Settings → Backup & reset (ADR-0017): what an Admin can put back to a new event's defaults
export type ResetSection = 'general' | 'registration' | 'organizations' | 'agenda' | 'prizes' | 'attendees';
export const RESET_SECTIONS: ResetSection[] = ['general', 'registration', 'organizations', 'agenda', 'prizes', 'attendees'];

export interface ResetSummary {
  general_changed: number; // fields that differ from their default
  registration_changed: number;
  organization_types: number;
  default_organization_types: number;
  participants_with_organization_type: number;
  agenda_items: number;
  prizes: number;
  participants: number;
  checkins: number;
  winners: number;
}

export interface ResetResult {
  sections: ResetSection[];
  removed: Partial<Record<'participants' | 'checkins' | 'winners' | 'organization_types' | 'agenda_items' | 'prizes', number>>;
  settings: Partial<SystemSettings>; // the defaults now in force
}

export interface AgendaItem {
  id?: number;
  event_id?: number;
  title: string;
  description: string;
  speaker: string;
  location: string;
  start_at: string;
  end_at: string;
  speaker_image?: string;
  is_highlight: boolean;
  sort_order?: number;
}

// Helper to get auth headers securely
const getAuthHeaders = (): HeadersInit => {
  const headers: HeadersInit = { 'Content-Type': 'application/json' };
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('staff_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }
  return headers;
};

// Interceptor helper to handle 401 Unauthorized
export class CheckInError extends Error {
  constructor(
    public code: string,
    public participant?: { name: string; company: string; checked_in_at?: string | null } | null,
  ) {
    super(code);
  }
}

const handleResponse = async (res: Response) => {
  if (res.status === 401) {
    if (typeof window !== 'undefined') {
      clearStaffSession();
      const here = window.location.pathname + window.location.search;
      window.location.href = here.startsWith('/login') ? '/login' : `/login?next=${encodeURIComponent(here)}`;
    }
    throw new Error('Unauthorized');
  }
  if (!res.ok) {
    throw new Error(`API Error: ${res.status}`);
  }
  return res.json();
};

// API Helper Functions
export const api = {
  // Get all participants
  async getParticipants(): Promise<Participant[]> {
    try {
      const res = await fetch(`${API_BASE}/api/v1/participants`, { headers: getAuthHeaders() });
      const data = await handleResponse(res);
      return data.data || [];
    } catch {
      return [];
    }
  },

  // Get participant by ticket code
  async getParticipantByTicket(ticketCode: string): Promise<Participant | null> {
    try {
      const res = await fetch(`${API_BASE}/api/v1/participants/${ticketCode}`, { headers: getAuthHeaders() });
      const data = await handleResponse(res);
      return data.data || null;
    } catch {
      return null;
    }
  },

  // Register new participant (Public Route - No Auth)
  async register(data: {
    fullname: string;
    company: string;
    position?: string;
    email?: string;
    phone?: string;
    profile_picture?: string;
    attendee_type?: string;
    organization_type_id?: number | null;
    organization_type_other?: string | null;
    custom_fields?: Record<string, string | string[]>;
  }): Promise<{ participant_id: number; ticket_code: string } | null> {
    try {
      const res = await fetch(`${API_BASE}/api/v1/events/1/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok || !result.success) {
        throw Object.assign(new Error(result.message || 'REGISTER_FAILED'), { code: result.error || 'SERVER_ERROR' });
      }
      return result.data || null;
    } catch (err) {
      if ((err as { code?: string }).code) throw err; // refused by the server: the page shows why
      return null; // could not reach the server
    }
  },

  // Check-in participant
  // Public: an attendee finds their own ticket with the ticket code + last 4 phone digits (or email).
  // Throws Error with `code`: TICKET_NOT_FOUND | TOO_MANY_ATTEMPTS | LOOKUP_FIELDS_REQUIRED | NETWORK_ERROR
  async lookupTicket(ticketCode: string, verifier: string): Promise<TicketInfo> {
    let res: Response;
    try {
      res = await fetch(`${API_BASE}/api/v1/tickets/lookup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticket_code: ticketCode, verifier }),
      });
    } catch {
      throw Object.assign(new Error('NETWORK_ERROR'), { code: 'NETWORK_ERROR' });
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) throw Object.assign(new Error(data.message || 'LOOKUP_FAILED'), { code: data.error || 'SERVER_ERROR' });
    return data.data;
  },

  // Throws CheckInError: code TICKET_NOT_FOUND | ALREADY_CHECKED_IN (with who/when) | NETWORK_ERROR | SERVER_ERROR
  async checkIn(ticketCode: string): Promise<Participant> {
    let res: Response;
    try {
      res = await fetch(`${API_BASE}/api/v1/checkin`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ ticket_code: ticketCode }),
      });
    } catch {
      throw new CheckInError('NETWORK_ERROR');
    }
    if (res.status === 401) await handleResponse(res); // login expired → login page
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success || !data.data) throw new CheckInError(data.error || 'SERVER_ERROR', data.participant);
    return data.data;
  },

  // Get event stats
  async getStats(): Promise<Stats> {
    try {
      const res = await fetch(`${API_BASE}/api/v1/events/1/stats`, { headers: getAuthHeaders() });
      if (res.status === 401) {
        return { registered: 0, checked_in: 0, pending: 0 };
      }
      const data = await handleResponse(res);
      return data.data || { registered: 0, checked_in: 0, pending: 0 };
    } catch {
      return { registered: 0, checked_in: 0, pending: 0 };
    }
  },

  // Get system settings
  async getSettings(): Promise<SystemSettings> {
    try {
      const res = await fetch(`${API_BASE}/api/v1/settings`);
      const data = await res.json();
      return { ...DEFAULT_SETTINGS, ...(data.data || {}) };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  },

  // Update system settings (Staff only)
  async updateSettings(settings: Partial<SystemSettings>): Promise<{ success: boolean; message?: string }> {
    const res = await fetch(`${API_BASE}/api/v1/settings`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(settings),
    });
    return handleResponse(res);
  },

  async getAgenda(): Promise<AgendaItem[]> {
    try {
      const res = await fetch(`${API_BASE}/api/v1/events/1/agenda`);
      const data = await handleResponse(res);
      return data.data || [];
    } catch {
      return [];
    }
  },

  async replaceAgenda(items: AgendaItem[]): Promise<AgendaItem[]> {
    const res = await fetch(`${API_BASE}/api/v1/events/1/agenda`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ items }),
    });
    if (res.status === 401) return handleResponse(res);
    if (res.status === 404) {
      throw new Error('ไม่พบ Agenda API กรุณา restart backend แล้วลองอีกครั้ง');
    }
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(data?.message || `บันทึกกำหนดการไม่สำเร็จ (HTTP ${res.status})`);
    }
    return data.data || [];
  },

  // Get eligible participants for lucky draw (Public)
  async getEligibleLuckyDraw(): Promise<Participant[]> {
    try {
      const res = await fetch(`${API_BASE}/api/v1/events/1/lucky-draw/eligible`, { headers: getAuthHeaders() });
      const data = await handleResponse(res);
      return data.data || [];
    } catch {
      return [];
    }
  },

  // Lucky Draw Spin
  // Staff only. Throws Error with `code`: PRIZE_SOLD_OUT, PRIZE_INACTIVE, PRIZE_NOT_FOUND, NO_ELIGIBLE_PARTICIPANTS, NETWORK_ERROR…
  async luckyDrawSpin(prizeName: string): Promise<LuckyDrawWinner> {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15_000);
    let res: Response;
    try {
      res = await fetch(`${API_BASE}/api/v1/events/1/lucky-draw/spin`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ prize_name: prizeName }),
        signal: controller.signal,
      });
    } catch {
      throw Object.assign(new Error('NETWORK_ERROR'), { code: 'NETWORK_ERROR' });
    } finally {
      window.clearTimeout(timeoutId);
    }
    if (res.status === 401) await handleResponse(res);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) throw Object.assign(new Error(data.message || 'SPIN_FAILED'), { code: data.error || 'SERVER_ERROR' });
    return data.data;
  },

  // Public: past winners (newest last), used by the LED signage
  async getLuckyDrawWinners(): Promise<LuckyWinnerData[]> {
    try {
      const res = await fetch(`${API_BASE}/api/v1/events/1/lucky-draw/winners`);
      const data = await handleResponse(res);
      return data.data || [];
    } catch {
      return [];
    }
  },

  // Organization types (public list; staff-only changes). Throws with the server's message on failure.
  async getOrganizationTypes(activeOnly = false): Promise<OrganizationType[]> {
    try {
      const res = await fetch(`${API_BASE}/api/v1/events/1/organization-types${activeOnly ? '?active=true' : ''}`);
      const data = await handleResponse(res);
      return data.data || [];
    } catch {
      return [];
    }
  },

  async saveOrganizationType(type: Pick<OrganizationType, 'name_th' | 'name_en' | 'color' | 'is_active'> & { id?: number }): Promise<OrganizationType> {
    const res = await fetch(`${API_BASE}/api/v1/events/1/organization-types${type.id ? `/${type.id}` : ''}`, {
      method: type.id ? 'PUT' : 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(type),
    });
    if (res.status === 401) await handleResponse(res);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) throw Object.assign(new Error(data.message || `API Error: ${res.status}`), { code: data.error });
    return data.data;
  },

  async deleteOrganizationType(id: number): Promise<void> {
    const res = await fetch(`${API_BASE}/api/v1/events/1/organization-types/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
    if (res.status === 401) await handleResponse(res);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) throw Object.assign(new Error(data.message || `API Error: ${res.status}`), { code: data.error, usage: data.usage_count });
  },

  async reorderOrganizationTypes(ids: number[]): Promise<OrganizationType[]> {
    const res = await fetch(`${API_BASE}/api/v1/events/1/organization-types/reorder`, { method: 'PUT', headers: getAuthHeaders(), body: JSON.stringify({ ids }) });
    if (res.status === 401) await handleResponse(res);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) throw Object.assign(new Error(data.message || `API Error: ${res.status}`), { code: data.error });
    return data.data || [];
  },

  async getPrizes(activeOnly = false): Promise<Prize[]> {
    const res = await fetch(`${API_BASE}/api/v1/events/1/prizes${activeOnly ? '?active=true' : ''}`);
    const data = await handleResponse(res);
    return data.data || [];
  },

  // Save a new draw order (prize ids, first = ลำดับที่ 1)
  async reorderPrizes(prizeIds: number[]): Promise<Prize[]> {
    const res = await fetch(`${API_BASE}/api/v1/events/1/prizes/reorder`, { method: 'PUT', headers: getAuthHeaders(), body: JSON.stringify({ prize_ids: prizeIds }) });
    const data = await handleResponse(res);
    return data.data || [];
  },

  // Excel import: updates prizes matched by code/name, creates the rest. Throws with the server's message.
  async importPrizes(rows: { row: number; sort_order: number; name: string; code: string; description: string; quantity: number; is_active: boolean; image: string }[]): Promise<{ created: number; updated: number }> {
    const res = await fetch(`${API_BASE}/api/v1/events/1/prizes/import`, { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify({ prizes: rows }) });
    if (res.status === 401) await handleResponse(res);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) throw new Error(data.message || `API Error: ${res.status}`);
    return data.data;
  },

  async createPrize(prize: Prize): Promise<Prize> {
    const res = await fetch(`${API_BASE}/api/v1/events/1/prizes`, { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify(prize) });
    const data = await handleResponse(res);
    return data.data;
  },

  async updatePrize(id: number, prize: Prize): Promise<Prize> {
    const res = await fetch(`${API_BASE}/api/v1/events/1/prizes/${id}`, { method: 'PUT', headers: getAuthHeaders(), body: JSON.stringify(prize) });
    const data = await handleResponse(res);
    return data.data;
  },

  async deletePrize(id: number): Promise<void> {
    const res = await fetch(`${API_BASE}/api/v1/events/1/prizes/${id}`, { method: 'DELETE', headers: getAuthHeaders() });
    await handleResponse(res);
  },

  // Add participant manually
  // Bulk import participants (Staff CMS). Throws with the server's message on failure.
  async importParticipants(rows: { row: number; name: string; company: string; position?: string; email?: string; phone?: string; attendee_type?: string; organization_type?: string }[]): Promise<{
    imported_count: number;
    skipped_count: number;
    skipped: { row: number; reason: string }[];
  }> {
    const res = await fetch(`${API_BASE}/api/v1/participants/import`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ participants: rows }),
    });
    if (res.status === 401) await handleResponse(res);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) throw new Error(data.message || `API Error: ${res.status}`);
    return data.data;
  },

  async addParticipant(data: {
    name: string;
    company: string;
    position?: string;
    email?: string;
    phone?: string;
    status?: string;
    profile_picture?: string;
    attendee_type?: string;
    organization_type_id?: number | null;
    organization_type_other?: string | null;
    custom_fields?: Record<string, string | string[]>;
  }): Promise<Participant | null> {
    try {
      const res = await fetch(`${API_BASE}/api/v1/participants`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(data),
      });
      const result = await handleResponse(res);
      return result.data || null;
    } catch {
      return null;
    }
  },

  // Edit participant
  async editParticipant(id: number, data: Partial<Participant>): Promise<Participant | null> {
    try {
      const res = await fetch(`${API_BASE}/api/v1/participants/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(data),
      });
      const result = await handleResponse(res);
      return result.data || null;
    } catch {
      return null;
    }
  },

  // Delete participant
  async deleteParticipant(id: number): Promise<boolean> {
    try {
      const res = await fetch(`${API_BASE}/api/v1/participants/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      await handleResponse(res);
      return true;
    } catch {
      return false;
    }
  },

  // Everything the backup file holds. Unlike the getters above it throws when any part fails,
  // so a backup is never silently incomplete (Admin; the attendee list needs a staff login).
  async getBackupSources(): Promise<{ settings: SystemSettings; organizationTypes: OrganizationType[]; agenda: AgendaItem[]; prizes: Prize[]; participants: Participant[]; winners: LuckyWinnerData[] }> {
    const get = async (path: string) => {
      const data = await handleResponse(await fetch(`${API_BASE}/api/v1${path}`, { headers: getAuthHeaders() }));
      if (!data.success) throw new Error(data.message || `API Error: ${path}`);
      return data.data;
    };
    const [settings, organizationTypes, agenda, prizes, participants, winners] = await Promise.all([
      get('/settings'), get('/events/1/organization-types'), get('/events/1/agenda'), get('/events/1/prizes'),
      get('/participants'), get('/events/1/lucky-draw/winners'),
    ]);
    return { settings: { ...DEFAULT_SETTINGS, ...settings }, organizationTypes, agenda, prizes, participants, winners };
  },

  // Backup & reset (Admin): how much each reset would remove. Throws on failure.
  async getResetSummary(): Promise<ResetSummary> {
    const res = await fetch(`${API_BASE}/api/v1/events/1/reset-summary`, { headers: getAuthHeaders() });
    return (await handleResponse(res)).data;
  },

  // Puts the sections back to their defaults (all or nothing). Throws with the server's code on failure.
  async resetData(sections: ResetSection[]): Promise<ResetResult> {
    const res = await fetch(`${API_BASE}/api/v1/events/1/reset`, { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify({ sections }) });
    if (res.status === 401) await handleResponse(res);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) throw Object.assign(new Error(data.message || `API Error: ${res.status}`), { code: data.error });
    return data.data;
  },

  // Self-service password change (any logged-in Admin or Staff)
  async changeMyPassword(currentPassword: string, newPassword: string): Promise<void> {
    const res = await fetch(`${API_BASE}/api/v1/auth/change-password`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    });
    if (res.status === 401) await handleResponse(res);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) throw new Error(data.message || 'เปลี่ยนรหัสผ่านไม่สำเร็จ');
  },

  // Admin account management (protected 'admin' & 'staff' cannot be deleted)
  async getUsers(): Promise<StaffAccount[]> {
    const res = await fetch(`${API_BASE}/api/v1/users`, { headers: getAuthHeaders() });
    return (await handleResponse(res)).data || [];
  },

  async createUser(payload: { username: string; password: string; fullname: string; role: 'Admin' | 'Staff'; email?: string }): Promise<StaffAccount> {
    const res = await fetch(`${API_BASE}/api/v1/users`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (res.status === 401) await handleResponse(res);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) throw new Error(data.message || 'สร้างบัญชีไม่สำเร็จ');
    return data.data;
  },

  async resetUserPassword(id: number, password: string): Promise<void> {
    const res = await fetch(`${API_BASE}/api/v1/users/${id}/password`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ password }),
    });
    if (res.status === 401) await handleResponse(res);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) throw new Error(data.message || 'อัปเดตรหัสผ่านไม่สำเร็จ');
  },

  async setUserStatus(id: number, active_status: boolean): Promise<StaffAccount> {
    const res = await fetch(`${API_BASE}/api/v1/users/${id}/status`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ active_status }),
    });
    if (res.status === 401) await handleResponse(res);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) throw new Error(data.message || 'เปลี่ยนสถานะไม่สำเร็จ');
    return data.data;
  },

  async deleteUser(id: number): Promise<void> {
    const res = await fetch(`${API_BASE}/api/v1/users/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
    });
    if (res.status === 401) await handleResponse(res);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) throw new Error(data.message || 'ลบบัญชีไม่สำเร็จ');
  },

  async getPodium(eventId = 1): Promise<PodiumWinner[]> {
    const res = await fetch(`${API_BASE}/api/v1/events/${eventId}/podium`);
    const data = await handleResponse(res);
    return (data.data || []) as PodiumWinner[];
  },

  async setAwardRank(participantId: number, awardRank: 1 | 2 | 3 | null): Promise<PodiumWinner[]> {
    const res = await fetch(`${API_BASE}/api/v1/participants/${participantId}/award-rank`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ award_rank: awardRank }),
    });
    const data = await handleResponse(res);
    return (data.data || []) as PodiumWinner[];
  },
};

export interface StaffAccount {
  user_id: number;
  username: string;
  fullname: string;
  role: 'Admin' | 'Staff';
  email?: string | null;
  active_status: boolean;
  is_protected: boolean;
  created_at?: string;
}

export default api;
