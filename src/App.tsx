import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { useClients } from '@/lib/api';
import { configError, supabase } from '@/lib/supabase';
import { Shell } from '@/components/Shell';
import { Empty, ErrorBox, Loading } from '@/components/ui';
import Login, { SetNewPassword } from '@/pages/Login';
import Overview from '@/pages/Overview';
import Questionnaire from '@/pages/Questionnaire';
import Assets from '@/pages/Assets';
import Foundation from '@/pages/Foundation';
import Naming from '@/pages/Naming';
import Team from '@/pages/Team';
import ClientForm from '@/pages/ClientForm';
import Roadmap from '@/pages/Roadmap';

function Home() {
  const clients = useClients();
  if (clients.isLoading) return <Loading />;
  if (clients.error) return <ErrorBox error={clients.error} onRetry={() => clients.refetch()} />;
  const first = clients.data?.find((c) => c.status === 'active');
  return first ? <Navigate to={`/c/${first.id}`} replace /> : <Empty title="No clients yet">Use “+ Add new client” to create the first workspace.</Empty>;
}

function Agency() {
  const { session, loading, context, contextLoading, recovering, endRecovery } = useAuth();
  if (loading || (session && contextLoading)) return <Loading />;
  if (session && recovering) return <SetNewPassword onDone={endRecovery} />;
  if (!session) return <Login />;
  if (context && context.memberships.length === 0) {
    return (
      <div className="mx-auto mt-24 max-w-md text-center">
        <h1 className="text-2xl font-black text-forest">No workspace access</h1>
        <p className="mt-2 text-sm text-ink-soft">Signed in as {context.email}, but this account is not a member of an agency. Ask your agency admin for an invitation.</p>
        <button className="mt-4 text-sm font-bold underline" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </div>
    );
  }
  return (
    <Routes>
      <Route path="/" element={<Shell><Home /></Shell>} />
      <Route path="/c/:clientId" element={<Shell><Overview /></Shell>} />
      <Route path="/c/:clientId/questionnaire" element={<Shell><Questionnaire /></Shell>} />
      <Route path="/c/:clientId/assets" element={<Shell><Assets /></Shell>} />
      <Route path="/c/:clientId/foundation" element={<Shell><Foundation /></Shell>} />
      <Route path="/c/:clientId/naming" element={<Shell><Naming /></Shell>} />
      <Route path="/c/:clientId/roadmap/:slug" element={<Shell><Roadmap /></Shell>} />
      <Route path="/roadmap/:slug" element={<Shell><Roadmap /></Shell>} />
      <Route path="/team" element={<Shell><Team /></Shell>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  if (configError) return <div className="p-8"><ErrorBox error={new Error(configError)} /></div>;
  return (
    <Routes>
      {/* Public client form: standalone, no agency UI, no session required. */}
      <Route path="/q/:token" element={<ClientForm />} />
      <Route path="/*" element={<Agency />} />
    </Routes>
  );
}
