import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useClientMutation, useEntries, useOverview, usePublished, useSources, useVersions } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { friendlyError, rpc, supabase } from '@/lib/supabase';
import { ENTRY_TYPES, type Entry, type EntryType } from '@/lib/types';
import { Button, Card, Dialog, Empty, ErrorBox, Field, Loading, PageHeader, Pill, fmtDate } from '@/components/ui';

type Draft = Partial<Entry> & { type: EntryType };

export default function Foundation() {
  const { clientId } = useParams();
  const { isAdmin } = useAuth();
  const versions = useVersions(clientId);
  const [vno, setVno] = useState<number | undefined>();
  const published = usePublished(clientId, vno);
  const entries = useEntries(clientId);
  const ov = useOverview(clientId);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [filter, setFilter] = useState<'pending' | 'all' | EntryType>('pending');
  const [publishing, setPublishing] = useState(false);

  const approve = useClientMutation(clientId, (id: string) => rpc('approve_entry', { p_entry: id }));
  const reject = useClientMutation(clientId, (id: string) => rpc('reject_entry', { p_entry: id, p_notes: null }));
  const remove = useClientMutation(clientId, async (id: string) => {
    const { error } = await supabase.from('foundation_entries').delete().eq('id', id);
    if (error) throw new Error(error.message);
  });

  const all = entries.data ?? [];
  const byId = new Map(all.map((e) => [e.id, e]));
  const queue = all.filter((e) =>
    filter === 'pending' ? e.status === 'draft' : filter === 'all' ? true : e.type === filter);
  const approvedTypes = new Set(all.filter((e) => e.status === 'approved').map((e) => e.type));
  const missingGroups = ENTRY_TYPES.filter((t) => !approvedTypes.has(t.type)).map((t) => t.plural);
  const qSubmitted = ov.data?.questionnaire.status === 'submitted';
  const canPublish = isAdmin && missingGroups.length === 0 && qSubmitted;
  const publishHint = !isAdmin ? 'Only an agency admin can publish.'
    : !qSubmitted ? 'Questionnaire must be submitted first.'
    : missingGroups.length ? `Needs an approved entry in: ${missingGroups.join(', ')}.` : 'Publishes all approved entries as a new immutable version.';

  function exportJson() {
    const d = published.data;
    if (!d) return;
    const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `foundation-${d.client.name.replace(/[^\w]+/g, '-').toLowerCase()}-v${d.version_no}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const notPublished = published.error && /not_found/.test((published.error as Error).message);

  return (
    <div className="max-w-6xl">
      <PageHeader eyebrow="Review & publish" title="Brand foundation"
        sub="One approved set of audiences, personas, angles and mechanisms. Research and changes stay below." />

      <Card className="mb-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-black text-forest">Final foundation</h2>
            {published.data ? (
              <p className="text-sm text-ink-soft">
                Version {published.data.version_no} · {fmtDate(published.data.published_at)} ·{' '}
                {ENTRY_TYPES.reduce((n, t) => n + (published.data!.groups[t.type]?.length ?? 0), 0)} approved entries · immutable snapshot
              </p>
            ) : <p className="text-sm text-ink-soft">Not published yet.</p>}
            <p className="text-xs text-ink-muted">Edits to draft records do not alter a published version.</p>
          </div>
          <div className="flex items-center gap-2">
            {(versions.data?.length ?? 0) > 1 && (
              <select aria-label="Version" className="input w-auto" value={vno ?? ''} onChange={(e) => setVno(e.target.value ? Number(e.target.value) : undefined)}>
                <option value="">Latest</option>
                {versions.data!.map((v) => <option key={v.id} value={v.version_no}>v{v.version_no} · {fmtDate(v.published_at)}</option>)}
              </select>
            )}
            <Button onClick={exportJson} disabled={!published.data}>Export JSON</Button>
          </div>
        </div>
        {published.isLoading ? <Loading /> : notPublished ? (
          <Empty title="No published foundation yet">Add entries below, approve at least one in each of the six groups, then publish.</Empty>
        ) : published.error ? <ErrorBox error={published.error} onRetry={() => published.refetch()} /> : (
          <div className="grid gap-3 md:grid-cols-3">
            {ENTRY_TYPES.map((t) => {
              const items = published.data!.groups[t.type] ?? [];
              return (
                <div key={t.type} className="rounded-lg border border-line bg-mint-50 p-3">
                  <div className="mb-2 flex items-center justify-between"><p className="text-sm font-black">{t.plural}</p><Pill>{items.length}</Pill></div>
                  <div className="space-y-2">
                    {items.map((e) => (
                      <div key={e.id} className="rounded-lg border border-line bg-white p-3">
                        <p className="text-sm font-bold">{e.label}</p>
                        <p className="text-xs text-ink-soft">{e.definition}</p>
                        {e.parent_id && <p className="mt-1 text-[11px] text-ink-muted">Parent: {byId.get(e.parent_id)?.label ?? e.parent_id.slice(0, 8)}</p>}
                        <p className="mt-1 text-[11px] text-ink-muted">{e.product_scope} · {e.confidence} confidence · ID {e.id.slice(0, 8)}</p>
                        {!vno && byId.get(e.id)?.status === 'approved' && (
                          <Button size="sm" className="mt-2" onClick={() => setEditing({ ...e, id: undefined, supersedes_id: e.id, type: e.type })}>Propose edit</Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <Button onClick={() => setEditing({ type: 'audience', product_scope: 'all', confidence: 'low' })}>+ Add manual entry</Button>
            <span title={publishHint}>
              <Button variant="primary" disabled={!canPublish} onClick={() => setPublishing(true)}>Publish foundation</Button>
            </span>
          </div>
          <select aria-label="Filter entries" className="input w-auto" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)}>
            <option value="pending">Pending review</option><option value="all">All entries</option>
            {ENTRY_TYPES.map((t) => <option key={t.type} value={t.type}>{t.plural}</option>)}
          </select>
        </div>
        <h2 className="font-black text-forest">Pending research & changes</h2>
        <p className="mb-3 text-sm text-ink-soft">Edit, approve or reject proposed entries. {publishHint}</p>
        <ErrorBox error={approve.error ?? reject.error ?? remove.error ? new Error(friendlyError(approve.error ?? reject.error ?? remove.error)) : null} />
        {entries.isLoading ? <Loading /> : entries.error ? <ErrorBox error={entries.error} onRetry={() => entries.refetch()} /> : queue.length === 0 ? (
          <Empty title={filter === 'pending' ? 'Nothing waiting for review' : 'No entries'}>Use “+ Add manual entry” to propose research.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {queue.map((e) => (
              <li key={e.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] uppercase tracking-wider text-ink-muted">{ENTRY_TYPES.find((t) => t.type === e.type)?.label} · {e.confidence} confidence
                    {e.supersedes_id && <> · edits “{byId.get(e.supersedes_id)?.label}”</>}</p>
                  <p className="font-bold">{e.label} <StatusPill s={e.status} /></p>
                  <p className="text-sm text-ink-soft">{e.definition}</p>
                  {e.review_notes && <p className="mt-1 text-xs text-amber-ink">Notes: {e.review_notes}</p>}
                </div>
                {e.status === 'draft' && (
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => setEditing(e)}>Edit</Button>
                    <Button size="sm" variant="primary" loading={approve.isPending && approve.variables === e.id} onClick={() => approve.mutate(e.id)}>Approve</Button>
                    <Button size="sm" variant="danger" onClick={() => reject.mutate(e.id)}>Reject</Button>
                    <Button size="sm" variant="ghost" onClick={() => remove.mutate(e.id)}>Delete</Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {editing && <EntryDialog clientId={clientId!} draft={editing} entries={all} onClose={() => setEditing(null)} />}
      {publishing && <PublishDialog clientId={clientId!} onClose={() => setPublishing(false)} onDone={() => { setVno(undefined); setPublishing(false); }} />}
    </div>
  );
}

function StatusPill({ s }: { s: Entry['status'] }) {
  const m = { draft: ['Draft', 'amber'], approved: ['Approved', 'green'], rejected: ['Rejected', 'rose'], superseded: ['Superseded', 'grey'] } as const;
  return <Pill tone={m[s][1]}>{m[s][0]}</Pill>;
}

function EntryDialog({ clientId, draft, entries, onClose }: { clientId: string; draft: Draft; entries: Entry[]; onClose: () => void }) {
  const sources = useSources(clientId);
  const [d, setD] = useState<Draft>({ ...draft });
  const [evidence, setEvidence] = useState([...(draft.evidence_source_ids ?? []), ...(draft.evidence_urls ?? [])].join('\n'));
  const [err, setErr] = useState<string | null>(null);
  const isEdit = !!draft.id;
  const mains = entries.filter((e) => e.type === 'main_angle' && (e.status === 'approved' || e.status === 'draft'));
  const save = useClientMutation(clientId, async () => {
    const lines = evidence.split('\n').map((l) => l.trim()).filter(Boolean);
    const uuid = /^[0-9a-f-]{36}$/i;
    const ids = lines.filter((l) => uuid.test(l));
    const urls = lines.filter((l) => !uuid.test(l));
    if (urls.some((u) => !/^https?:\/\//i.test(u))) throw new Error('Evidence lines must be source IDs or URLs starting with https://');
    const row = {
      client_id: clientId, type: d.type, label: (d.label ?? '').trim(), definition: (d.definition ?? '').trim(),
      parent_id: d.type === 'sub_angle' ? d.parent_id || null : null, product_scope: (d.product_scope ?? 'all').trim() || 'all',
      evidence_source_ids: ids, evidence_urls: urls, confidence: d.confidence ?? 'low', review_notes: d.review_notes?.trim() || null,
      supersedes_id: d.supersedes_id ?? null,
    };
    const { error } = isEdit
      ? await supabase.from('foundation_entries').update(row).eq('id', draft.id!)
      : await supabase.from('foundation_entries').insert(row);
    if (error) throw new Error(friendlyError(error));
  });
  function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    if (!d.label?.trim() || !d.definition?.trim()) return setErr('Label and definition are required.');
    if (d.type === 'sub_angle' && !d.parent_id) return setErr('Choose the parent main angle for a sub-angle.');
    save.mutate(undefined as never, { onSuccess: onClose });
  }
  const title = d.supersedes_id ? 'Propose edit' : isEdit ? 'Edit draft entry' : 'Add foundation entry';
  return (
    <Dialog open onClose={onClose} title={title} wide>
      {d.supersedes_id && <p className="mb-3 text-sm text-ink-soft">Creates a new draft that replaces the approved entry only after it is approved. The published version stays unchanged.</p>}
      <form onSubmit={submit}>
        <Field label="Type" htmlFor="e-type">
          <select id="e-type" className="input" value={d.type} disabled={!!d.supersedes_id || isEdit} onChange={(e) => setD({ ...d, type: e.target.value as EntryType })}>
            {ENTRY_TYPES.map((t) => <option key={t.type} value={t.type}>{t.label} — {t.hint}</option>)}
          </select>
        </Field>
        <Field label="Label" required htmlFor="e-label"><input id="e-label" className="input" maxLength={120} value={d.label ?? ''} onChange={(e) => setD({ ...d, label: e.target.value })} /></Field>
        <Field label="Definition" required help="Keep names short; explain the exact meaning so the next agent can use it." htmlFor="e-def">
          <textarea id="e-def" rows={3} className="input" maxLength={4000} value={d.definition ?? ''} onChange={(e) => setD({ ...d, definition: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Parent main angle (if sub-angle)" htmlFor="e-parent">
            <select id="e-parent" className="input" disabled={d.type !== 'sub_angle'} value={d.parent_id ?? ''} onChange={(e) => setD({ ...d, parent_id: e.target.value || null })}>
              <option value="">—</option>
              {mains.map((m) => <option key={m.id} value={m.id}>{m.label}{m.status === 'draft' ? ' (draft)' : ''}</option>)}
            </select>
          </Field>
          <Field label="Product scope" htmlFor="e-scope"><input id="e-scope" className="input" value={d.product_scope ?? 'all'} onChange={(e) => setD({ ...d, product_scope: e.target.value })} /></Field>
        </div>
        <Field label="Evidence source IDs / verified URLs (one per line)" htmlFor="e-ev"
          help={sources.data?.length ? `Library IDs: ${sources.data.filter((s) => s.origin === 'agency').map((s) => `${s.title} = ${s.id}`).join(' · ')}` : undefined}>
          <textarea id="e-ev" rows={3} className="input font-mono text-xs" value={evidence} onChange={(e) => setEvidence(e.target.value)} />
        </Field>
        <Field label="Confidence" htmlFor="e-conf">
          <select id="e-conf" className="input" value={d.confidence ?? 'low'} onChange={(e) => setD({ ...d, confidence: e.target.value as Entry['confidence'] })}>
            <option value="low">low</option><option value="medium">medium</option><option value="high">high</option>
          </select>
        </Field>
        <Field label="Review notes / claims limitations" htmlFor="e-notes">
          <textarea id="e-notes" rows={2} className="input" value={d.review_notes ?? ''} onChange={(e) => setD({ ...d, review_notes: e.target.value })} />
        </Field>
        <ErrorBox error={err ? new Error(err) : save.error} />
        <div className="mt-3 flex gap-2">
          <Button type="submit" variant="primary" loading={save.isPending}>Save draft</Button>
          <Button type="button" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Dialog>
  );
}

function PublishDialog({ clientId, onClose, onDone }: { clientId: string; onClose: () => void; onDone: () => void }) {
  const [notes, setNotes] = useState('');
  const pub = useClientMutation(clientId, () => rpc('publish_foundation', { p_client: clientId, p_notes: notes.trim() || null }));
  return (
    <Dialog open onClose={onClose} title="Publish foundation">
      <p className="mb-3 text-sm text-ink-soft">All approved entries become a new, immutable version. Earlier versions stay retrievable. Naming will need review again.</p>
      <Field label="Version notes" htmlFor="p-notes"><textarea id="p-notes" rows={3} className="input" value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
      <ErrorBox error={pub.error ? new Error(friendlyError(pub.error)) : null} />
      <div className="mt-3 flex gap-2">
        <Button variant="primary" loading={pub.isPending} onClick={() => pub.mutate(undefined as never, { onSuccess: onDone })}>Publish new version</Button>
        <Button onClick={onClose}>Cancel</Button>
      </div>
    </Dialog>
  );
}
