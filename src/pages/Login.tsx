import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Button, ErrorBox, Field } from '@/components/ui';

export default function Login() {
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null); setInfo(null);
    const { data, error } = mode === 'in'
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
    setBusy(false);
    if (error) return setErr(error.message === 'Invalid login credentials' ? 'Email or password is incorrect.' : error.message);
    if (mode === 'up' && !data.session) setInfo('Check your inbox to confirm your email, then sign in.');
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-forest p-4">
      <div className="w-full max-w-sm rounded-card bg-white p-8">
        <p className="eyebrow">Agency Creative OS</p>
        <h1 className="mb-1 mt-1 text-2xl font-black text-forest">{mode === 'in' ? 'Sign in' : 'Create your account'}</h1>
        <p className="mb-6 text-sm text-ink-soft">{mode === 'in' ? 'Agency staff only.' : 'You need an invitation from your agency admin.'}</p>
        <form onSubmit={submit}>
          <Field label="Email" htmlFor="l-email"><input id="l-email" type="email" autoComplete="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Field label="Password" htmlFor="l-pw"><input id="l-pw" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} required minLength={8} className="input" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
          <ErrorBox error={err ? new Error(err) : null} />
          {info && <p role="status" className="mb-2 text-sm text-forest-600">{info}</p>}
          <Button type="submit" variant="primary" className="mt-2 w-full" loading={busy}>{mode === 'in' ? 'Sign in' : 'Sign up'}</Button>
        </form>
        <button className="mt-4 text-xs font-bold text-forest-600 underline" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
          {mode === 'in' ? 'Invited? Create your account' : 'Have an account? Sign in'}
        </button>
      </div>
    </div>
  );
}
