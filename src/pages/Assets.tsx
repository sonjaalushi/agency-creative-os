import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useAccounts, useClientMutation, useSources } from '@/lib/api';
import { friendlyError, supabase } from '@/lib/supabase';
import { ACCOUNT_TYPES, SOURCE_CATEGORIES, type Source } from '@/lib/types';
import { ASSET_CATEGORIES } from '@/questionnaire/schema';
import { looksLikeSecret } from '@/lib/secrets';
import { Button, Card, Empty, ErrorBox, Field, Loading, Notice, PageHeader, Pill, Tabs, fmtDate } from '@/components/ui';

type Tab = 'client' | 'library' | 'accounts';

export default function Assets() {
  const { clientId } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'client';
  return (
    <div className="max-w-5xl">
      <PageHeader eyebrow="Evidence and integrations" title="Assets & connections"
        sub="Review client-submitted materials, research evidence and account associations." />
      <Tabs<Tab> value={tab} onChange={(t) => setParams({ tab: t })}
        tabs={[{ value: 'client', label: 'Client assets' }, { value: 'library', label: 'Source library' }, { value: 'accounts', label: 'Ad accounts & tools' }]} />
      {tab === 'client' && <ClientAssets clientId={clientId!} />}
      {tab === 'library' && <Library clientId={clientId!} />}
      {tab === 'accounts' && <Accounts clientId={clientId!} />}
    </div>
  );
}

async function openFile(path: string) {
  const { data, error } = await supabase.storage.from('client-files').createSignedUrl(path, 60);
  if (error) return alert(error.message);
  window.open(data.signedUrl, '_blank', 'noopener');
}

function SourceItem({ s, onRemove }: { s: Source; onRemove?: () => void }) {
  return (
    <li className="flex items-center justify-between gap-3 py-1.5 text-sm">
      <span className="min-w-0 truncate">
        {s.url && <a href={s.url} target="_blank" rel="noreferrer noopener" className="text-forest-600 underline">{s.title}</a>}
        {s.storage_path && <button className="text-forest-600 underline" onClick={() => openFile(s.storage_path!)}>{s.file_name ?? s.title}</button>}
        {s.size != null && <span className="ml-2 text-xs text-ink-muted">{Math.round(s.size / 1024)} KB</span>}
      </span>
      {onRemove && <Button size="sm" variant="danger" onClick={onRemove}>Remove</Button>}
    </li>
  );
}

