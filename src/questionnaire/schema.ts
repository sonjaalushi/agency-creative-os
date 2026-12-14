/**
 * The questionnaire is defined ONCE, here. The agency form and the client form both render
 * from it. The server validates submits against the same required list, stored per
 * schema_version in `questionnaire_schema_versions` (see supabase/migrations). A fitness test
 * (src/questionnaire/schema.test.ts) fails if the two drift.
 *
 * To add or change a question: edit this file, bump SCHEMA_VERSION, add a migration that
 * inserts the new version row (required_keys, allowed_keys, link_fields).
 *
 * Never add a field that collects a password, access token or API key.
 */
import { z } from 'zod';

export const SCHEMA_VERSION = 1;

export type FieldType =
  | 'text'
  | 'textarea'
  | 'url'
  | 'urls' // one URL per line
  | 'select'
  | 'multiselect'
  | 'products'
  | 'competitors';

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: string[];
  help?: string;
  placeholder?: string;
  /** When set, links in this field appear in "Client assets" under this category. */
  assetCategory?: string;
}

export interface SectionDef {
  id: string;
  title: string;
  fields: FieldDef[];
}

export const COUNTRIES = [
  'United States', 'United Kingdom', 'Canada', 'Australia', 'Germany', 'France', 'Netherlands',
  'Spain', 'Italy', 'Ireland', 'Sweden', 'Denmark', 'Norway', 'Switzerland', 'Austria', 'Belgium',
  'Poland', 'New Zealand', 'United Arab Emirates', 'Albania', 'Other EU', 'Worldwide',
];
export const CHANNELS = [
  'Meta', 'TikTok', 'Google / YouTube', 'Snapchat', 'Pinterest', 'AppLovin', 'Amazon',
  'Influencer / creator', 'Email / SMS', 'Organic social', 'Other',
];
export const CURRENCIES = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'CHF', 'SEK', 'DKK', 'NOK', 'ALL'];
export const KPIS = ['CPA', 'ROAS', 'MER', 'nCAC', 'CAC payback', 'CTR', 'Thumb-stop rate', 'Subscriptions started', 'Other'];
export const ATTRIBUTION = [
  'Meta 7-day click / 1-day view', 'Meta 7-day click', 'Meta 1-day click', 'Triple Whale',
  'Northbeam', 'GA4', 'Post-purchase survey', 'Not sure',
];

export const SECTIONS: SectionDef[] = [
  {
    id: 'brand',
    title: 'Brand & markets',
    fields: [
      { key: 'brand_name', label: 'Brand name', type: 'text', required: true },
      { key: 'website', label: 'Main website', type: 'url', required: true, placeholder: 'https://', assetCategory: 'Brand landing pages' },
      { key: 'markets', label: 'Primary markets / shipping countries', type: 'multiselect', required: true, options: COUNTRIES, help: 'Select all that apply.' },
      { key: 'channels', label: 'Primary acquisition channels', type: 'multiselect', required: true, options: CHANNELS },
      { key: 'guidelines_url', label: 'Brand guidelines link', type: 'url', placeholder: 'https://', assetCategory: 'Brand guidelines' },
    ],
  },
  {
    id: 'products',
    title: 'Products & offers',
    fields: [
      { key: 'products', label: 'Products', type: 'products', help: 'Name, price, currency and whether it is a subscription.' },
      { key: 'proof_points', label: 'Proof points', type: 'textarea', help: 'Reviews, awards, studies, numbers you can stand behind.' },
      { key: 'claims_restrictions', label: 'Claims restrictions', type: 'textarea', help: 'What we must never say or imply.' },
    ],
  },
  {
    id: 'customer',
    title: 'Customer & positioning',
    fields: [
      { key: 'audiences', label: 'Top 3 audiences / personas', type: 'textarea' },
      { key: 'angles', label: 'Existing angles / mechanisms', type: 'textarea' },
    ],
  },
  {
    id: 'competitors',
    title: 'Competitors & landing pages',
    fields: [
      { key: 'competitors_direct', label: 'Direct competitors (up to 3)', type: 'competitors' },
      { key: 'competitors_indirect', label: 'Indirect competitors (up to 3)', type: 'competitors' },
      { key: 'own_landing_pages', label: 'Your landing pages', type: 'urls', help: 'One URL per line.', assetCategory: 'Brand landing pages' },
      { key: 'competitor_landing_pages', label: 'Competitor landing pages', type: 'urls', help: 'One URL per line.', assetCategory: 'Competitor landing pages' },
    ],
  },
  {
    id: 'goals',
    title: 'Goals & creative history',
    fields: [
      { key: 'primary_kpi', label: 'Primary KPI', type: 'select', required: true, options: KPIS },
      { key: 'currency', label: 'Reporting currency', type: 'select', required: true, options: CURRENCIES },
      { key: 'attribution', label: 'Attribution setup', type: 'select', options: ATTRIBUTION },
      { key: 'winning_creatives', label: 'Winning creatives (links)', type: 'urls', help: 'One URL per line.', assetCategory: 'Winning creatives' },
      { key: 'failed_tests', label: 'Failed tests', type: 'textarea' },
      { key: 'naming_convention_url', label: 'Existing naming convention (link)', type: 'url', placeholder: 'https://', assetCategory: 'Naming convention' },
    ],
  },
  {
    id: 'assets',
    title: 'Assets & access',
    fields: [
      { key: 'asset_folders', label: 'Asset folders / scripts', type: 'urls', help: 'Shared folder links, one per line.', assetCategory: 'Asset folders & scripts' },
      { key: 'customer_research', label: 'Customer research', type: 'urls', help: 'Survey exports, reviews, interviews. One link per line.', assetCategory: 'Customer research' },
      { key: 'product_evidence', label: 'Product evidence & restrictions', type: 'urls', help: 'Studies, specs, approved claims. One link per line.', assetCategory: 'Product evidence & restrictions' },
      { key: 'accounts_to_register', label: 'Account names / IDs to register', type: 'textarea', help: 'Ad account IDs, page names, Triple Whale workspace. Never share passwords, tokens or API keys.' },
      { key: 'script_destination', label: 'Script destination', type: 'text', help: 'Where scripts should be delivered (e.g. a shared folder name).' },
    ],
  },
];

