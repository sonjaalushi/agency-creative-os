export type Role = 'agency_admin' | 'agency_staff';
export type EntryType = 'audience' | 'persona' | 'main_angle' | 'sub_angle' | 'ump' | 'ums';

export const ENTRY_TYPES: { type: EntryType; label: string; plural: string; hint: string }[] = [
  { type: 'audience', label: 'Audience', plural: 'Audience', hint: 'Who they are' },
  { type: 'persona', label: 'Persona', plural: 'Persona', hint: 'How they think and buy' },
  { type: 'main_angle', label: 'Main angle', plural: 'Main angles', hint: 'Broad addressable market' },
  { type: 'sub_angle', label: 'Sub-angle', plural: 'Sub-angles', hint: 'Specific entry point' },
  { type: 'ump', label: 'UMP', plural: 'Problem mechanism (UMP)', hint: 'Why the problem exists' },
  { type: 'ums', label: 'UMS', plural: 'Solution mechanism (UMS)', hint: 'How the product addresses it' },
];

export interface Client {
  id: string; name: string; website: string | null; status: 'active' | 'archived'; is_demo: boolean; created_at: string;
}
export interface Context {
  user_id: string; email: string;
  memberships: { agency_id: string; agency_name: string; role: Role }[];
}
export interface Overview {
  checklist: { key: string; label: string; done: boolean }[];
  questionnaire: {
    status: 'draft' | 'awaiting_client' | 'submitted'; entry_route: 'client_link' | 'manual';
    submitted_at: string | null; submitted_by_label: string | null; missing_required: string[];
    has_active_link: boolean; schema_version: number;
  };
  client_assets: number; source_library: number;
  accounts: { total: number; connected: number };
  foundation: { latest_version_no: number | null; published_at: string | null; approved_counts: Record<string, number>; pending: number };
  naming: { status: 'required' | 'set_up'; document_ref: string | null; reviewed_at: string | null; foundation_version_no: number | null };
}
export interface Source {
  id: string; client_id: string; category: string; title: string; url: string | null; storage_path: string | null;
  file_name: string | null; mime: string | null; size: number | null; origin: 'questionnaire' | 'agency'; field_key: string | null; created_at: string;
}
export interface Account {
  id: string; client_id: string; type: string; display_name: string; provider_ref: string | null;
  relationship: string | null; status: 'unconnected' | 'connected' | 'error'; notes: string | null; created_at: string;
}
export interface Entry {
  id: string; client_id: string; type: EntryType; label: string; definition: string; parent_id: string | null;
  product_scope: string; evidence_source_ids: string[]; evidence_urls: string[]; confidence: 'low' | 'medium' | 'high';
  review_notes: string | null; status: 'draft' | 'approved' | 'rejected' | 'superseded'; supersedes_id: string | null;
  reviewed_at: string | null; created_at: string;
}
export interface FoundationSnapshot {
  schema: 'foundation.v1'; version_id: string; version_no: number; published_at: string; published_by: string; notes: string | null;
  client: { id: string; name: string; website: string | null };
  groups: Record<EntryType, (Omit<Entry, 'status' | 'client_id' | 'created_at' | 'reviewed_at'> & { approved_at: string })[]>;
}
export interface Link { id: string; expires_at: string; revoked_at: string | null; last_opened_at: string | null; created_at: string }

export const ACCOUNT_TYPES: { value: string; label: string }[] = [
  { value: 'meta_ad_account', label: 'Meta ad account' },
  { value: 'meta_instagram_page', label: 'Meta / Instagram page' },
  { value: 'partner_advertiser', label: 'Partner / whitelisted advertiser' },
  { value: 'triple_whale', label: 'Triple Whale' },
  { value: 'atria', label: 'Atria' },
  { value: 'tiktok', label: 'TikTok' },
  { value: 'script_destination', label: 'Script destination' },
];
export const SOURCE_CATEGORIES = [
  'Website / landing page', 'Brand book', 'Customer interviews', 'Reviews', 'Scripts', 'Winning ads', 'Failed ads',
  'Naming export', 'Research', 'Approved claims', 'Proof', 'Other',
];
