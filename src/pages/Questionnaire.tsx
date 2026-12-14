import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useClientMutation, useLinks, useResponse } from '@/lib/api';
import { friendlyError, rpc, supabase } from '@/lib/supabase';
import { QuestionnaireForm, type FileRef } from '@/questionnaire/QuestionnaireForm';
import { Button, Card, ErrorBox, Loading, Notice, PageHeader, Pill, fmtDate, fmtDateTime } from '@/components/ui';

export const STATUS_LABEL: Record<string, [string, 'green' | 'amber' | 'blue' | 'grey']> = {
  submitted: ['Submitted', 'green'], awaiting_client: ['Awaiting client', 'blue'], draft: ['Draft', 'amber'],
};

export default function Questionnaire() {
  const { clientId } = useParams();
  const [params] = useSearchParams();
  const resp = useResponse(clientId);
  const links = useLinks(clientId);
  const [sharing, setSharing] = useState(params.get('share') === '1');
  const save = useClientMutation(clientId, (a: { answers: Record<string, unknown>; submit: boolean }) =>
    rpc('save_questionnaire', { p_client: clientId, p_answers: a.answers, p_submit: a.submit }));

  async function upload(file: File, field: string): Promise<FileRef> {
    const path = `${clientId}/agency/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]+/g, '_').slice(-100)}`;
    const { error } = await supabase.storage.from('client-files').upload(path, file, { contentType: file.type });
    if (error) throw new Error(error.message);
    return { path, name: file.name, size: file.size, mime: file.type || 'application/octet-stream', field };
  }

  if (resp.isLoading) return <Loading />;
  if (resp.error) return <ErrorBox error={resp.error} onRetry={() => resp.refetch()} />;
  const r = resp.data!;
  const [label, tone] = STATUS_LABEL[r.status];
  const active = links.data?.find((l) => !l.revoked_at && new Date(l.expires_at) > new Date());

  return (
    <div className="max-w-4xl">
      <PageHeader eyebrow="Collect" title="Client questionnaire"
        sub={<>Complete online or enter manually. Both routes update the same client record. <Pill tone={tone}>{label}</Pill>
          {r.submitted_at && <span className="ml-2 text-xs">Submitted {fmtDateTime(r.submitted_at)} by {r.submitted_by_label}</span>}</>}
        actions={<Button variant={sharing ? 'primary' : 'outline'} onClick={() => setSharing((s) => !s)}>Share questionnaire</Button>} />
      {sharing && <SharePanel clientId={clientId!} active={active} />}
      <div className="mb-4"><Notice>Agency entry · Required fields marked *. Share links instead of repeating research.</Notice></div>
      <QuestionnaireForm key={r.status} initial={r.answers} uploader={upload} submitLabel={r.status === 'submitted' ? 'Re-submit' : 'Submit questionnaire'}
        onSave={async (answers, submit) => {
          try { await save.mutateAsync({ answers, submit }); } catch (e) { throw new Error(friendlyError(e)); }
        }} />
    </div>
  );
}

function SharePanel({ clientId, active }: { clientId: string; active?: { id: string; expires_at: string; last_opened_at: string | null; created_at: string } }) {
  const [url, setUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const create = useClientMutation(clientId, () => rpc<{ token: string; expires_at: string }>('create_questionnaire_link', { p_client: clientId }));
  const revoke = useClientMutation(clientId, (id: string) => rpc('revoke_questionnaire_link', { p_link: id }));

  async function make() {
    const r = await create.mutateAsync(undefined as never);
    setUrl(`${window.location.origin}/q/${r.token}`);
    setCopied(false);
  }
  async function copy() {
    if (!url) return;
    await navigator.clipboard.writeText(url);
    setCopied(true);
  }
  return (
    <Card className="mb-4">
      <h2 className="font-black text-forest">Share questionnaire</h2>
      <p className="mb-3 text-sm text-ink-soft">A secure link for this client only. It expires after 30 days and can be revoked. Creating a new link revokes the old one.</p>
      {url ? (
        <div className="mb-3">
          <div className="flex gap-2">
            <input readOnly aria-label="Questionnaire link" className="input font-mono text-xs" value={url} onFocus={(e) => e.target.select()} />
            <Button variant="primary" onClick={copy}>{copied ? 'Copied' : 'Copy link'}</Button>
          </div>
          <p className="mt-1 text-xs text-amber-ink">Copy it now — for security the full link is shown only once.</p>
        </div>
      ) : active ? (
        <p className="mb-3 text-sm">Active link created {fmtDateTime(active.created_at)} · expires {fmtDate(active.expires_at)} · last opened {fmtDateTime(active.last_opened_at)}</p>
      ) : <p className="mb-3 text-sm text-ink-soft">No active link.</p>}
      <div className="flex gap-2">
        <Button onClick={make} loading={create.isPending}>{active || url ? 'Create new link' : 'Create link'}</Button>
        {active && <Button variant="danger" onClick={() => { revoke.mutate(active.id); setUrl(null); }} loading={revoke.isPending}>Revoke</Button>}
      </div>
      <ErrorBox error={create.error ?? revoke.error} />
    </Card>
  );
}
