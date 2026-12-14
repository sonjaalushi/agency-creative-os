import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { q } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { friendlyError, rpc, supabase } from '@/lib/supabase';
import { Button, Card, ErrorBox, Field, Loading, Notice, PageHeader, Pill, fmtDate } from '@/components/ui';

export default function Team() {
  const { isAdmin } = useAuth();
  const qc = useQueryClient();
  const members = useQuery({ queryKey: ['members'], queryFn: () => q<{ id: string; email: string; role: string; created_at: string }[]>(supabase.from('memberships').select('id,email,role,created_at').order('created_at')) });
  const invites = useQuery({ queryKey: ['invites'], enabled: isAdmin, queryFn: () => q<{ id: string; email: string; role: string; accepted_at: string | null }[]>(supabase.from('invitations').select('id,email,role,accepted_at').order('created_at')) });
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('agency_staff');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function invite(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null);
    try { await rpc('invite_member', { p_email: email, p_role: role }); setEmail(''); qc.invalidateQueries({ queryKey: ['members'] }); qc.invalidateQueries({ queryKey: ['invites'] }); }
    catch (x) { setErr(friendlyError(x)); } finally { setBusy(false); }
  }
  if (!isAdmin) return <Notice tone="amber">Only an agency admin can manage the team.</Notice>;
  return (
    <div className="max-w-3xl space-y-4">
      <PageHeader eyebrow="Settings" title="Team & access" sub="Agency staff log in. Clients never get accounts — they use a questionnaire link." />
      <Card>
        <h2 className="mb-3 font-black text-forest">Invite a team member</h2>
        <form onSubmit={invite} className="grid gap-x-4 md:grid-cols-[2fr_1fr_auto] md:items-end">
          <Field label="Email" htmlFor="t-email"><input id="t-email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Role" htmlFor="t-role"><select id="t-role" className="input" value={role} onChange={(e) => setRole(e.target.value)}><option value="agency_staff">Staff — edit, no publish</option><option value="agency_admin">Admin — everything</option></select></Field>
          <div className="mb-4"><Button type="submit" variant="primary" loading={busy}>Invite</Button></div>
        </form>
        <p className="text-xs text-ink-muted">The person signs up on the login page with this email; their access is granted automatically.</p>
        <ErrorBox error={err ? new Error(err) : null} />
      </Card>
      <Card>
        <h2 className="mb-2 font-black text-forest">Members</h2>
        {members.isLoading ? <Loading /> : (
          <ul className="divide-y divide-line text-sm">
            {members.data?.map((m) => <li key={m.id} className="flex justify-between py-2"><span>{m.email}</span><span><Pill tone={m.role === 'agency_admin' ? 'green' : 'grey'}>{m.role === 'agency_admin' ? 'Admin' : 'Staff'}</Pill> <span className="ml-2 text-xs text-ink-muted">since {fmtDate(m.created_at)}</span></span></li>)}
          </ul>
        )}
        {(invites.data ?? []).filter((i) => !i.accepted_at).length > 0 && (
          <>
            <h3 className="mb-1 mt-4 text-sm font-bold">Pending invitations</h3>
            <ul className="text-sm">{invites.data!.filter((i) => !i.accepted_at).map((i) => <li key={i.id}>{i.email} · {i.role === 'agency_admin' ? 'Admin' : 'Staff'}</li>)}</ul>
          </>
        )}
      </Card>
    </div>
  );
}
