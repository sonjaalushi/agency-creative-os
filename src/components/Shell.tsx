import { useState, type ReactNode } from 'react';
import { NavLink, useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useClients } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { friendlyError, rpc, supabase } from '@/lib/supabase';
import { Button, Dialog, ErrorBox, Field, cn } from './ui';
import { MODULES } from '@/roadmap/modules';


export function Shell({ children }: { children: ReactNode }) {
  const { clientId } = useParams();
  const nav = useNavigate();
  const { context, role } = useAuth();
  const clients = useClients();
  const [adding, setAdding] = useState(false);
  const active = (clients.data ?? []).filter((c) => c.status === 'active');
  const current = clients.data?.find((c) => c.id === clientId);

  const link = (to: string, label: string) => (
    <NavLink to={to} end className={({ isActive }) => cn('block rounded-lg px-3 py-2 text-sm font-bold transition-colors',
      isActive ? 'bg-forest-600 text-white' : 'text-mint-200 hover:bg-forest-700')}>{label}</NavLink>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-64 shrink-0 flex-col bg-forest px-4 py-5 text-white">
        <p className="text-lg font-black">Agency Creative OS</p>
        <p className="mb-4 text-[11px] text-mint-200">Client workspace · Phase 1</p>

        <label htmlFor="client-select" className="mb-1 text-[10px] font-bold uppercase tracking-widest text-mint-200">Active client</label>
        <select id="client-select" value={clientId ?? ''} onChange={(e) => e.target.value && nav(`/c/${e.target.value}`)}
          className="mb-2 w-full rounded-lg border border-forest-500 bg-forest-700 px-3 py-2 text-sm text-white">
          <option value="" disabled>{clients.isLoading ? 'Loading…' : 'Select a client'}</option>
          {active.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button onClick={() => setAdding(true)}
          className="mb-6 w-full rounded-lg bg-mint-100 px-3 py-2 text-sm font-bold text-forest hover:bg-white">+ Add new client</button>

        {current && (
          <nav aria-label="Foundation" className="space-y-1">
            <p className="mb-1 px-3 text-[10px] font-bold uppercase tracking-widest text-mint-200">00 / Foundation</p>
            {link(`/c/${current.id}`, '00 · Foundation overview')}
            {link(`/c/${current.id}/foundation`, 'Brand foundation')}
          </nav>
        )}

        <div className="mt-6 space-y-1" aria-label="Roadmap">
          <p className="mb-1 px-3 text-[10px] font-bold uppercase tracking-widest text-mint-200">Next modules · Roadmap</p>
          {MODULES.map((m) => (
            <NavLink key={m.slug} to={current ? `/c/${current.id}/roadmap/${m.slug}` : `/roadmap/${m.slug}`}
              title="Planned design — not built yet"
              className={({ isActive }) => cn('flex items-center justify-between rounded-lg px-3 py-1.5 text-xs transition-colors',
                isActive ? 'bg-forest-600 text-white' : 'text-mint-200/80 hover:bg-forest-700')}>
              <span>{m.no} · {m.title}</span><span className="rounded bg-forest-700 px-1.5 text-[9px] uppercase">Design</span>
            </NavLink>
          ))}
        </div>

        <div className="mt-auto space-y-2 pt-6 text-xs text-mint-200">
          <p>One database. One approved foundation per client version.</p>
          {role === 'agency_admin' && link('/team', 'Team & access')}
          <div className="border-t border-forest-600 pt-2">
            <p className="truncate" title={context?.email}>{context?.email}</p>
            <p className="mb-2 uppercase tracking-wider">{role === 'agency_admin' ? 'Agency admin' : 'Agency staff'}</p>
            <button onClick={() => supabase.auth.signOut()} className="font-bold underline">Sign out</button>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-8 py-8">
        {current?.is_demo && (
          <div className="mb-4 rounded-lg border border-amber-soft bg-amber-soft/60 px-4 py-2 text-xs text-amber-ink">
            <b>Demo data.</b> This client is fictional and exists for the walkthrough only.
          </div>
        )}
        {children}
      </main>
      <AddClientDialog open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}

function AddClientDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [name, setName] = useState('');
  const [website, setWebsite] = useState('');
  const [route, setRoute] = useState<'client_link' | 'manual'>('client_link');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const qc = useQueryClient();
  const nav = useNavigate();

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setErr('Enter a brand name.');
    if (website && !/^https?:\/\//i.test(website)) return setErr('Website must start with https://');
    setBusy(true); setErr(null);
    try {
      const id = await rpc<string>('create_client', { p_name: name.trim(), p_route: route, p_website: website.trim() || null });
      await qc.invalidateQueries({ queryKey: ['clients'] });
      setName(''); setWebsite(''); onClose();
      nav(route === 'client_link' ? `/c/${id}/questionnaire?share=1` : `/c/${id}/questionnaire`);
    } catch (x) {
      setErr(friendlyError(x));
    } finally { setBusy(false); }
  }

  return (
    <Dialog open={open} onClose={onClose} title="Add new client">
      <p className="mb-4 text-sm text-ink-soft">Choose a starting route; both use the same questionnaire and database.</p>
      <form onSubmit={create}>
        <Field label="Client / brand name" required htmlFor="new-name">
          <input id="new-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Brand name" maxLength={200} />
        </Field>
        <Field label="Website" htmlFor="new-web">
          <input id="new-web" className="input" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://" />
        </Field>
        <Field label="Onboarding route" htmlFor="new-route">
          <select id="new-route" className="input" value={route} onChange={(e) => setRoute(e.target.value as typeof route)}>
            <option value="client_link">Request client questionnaire</option>
            <option value="manual">Enter manually</option>
          </select>
        </Field>
        <ErrorBox error={err ? new Error(err) : null} />
        <div className="mt-4 flex gap-2">
          <Button type="submit" variant="primary" loading={busy}>Create workspace</Button>
          <Button type="button" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </Dialog>
  );
}