export const ALL_FIELDS: FieldDef[] = SECTIONS.flatMap((s) => s.fields);
export const REQUIRED_KEYS: string[] = ALL_FIELDS.filter((f) => f.required).map((f) => f.key);
export const ALLOWED_KEYS: string[] = [...ALL_FIELDS.map((f) => f.key), 'files'];
export const LINK_FIELDS: Record<string, string> = Object.fromEntries(
  ALL_FIELDS.filter((f) => f.assetCategory).map((f) => [f.key, f.assetCategory as string]),
);

// ---- Zod: shape of a saved draft (lenient) and of a submit (required enforced)
const url = z.string().trim().url().regex(/^https?:\/\//i, 'Must start with http:// or https://');
const product = z.object({
  name: z.string().trim().max(200).default(''),
  price: z.string().trim().max(50).default(''),
  currency: z.string().max(10).default(''),
  subscription: z.boolean().default(false),
});
const competitor = z.object({ name: z.string().trim().max(200).default(''), url: z.string().trim().max(500).default('') });
export const fileRef = z.object({
  path: z.string(),
  name: z.string(),
  size: z.number().max(52428800),
  mime: z.string(),
  field: z.string(),
});

function fieldSchema(f: FieldDef): z.ZodTypeAny {
  switch (f.type) {
    case 'multiselect':
      return z.array(z.enum(f.options as [string, ...string[]]));
    case 'select':
      return z.union([z.enum(f.options as [string, ...string[]]), z.literal('')]);
    case 'url':
      return z.union([url, z.literal('')]);
    case 'products':
      return z.array(product).max(20);
    case 'competitors':
      return z.array(competitor).max(3);
    default:
      return z.string().max(5000);
  }
}

export const draftSchema = z
  .object({
    ...Object.fromEntries(ALL_FIELDS.map((f) => [f.key, fieldSchema(f).optional()])),
    files: z.array(fileRef).max(50).optional(),
  })
  .strict();

export type Answers = Record<string, unknown>;

export function isFilled(v: unknown): boolean {
  if (v === null || v === undefined) return false;
  if (typeof v === 'string') return v.trim().length > 0;
  if (Array.isArray(v)) return v.length > 0;
  return true;
}

export function missingRequired(answers: Answers): string[] {
  return REQUIRED_KEYS.filter((k) => !isFilled(answers[k]));
}

export function sectionProgress(answers: Answers): { done: number; total: number } {
  const total = ALL_FIELDS.length;
  const done = ALL_FIELDS.filter((f) => isFilled(answers[f.key])).length;
  return { done, total };
}

/** Labels for the Client assets tab: every asset category, in display order. */
export const ASSET_CATEGORIES: string[] = Array.from(new Set(Object.values(LINK_FIELDS).concat(['Uploaded files'])));
