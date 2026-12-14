// Design notes for the roadmap modules (01–06). Static content only: nothing here calls an API,
// an LLM or writes to the database. Each module will become its own spec before it is built.

export interface RoadmapModule {
  slug: string;
  no: string;
  title: string;
  oneLiner: string;
  purpose: string;
  reads: string[];       // what it takes from Module 00 (or earlier modules)
  produces: string[];    // what it stores
  flow: string[];        // how a person uses it, step by step
  rules: string[];       // design rules it must keep
  needs: string[];       // open questions / inputs needed before it can be built
  usesAI: boolean;
  dependsOn: string[];
}

export const MODULES: RoadmapModule[] = [
  {
    slug: 'naming', no: '01', title: 'Naming convention', oneLiner: 'Build every campaign, ad set and ad name from the approved foundation.',
    purpose: 'Stop free-typed names. Every name is assembled from approved foundation entries and a few production fields, so performance data can later be grouped by audience, angle, UMP and so on.',
    reads: ['Published foundation (latest version): audiences, personas, main / sub-angles, UMP, UMS — by stable ID', 'Products from the questionnaire', 'Existing naming document (stored in Step 01 today)'],
    produces: ['Naming template per client (fields, order, separator, codes)', 'Generated names with the foundation version and entry IDs they were built from', 'A short code per entry (e.g. AUD03) that never changes once used'],
    flow: ['Admin sets the template once per client (or copies the agency default)', 'Strategist picks values from dropdowns — only approved entries appear', 'The name is generated and copied to Meta / TikTok', 'A new foundation version marks the template “review required”, as Step 01 does today'],
    rules: ['Codes are tied to entry IDs, never to labels — renaming an entry does not break old names', 'No AI. Deterministic: same inputs → same name', 'Old names stay valid after a new foundation version'],
    needs: ['Chantal’s current naming document or 5–10 real names with what each part means', 'Which platforms and levels (campaign / ad set / ad)', 'Separator and max length rules per platform'],
    usesAI: false, dependsOn: ['00'],
  },
  {
    slug: 'internal-intelligence', no: '02', title: 'Internal intelligence', oneLiner: 'Performance of our own ads, grouped by foundation entries.',
    purpose: 'Answer “which audience / angle / UMP is working?” by reading ad performance and decoding ad names produced by Module 01.',
    reads: ['Account registry from Module 00 (Meta, Triple Whale, TikTok IDs)', 'Generated names + entry IDs from Module 01', 'KPI, currency and attribution from the questionnaire'],
    produces: ['Daily performance snapshots per ad (spend, KPI, hook rate…)', 'Roll-ups by audience, persona, angle, UMP, UMS, format, creator', 'Winners / losers list per foundation version'],
    flow: ['Admin connects an account (read-only OAuth, token stored server-side only)', 'Nightly sync pulls ad-level metrics', 'Dashboard groups results by foundation entry', 'Strategist flags winners for Module 04'],
    rules: ['Read-only API scopes. Tokens never in the browser or the database in plain text', 'Ads with names that do not decode are shown as “unmapped”, never guessed', 'Data stays in the EU project'],
    needs: ['Meta / TikTok / Triple Whale API access for each client (start the requests now — approval takes weeks)', 'Primary KPI definitions per client', 'Which metrics Chantal actually uses weekly'],
    usesAI: false, dependsOn: ['00', '01'],
  },
  {
    slug: 'external-intelligence', no: '03', title: 'External intelligence', oneLiner: 'What competitors are running, mapped to our angles.',
    purpose: 'Collect competitor ads and landing pages and tag them against the client’s foundation so gaps and saturated angles are visible.',
    reads: ['Direct / indirect competitors and landing pages from the questionnaire', 'Published foundation angles and UMPs'],
    produces: ['Competitor ad library per client (link, first seen, still running)', 'Tags: which of our angles / UMPs each ad uses', 'Proposed new entries (drafts) for the foundation review queue'],
    flow: ['Weekly collection from public ad libraries', 'Strategist tags ads (later: AI proposes tags)', 'New ideas go to the Brand foundation review queue as drafts — a person approves'],
    rules: ['Public sources only', 'Anything proposed enters Module 00 as a draft, never auto-approved'],
    needs: ['Which sources to watch (Meta Ad Library, TikTok Creative Center, others)', 'How often', 'Who tags'],
    usesAI: true, dependsOn: ['00'],
  },
  {
    slug: 'creative-strategy', no: '04', title: 'Creative strategy (weekly)', oneLiner: 'A weekly brief: what to test next and why.',
    purpose: 'Combine internal results (02) and market signals (03) into a weekly test plan expressed in foundation terms.',
    reads: ['Winners / losers from Module 02', 'Competitor tags from Module 03', 'Published foundation'],
    produces: ['Weekly strategy document: hypotheses, concepts, which entries to test', 'Concept list handed to Copywriting (05) and Naming (01)'],
    flow: ['AI drafts the weekly brief using Chantal’s approved prompt', 'Strategist edits and approves', 'Approved concepts become briefs'],
    rules: ['Only approved prompts / skills (brief rule: no automation until Chantal approves them)', 'Every claim links to the data it came from', 'Human approval before anything is used'],
    needs: ['Chantal’s approved prompt and expected output format', 'An example of a good weekly strategy', 'Which LLMs (brief mentions two)'],
    usesAI: true, dependsOn: ['02', '03'],
  },
  {
    slug: 'copywriting', no: '05', title: 'Copywriting', oneLiner: 'Scripts and ad copy built from approved angles, UMP and UMS.',
    purpose: 'Draft hooks, scripts and primary text that stay inside the approved foundation and claims.',
    reads: ['Concepts from Module 04', 'Foundation entries + approved claims / proof sources', 'Brand voice from the questionnaire'],
    produces: ['Script drafts with the entry IDs they use', 'Export to the script destination recorded in Module 00'],
    flow: ['Pick a concept → AI drafts 3–5 variations', 'Copywriter edits, strategist approves', 'Approved script gets its name from Module 01'],
    rules: ['Only approved claims may appear', 'Human approval before export'],
    needs: ['Script templates / structures Chantal uses', 'Approved claims list per client', 'Script destination (Google Docs, Notion, …)'],
    usesAI: true, dependsOn: ['00', '04'],
  },
  {
    slug: 'video-qa', no: '06', title: 'Video reviewer & QA', oneLiner: 'Check edited videos against the script and brand rules before launch.',
    purpose: 'Catch problems before spend: wrong claims, missing disclaimers, off-brief hooks, format issues.',
    reads: ['Approved script from Module 05', 'Brand rules and approved claims', 'The uploaded video (private storage)'],
    produces: ['QA checklist result per video, with timestamps', 'Pass / fix-needed status that blocks launch'],
    flow: ['Editor uploads the cut', 'Automated checks + AI review against the checklist', 'Strategist signs off'],
    rules: ['Private storage only, same as Module 00', 'A person signs off; AI only flags'],
    needs: ['Chantal’s QA checklist', 'Formats and platforms', 'Who signs off'],
    usesAI: true, dependsOn: ['05'],
  },
];

export const moduleBySlug = (slug?: string) => MODULES.find((m) => m.slug === slug);

/** Turn an entry label into a stable-looking PascalCase code for the naming preview. */
export function toCode(label: string, max = 24) {
  return label.replace(/[^A-Za-z0-9 ]+/g, ' ').trim().split(/\s+/).map((w) => w[0]?.toUpperCase() + w.slice(1)).join('').slice(0, max);
}
