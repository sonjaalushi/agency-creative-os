import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Button, ErrorBox, Field } from '@/components/ui';

export default function Login() {
  const [mode, setMode] = useState<'in' | 'up' | 'reset'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null); setInfo(null);
    if (mode === 'reset') {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
      setBusy(false);
      if (error) return setErr(error.message);
      return setInfo('If an account exists for this email, a reset link is on its way. Open it on this device.');
    }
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
        <h1 className="mb-1 mt-1 text-2xl font-black text-forest">{mode === 'in' ? 'Sign in' : mode === 'up' ? 'Create your account' : 'Reset your password'}</h1>
        <p className="mb-6 text-sm text-ink-soft">{mode === 'in' ? 'Agency staff only.' : mode === 'up' ? 'You need an invitation from your agency admin.' : 'We will email you a link to set a new password.'}</p>
        <form onSubmit={submit}>
          <Field label="Email" htmlFor="l-email"><input id="l-email" type="email" autoComplete="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          {mode !== 'reset' && <Field label="Password" htmlFor="l-pw"><input id="l-pw" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} required minLength={8} className="input" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>}
          <ErrorBox error={err ? new Error(err) : null} />
          {info && <p role="status" className="mb-2 text-sm text-forest-600">{info}</p>}
          <Button type="submit" variant="primary" className="mt-2 w-full" loading={busy}>{mode === 'in' ? 'Sign in' : mode === 'up' ? 'Sign up' : 'Send reset link'}</Button>
        </form>
        <div className="mt-4 flex flex-wrap justify-between gap-2 text-xs font-bold text-forest-600">
          <button className="underline" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setErr(null); setInfo(null); }}>
            {mode === 'in' ? 'Invited? Create your account' : 'Have an account? Sign in'}
          </button>
          {mode === 'in' && <button className="underline" onClick={() => { setMode('reset'); setErr(null); setInfo(null); }}>Forgot password?</button>}
        </div>
      </div>
    </div>
  );
}

export function SetNewPassword({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    if (pw !== pw2) return setErr('The two passwords do not match.');
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setErr(error.message);
    window.history.replaceState(null, '', window.location.pathname);
    onDone();
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-forest p-4">
      <div className="w-full max-w-sm rounded-card bg-white p-8">
        <p className="eyebrow">Agency Creative OS</p>
        <h1 className="mb-6 mt-1 text-2xl font-black text-forest">Set a new password</h1>
        <form onSubmit={submit}>
          <Field label="New password" htmlFor="np-1"><input id="np-1" type="password" autoComplete="new-password" required minLength={8} className="input" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          <Field label="Repeat new password" htmlFor="np-2"><input id="np-2" type="password" autoComplete="new-password" required minLength={8} className="input" value={pw2} onChange={(e) => setPw2(e.target.value)} /></Field>
          <ErrorBox error={err ? new Error(err) : null} />
          <Button type="submit" variant="primary" className="mt-2 w-full" loading={busy}>Save password</Button>
        </form>
      </div>
    </div>
  );
}
