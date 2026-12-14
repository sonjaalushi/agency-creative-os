import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useClientMutation, useOverview } from '@/lib/api';
import { friendlyError, rpc } from '@/lib/supabase';
import { Button, Card, ErrorBox, Field, Loading, PageHeader, Pill, fmtDateTime } from '@/components/ui';

export default function Naming() {
  const { clientId } = useParams();
  const ov = useOverview(clientId);
  const [ref, setRef] = useState<string | null>(null);
  const mark = useClientMutation(clientId, () => rpc('mark_naming_set_up', { p_client: clientId, p_document_ref: (ref ?? '').trim() }));
  const back = useClientMutation(clientId, () => rpc('return_naming_to_draft', { p_client: clientId }));
  if (ov.isLoading) return <Loading />;
  if (ov.error) return <ErrorBox error={ov.error} onRetry={() => ov.refetch()} />;
  const n = ov.data!.naming;
  const v = ov.data!.foundation.latest_version_no;
  const value = ref ?? n.document_ref ?? '';
  return (
    <div className="max-w-3xl">
      <PageHeader eyebrow="Step 01" title="Naming convention" sub="Set up naming against the published foundation." />
      <Card>
        <div className="mb-1 flex items-center gap-2">
          <h2 className="font-black text-forest">{n.status === 'set_up' ? 'Naming set up' : 'Naming setup required'}</h2>
          <Pill tone={n.status === 'set_up' ? 'green' : 'amber'}>{n.status === 'set_up' ? 'Set up' : 'Required'}</Pill>
        </div>
        <p className="mb-4 text-sm text-ink-soft">Current foundation: {v ? `v${v}` : 'not published yet'}
          {n.status === 'set_up' && <> · reviewed {fmtDateTime(n.reviewed_at)} for v{n.foundation_version_no}</>}</p>
        <Field label="Existing or approved naming convention link / document reference" htmlFor="n-ref"
          help="Uses product, awareness, audience, persona, main angle, sub-angle, UMP, UMS, concept, script structure, visual format, creator, creator role, creative strategist, editor, and Net New / Iteration / Swipe.">
          <input id="n-ref" className="input" value={value} onChange={(e) => setRef(e.target.value)} placeholder="Link to approved registry or naming specification" maxLength={1000} />
        </Field>
        <ErrorBox error={mark.error || back.error ? new Error(friendlyError(mark.error ?? back.error)) : null} />
        <div className="mt-2 flex gap-2">
          <Button variant="primary" disabled={!v || !value.trim()} loading={mark.isPending} onClick={() => mark.mutate(undefined as never)}>Mark naming convention set up</Button>
          <Button disabled={n.status !== 'set_up'} loading={back.isPending} onClick={() => back.mutate(undefined as never)}>Return to draft</Button>
        </div>
        <p className="mt-3 text-xs text-ink-muted">Only mark ready after the naming setup is actually reviewed. A new foundation version requires naming review. The full generator is a separate Step 01 module.</p>
      </Card>
    </div>
  );
}
