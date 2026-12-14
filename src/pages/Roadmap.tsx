import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { usePublished } from '@/lib/api';
import { ENTRY_TYPES, type EntryType } from '@/lib/types';
import { MODULES, moduleBySlug, toCode } from '@/roadmap/modules';
import { Card, Empty, Loading, Notice, PageHeader, Pill } from '@/components/ui';

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <Card>
      <h2 className="mb-2 text-sm font-black uppercase tracking-wider text-forest">{title}</h2>
      <ul className="list-disc space-y-1 pl-5 text-sm text-ink">{items.map((i) => <li key={i}>{i}</li>)}</ul>
    </Card>
  );
}

export default function Roadmap() {
  const { slug, clientId } = useParams();
  const m = moduleBySlug(slug);
  if (!m) return <Empty title="Module not found"><Link className="underline" to="/">Back</Link></Empty>;
  const base = clientId ? `/c/${clientId}/roadmap` : '/roadmap';
  return (
    <div className="max-w-5xl">
      <PageHeader eyebrow={`Module ${m.no} · Design`} title={m.title} sub={m.oneLiner}
        actions={<div className="flex gap-2"><Pill tone="amber">Roadmap · not built</Pill>{m.usesAI ? <Pill>Uses AI (after approval)</Pill> : <Pill tone="green">No AI</Pill>}</div>} />
      <Notice tone="amber">
        This page is the <b>planned design</b>, for review. Nothing here is live and nothing is saved. Comments and corrections are welcome before it is built.
      </Notice>
      <Card className="mb-4"><p className="text-sm text-ink">{m.purpose}</p>
        <p className="mt-2 text-xs text-ink-muted">Depends on: {m.dependsOn.map((d) => `Module ${d}`).join(', ')}</p></Card>
      {m.slug === 'naming' && <NamingPreview clientId={clientId} />}
      <div className="grid gap-4 md:grid-cols-2">
        <List title="How it will work" items={m.flow} />
        <List title="Reads" items={m.reads} />
        <List title="Produces" items={m.produces} />
        <List title="Rules it keeps" items={m.rules} />
      </div>
      <div className="mt-4"><List title="Needed from Chantal before we build" items={m.needs} /></div>
      <nav className="mt-6 flex flex-wrap gap-2 text-xs" aria-label="Other modules">
        {MODULES.map((o) => (
          <Link key={o.slug} to={`${base}/${o.slug}`}
            className={`rounded-full border px-3 py-1 font-bold ${o.slug === m.slug ? 'border-forest bg-forest text-white' : 'border-line text-forest hover:bg-mint-100'}`}>{o.no} · {o.title}</Link>
        ))}
      </nav>
    </div>
  );
}

const PICK: EntryType[] = ['audience', 'persona', 'main_angle', 'sub_angle', 'ump', 'ums'];
const FORMATS = ['UGC', 'Static', 'Carousel', 'Talking head', 'Podcast'];
const KINDS = ['NetNew', 'Iteration', 'Swipe'];

function NamingPreview({ clientId }: { clientId?: string }) {
  const pub = usePublished(clientId);
  const [sel, setSel] = useState<Partial<Record<EntryType, string>>>({});
  const [concept, setConcept] = useState('MorningRitual');
  const [format, setFormat] = useState(FORMATS[0]);
  const [kind, setKind] = useState(KINDS[0]);
  const [creator, setCreator] = useState('Creator01');
  const groups = pub.data?.groups;
  const name = useMemo(() => {
    if (!groups) return '';
    const client = toCode(pub.data!.client.name.replace(/—.*$/, ''), 8).toUpperCase();
    const parts = [client, `v${pub.data!.version_no}`];
    for (const t of PICK) {
      const e = groups[t]?.find((x) => x.id === sel[t]) ?? groups[t]?.[0];
      parts.push(e ? toCode(e.label) : 'NA');
    }
    parts.push(toCode(concept) || 'Concept', format.replace(/\s+/g, ''), toCode(creator) || 'Creator', kind);
    return parts.join('_');
  }, [groups, pub.data, sel, concept, format, creator, kind]);

  if (!clientId) return <Card className="mb-4"><p className="text-sm text-ink-soft">Select a client in the sidebar to try the naming preview with its published foundation.</p></Card>;
  if (pub.isLoading) return <Loading />;
  if (!pub.data) return <Card className="mb-4"><p className="text-sm text-ink-soft">This client has no published foundation yet. Publish v1 in Brand foundation to try the preview.</p></Card>;
  return (
    <Card className="mb-4">
      <div className="mb-3 flex items-center gap-2"><h2 className="font-black text-forest">Try it — naming preview</h2><Pill>Illustrative format</Pill></div>
      <p className="mb-4 text-xs text-ink-soft">Dropdowns show only approved entries from {pub.data.client.name} · v{pub.data.version_no}. The field order and codes below are a placeholder until Chantal’s naming rules are confirmed.</p>
      <div className="grid gap-3 md:grid-cols-3">
        {PICK.map((t) => (
          <label key={t} className="text-xs font-bold text-ink-soft">{ENTRY_TYPES.find((x) => x.type === t)!.label}
            <select className="input mt-1" value={sel[t] ?? groups![t]?.[0]?.id ?? ''} onChange={(e) => setSel({ ...sel, [t]: e.target.value })}>
              {(groups![t] ?? []).map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
            </select>
          </label>
        ))}
        <label className="text-xs font-bold text-ink-soft">Concept<input className="input mt-1" value={concept} maxLength={40} onChange={(e) => setConcept(e.target.value)} /></label>
        <label className="text-xs font-bold text-ink-soft">Visual format
          <select className="input mt-1" value={format} onChange={(e) => setFormat(e.target.value)}>{FORMATS.map((f) => <option key={f}>{f}</option>)}</select></label>
        <label className="text-xs font-bold text-ink-soft">Creator<input className="input mt-1" value={creator} maxLength={30} onChange={(e) => setCreator(e.target.value)} /></label>
        <label className="text-xs font-bold text-ink-soft">Type
          <select className="input mt-1" value={kind} onChange={(e) => setKind(e.target.value)}>{KINDS.map((f) => <option key={f}>{f}</option>)}</select></label>
      </div>
      <div className="mt-4 rounded-lg bg-forest p-3 font-mono text-xs text-white break-all" aria-label="Generated name">{name}</div>
      <p className="mt-2 text-xs text-ink-muted">In the real module each part is a short permanent code tied to the entry ID (e.g. AUD03), so renaming an entry never breaks old names.</p>
    </Card>
  );
}
