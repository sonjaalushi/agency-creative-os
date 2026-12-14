import { Link, useParams } from 'react-router-dom';
import { useClients, useOverview } from '@/lib/api';
import { Card, ErrorBox, Loading, PageHeader, Pill, Progress, cn, fmtDate } from '@/components/ui';
import { STATUS_LABEL } from './Questionnaire';

const STEP_LINK: Record<string, string> = {
  shared: 'questionnaire', submitted: 'questionnaire', audience: 'foundation', angles: 'foundation',
  mechanisms: 'foundation', published: 'foundation', naming: 'naming',
};

export default function Overview() {
  const { clientId } = useParams();
  const clients = useClients();
  const ov = useOverview(clientId);
  const client = clients.data?.find((c) => c.id === clientId);

  if (ov.isLoading || clients.isLoading) return <Loading />;
  if (ov.error) return <ErrorBox error={ov.error} onRetry={() => ov.refetch()} />;
  const o = ov.data!;
  const done = o.checklist.filter((s) => s.done).length;
  const qs = STATUS_LABEL[o.questionnaire.status];
  const missing = o.questionnaire.missing_required.length;
  const base = `/c/${clientId}`;

  return (
    <div className="max-w-5xl">
      <PageHeader eyebrow="Client workspace / Foundation" title="Foundation overview"
        sub={<>{client?.name}{client?.website && <> · <a className="underline" href={client.website} target="_blank" rel="noreferrer noopener">{client.website}</a></>}</>}
        actions={<Link to={`${base}/foundation`} className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-bold text-forest-700 hover:border-forest-500">Open brand foundation →</Link>} />

      <Card className="mb-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-black text-forest">Onboarding checklist</h2>
            <p className="text-sm text-ink-soft">The steps needed before creative production.</p>
          </div>
          <p className="text-3xl font-black text-forest" aria-label={`${done} of 7 complete`}>{done}/7</p>
        </div>
        <div className="my-4"><Progress value={done} max={7} /></div>
        <ol className="divide-y divide-line">
          {o.checklist.map((s, i) => (
            <li key={s.key} className="flex items-center gap-3 py-2.5">
              <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
                s.done ? 'bg-mint-100 text-forest-600' : 'border border-line text-ink-muted')}>{s.done ? '✓' : String(i + 1).padStart(2, '0')}</span>
              <span className="flex-1 text-sm">{s.label}</span>
              <Pill tone={s.done ? 'green' : 'amber'}>{s.done ? 'Complete' : 'Pending'}</Pill>
              <Link to={`${base}/${STEP_LINK[s.key]}`} className="rounded-lg border border-line px-3 py-1 text-xs font-bold text-forest-700 hover:border-forest-500">Review</Link>
            </li>
          ))}
        </ol>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <FnCard n="01 · Intake" title="Client questionnaire"
          status={<><Pill tone={qs[1]}>{qs[0]}</Pill> <span>{missing} required answer{missing === 1 ? '' : 's'} missing</span></>}
          links={[{ to: `${base}/questionnaire`, label: 'Open questionnaire', primary: true }, { to: `${base}/questionnaire?share=1`, label: 'Share form' }]} />
        <FnCard n="02 · Materials" title="Client assets" status={<>{o.client_assets} item{o.client_assets === 1 ? '' : 's'} from onboarding · brand files, scripts, guidelines and links</>}
          links={[{ to: `${base}/assets?tab=client`, label: 'View assets' }]} />
        <FnCard n="03 · Evidence" title="Source library" status={<>{o.source_library} additional evidence record{o.source_library === 1 ? '' : 's'}</>}
          links={[{ to: `${base}/assets?tab=library`, label: 'Review sources' }]} />
        <FnCard n="04 · Connections" title="Ad accounts & tools" status={<>{o.accounts.total} registered association{o.accounts.total === 1 ? '' : 's'} · {o.accounts.connected} connected</>}
          links={[{ to: `${base}/assets?tab=accounts`, label: 'Review accounts' }]} />
        <FnCard n="05 · Intelligence" title="Brand foundation"
          status={o.foundation.latest_version_no
            ? <>Version {o.foundation.latest_version_no} published {fmtDate(o.foundation.published_at)} · {o.foundation.pending} pending</>
            : <>Not published yet · {o.foundation.pending} pending</>}
          links={[{ to: `${base}/foundation`, label: 'Review foundation' }]} />
        <FnCard n="06 · Standardization" title="Naming convention"
          status={o.naming.status === 'set_up' ? <><Pill tone="green">Set up</Pill> for v{o.naming.foundation_version_no}</> : <><Pill tone="amber">Setup / review required</Pill></>}
          links={[{ to: `${base}/naming`, label: 'Review naming' }]} />
      </div>
    </div>
  );
}

function FnCard({ n, title, status, links }: { n: string; title: string; status: React.ReactNode; links: { to: string; label: string; primary?: boolean }[] }) {
  return (
    <Card className="flex flex-col">
      <p className="eyebrow">{n}</p>
      <h3 className="mt-1 text-lg font-black text-forest">{title}</h3>
      <p className="mb-4 mt-1 flex-1 text-sm text-ink-soft">{status}</p>
      <div className="flex flex-wrap gap-2">
        {links.map((l) => (
          <Link key={l.label} to={l.to} className={cn('rounded-lg px-3 py-1.5 text-xs font-bold',
            l.primary ? 'bg-forest-700 text-white hover:bg-forest' : 'border border-line text-forest-700 hover:border-forest-500')}>{l.label}</Link>
        ))}
      </div>
    </Card>
  );
}