function ClientAssets({ clientId }: { clientId: string }) {
  const s = useSources(clientId);
  if (s.isLoading) return <Loading />;
  if (s.error) return <ErrorBox error={s.error} onRetry={() => s.refetch()} />;
  const mine = (s.data ?? []).filter((x) => x.origin === 'questionnaire');
  return (
    <Card>
      <h2 className="font-black text-forest">Materials from onboarding</h2>
      <p className="mb-4 text-sm text-ink-soft">Links and files saved in the questionnaire appear here automatically — no duplicate entry needed.</p>
      <div className="space-y-2">
        {ASSET_CATEGORIES.map((cat) => {
          const items = mine.filter((x) => x.category === cat);
          return (
            <div key={cat} className="rounded-lg border border-line px-4 py-2">
              <p className="text-sm font-bold">{cat}</p>
              {items.length ? <ul>{items.map((i) => <SourceItem key={i.id} s={i} />)}</ul> : <p className="text-xs text-ink-muted">Not supplied</p>}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function Library({ clientId }: { clientId: string }) {
  const s = useSources(clientId);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(SOURCE_CATEGORIES[0]);
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const add = useClientMutation(clientId, async () => {
    let storage: Partial<Source> = {};
    if (file) {
      if (file.size > 50 * 1024 * 1024) throw new Error('Files must be 50 MB or smaller.');
      const path = `${clientId}/library/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]+/g, '_').slice(-100)}`;
      const up = await supabase.storage.from('client-files').upload(path, file, { contentType: file.type });
      if (up.error) throw new Error(up.error.message);
      storage = { storage_path: path, file_name: file.name, mime: file.type, size: file.size };
    }
    const { error } = await supabase.from('sources').insert({
      client_id: clientId, title: title.trim(), category, url: url.trim() || null, origin: 'agency', ...storage,
    });
    if (error) throw new Error(error.message);
  });
  const remove = useClientMutation(clientId, async (src: Source) => {
    const { error } = await supabase.from('sources').delete().eq('id', src.id);
    if (error) throw new Error(error.message);
    if (src.storage_path) await supabase.storage.from('client-files').remove([src.storage_path]);
  });

  function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    if (!title.trim()) return setErr('Add a source title.');
    if (!url.trim() && !file) return setErr('Add a URL or attach a file.');
    if (url && !/^https?:\/\//i.test(url.trim())) return setErr('URL must start with https://');
    add.mutate(undefined as never, { onSuccess: () => { setTitle(''); setUrl(''); setFile(null); } });
  }
  const lib = (s.data ?? []).filter((x) => x.origin === 'agency');
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <h2 className="font-black text-forest">Add source</h2>
        <p className="mb-4 text-sm text-ink-soft">Website, landing page, brand book, interviews, scripts, winning/failed ads, naming exports, research, approved claims, proof.</p>
        <form onSubmit={submit}>
          <Field label="Source title" required htmlFor="s-title"><input id="s-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Brand guidelines" maxLength={300} /></Field>
          <Field label="Source category" htmlFor="s-cat">
            <select id="s-cat" className="input" value={category} onChange={(e) => setCategory(e.target.value)}>{SOURCE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </Field>
          <Field label="URL" htmlFor="s-url"><input id="s-url" className="input" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" /></Field>
          <Field label="Private file (optional, max 50 MB)" htmlFor="s-file">
            <input id="s-file" type="file" className="text-sm" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </Field>
          <ErrorBox error={err ? new Error(err) : add.error ? new Error(friendlyError(add.error)) : null} />
          <Button type="submit" variant="primary" className="mt-2" loading={add.isPending}>+ Add source</Button>
        </form>
      </Card>
      <Card>
        <h2 className="mb-2 font-black text-forest">Source library</h2>
        {s.isLoading ? <Loading /> : lib.length === 0 ? <Empty title="No evidence yet">Add research so foundation entries can reference it.</Empty> : (
          <ul className="divide-y divide-line">
            {lib.map((x) => (
              <li key={x.id} className="py-1">
                <p className="text-[11px] uppercase tracking-wider text-ink-muted">{x.category} · {fmtDate(x.created_at)} · ID {x.id.slice(0, 8)}</p>
                <ul><SourceItem s={x} onRemove={() => remove.mutate(x)} /></ul>
              </li>
            ))}
          </ul>
        )}
        <ErrorBox error={remove.error} />
      </Card>
    </div>
  );
}

function Accounts({ clientId }: { clientId: string }) {
  const a = useAccounts(clientId);
  const [form, setForm] = useState({ type: ACCOUNT_TYPES[0].value, display_name: '', provider_ref: '', relationship: '', notes: '' });
  const [err, setErr] = useState<string | null>(null);
  const add = useClientMutation(clientId, async () => {
    const { error } = await supabase.from('account_associations').insert({
      client_id: clientId, type: form.type, display_name: form.display_name.trim(),
      provider_ref: form.provider_ref.trim() || null, relationship: form.relationship.trim() || null, notes: form.notes.trim() || null,
    });
    if (error) throw new Error(error.message);
  });
  const remove = useClientMutation(clientId, async (id: string) => {
    const { error } = await supabase.from('account_associations').delete().eq('id', id);
    if (error) throw new Error(error.message);
  });
  function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    if (!form.display_name.trim()) return setErr('Add a display name.');
    if ([form.provider_ref, form.notes, form.relationship].some(looksLikeSecret)) {
      return setErr('That looks like a password, access token or API key. Store only account IDs and names — never credentials.');
    }
    add.mutate(undefined as never, { onSuccess: () => setForm({ ...form, display_name: '', provider_ref: '', relationship: '', notes: '' }) });
  }
  const label = (t: string) => ACCOUNT_TYPES.find((x) => x.value === t)?.label ?? t;
  return (
    <div className="space-y-4">
      <Card>
        <h2 className="font-black text-forest">Account associations</h2>
        <p className="mb-4 text-sm text-ink-soft">Multiple ad accounts, pages and partner identities per client. Store identifiers separately from display names.</p>
        <form onSubmit={submit} className="grid gap-x-4 md:grid-cols-2">
          <Field label="Type" htmlFor="a-type">
            <select id="a-type" className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {ACCOUNT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </Field>
          <Field label="Display name" required htmlFor="a-name"><input id="a-name" className="input" value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} placeholder="Brand US — Meta" maxLength={200} /></Field>
          <Field label="Provider ID / workspace URL" htmlFor="a-ref"><input id="a-ref" className="input" value={form.provider_ref} onChange={(e) => setForm({ ...form, provider_ref: e.target.value })} placeholder="Account ID or authorized link (not a token)" maxLength={500} /></Field>
          <Field label="Relationship / notes" htmlFor="a-rel"><input id="a-rel" className="input" value={form.relationship} onChange={(e) => setForm({ ...form, relationship: e.target.value })} placeholder="Primary, creator partnership, reporting only…" maxLength={300} /></Field>
          <div className="md:col-span-2">
            <ErrorBox error={err ? new Error(err) : add.error ? new Error(friendlyError(add.error)) : null} />
            <Button type="submit" variant="primary" className="mt-2" loading={add.isPending}>+ Register account</Button>
            <p className="mt-2 text-xs text-ink-muted"><b>Registering is not connecting.</b> No live Meta, Triple Whale or TikTok connection exists in Phase 1.</p>
          </div>
        </form>
      </Card>
      <Card>
        <h2 className="mb-2 font-black text-forest">Registered accounts & destinations</h2>
        {a.isLoading ? <Loading /> : a.error ? <ErrorBox error={a.error} onRetry={() => a.refetch()} /> : (a.data ?? []).length === 0 ? <Empty title="No accounts registered" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="eyebrow"><tr><th className="py-2">Type</th><th>Display name</th><th>ID / reference</th><th>Relationship</th><th>Status</th><th /></tr></thead>
              <tbody className="divide-y divide-line">
                {a.data!.map((x) => (
                  <tr key={x.id}>
                    <td className="py-2">{label(x.type)}</td><td>{x.display_name}</td><td className="text-ink-soft">{x.provider_ref ?? '—'}</td>
                    <td>{x.relationship ?? '—'}</td><td><Pill tone="amber">Unconnected</Pill></td>
                    <td className="text-right"><Button size="sm" variant="danger" onClick={() => remove.mutate(x.id)}>Remove</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <Notice tone="amber">Never collect passwords, access tokens or API keys — here or in the client questionnaire.</Notice>
    </div>
  );
}
