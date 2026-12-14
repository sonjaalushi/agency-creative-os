// Public, standalone questionnaire at /q/:token. No agency navigation, no other client data.
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { QuestionnaireForm, type FileRef } from '@/questionnaire/QuestionnaireForm';
import { friendlyError, rpc, supabase } from '@/lib/supabase';
import { Loading, fmtDate } from '@/components/ui';
import type { Answers } from '@/questionnaire/schema';

interface Payload { client_name: string; schema_version: number; answers: Answers; status: 'open' | 'submitted'; expires_at: string }

export default function ClientForm() {
  const { token = '' } = useParams();
  const [submitted, setSubmitted] = useState(false);
  const q = useQuery({
    queryKey: ['public-q', token],
    queryFn: () => rpc<Payload>('get_questionnaire_by_token', { p_token: token }),
    retry: false,
    refetchOnWindowFocus: false,
  });

  async function upload(file: File, field: string): Promise<FileRef> {
    const { data, error } = await supabase.functions.invoke('client-upload', {
      body: { token, file_name: file.name, size: file.size, mime: file.type || 'application/octet-stream' },
    });
    if (error) {
      let code = '';
      try { code = (await (error as { context?: Response }).context?.json())?.error ?? ''; } catch { /* not JSON */ }
      const msg: Record<string, string> = {
        file_type_not_allowed: 'This file type is not allowed. Please upload documents, images, PDFs or videos — or paste a link instead.',
        file_too_large_or_invalid: 'Files must be 50 MB or smaller.',
        already_submitted: 'This questionnaire has already been submitted, so files can no longer be added.',
        link_invalid: 'This link is no longer active. Please ask your agency for a new one.',
      };
      throw new Error(msg[code] ?? 'Upload not available right now — please paste a link instead.');
    }
    const { path, upload_token } = data as { path: string; upload_token: string };
    const up = await supabase.storage.from('client-files').uploadToSignedUrl(path, upload_token, file, { contentType: file.type });
    if (up.error) throw new Error(up.error.message);
    return { path, name: file.name, size: file.size, mime: file.type || 'application/octet-stream', field };
  }

  if (q.isLoading) return <Frame><Loading label="Opening your questionnaire…" /></Frame>;
  if (q.error) {
    const msg = friendlyError(q.error);
    return (
      <Frame>
        <div className="mx-auto mt-16 max-w-md rounded-card border border-line bg-white p-8 text-center">
          <h1 className="text-2xl font-black text-forest">This link is no longer active</h1>
          <p className="mt-2 text-sm text-ink-soft">{msg.includes('expired') ? msg : 'We could not open this questionnaire.'} Please ask your agency contact for a new link.</p>
        </div>
      </Frame>
    );
  }
  const d = q.data!;
  if (submitted || d.status === 'submitted') {
    return (
      <Frame>
        <div className="mx-auto mt-16 max-w-md rounded-card border border-line bg-white p-8 text-center">
          <h1 className="text-2xl font-black text-forest">Thank you</h1>
          <p className="mt-2 text-sm text-ink-soft">Your answers for <b>{d.client_name}</b> were submitted. Your agency team has been updated — you can close this page.</p>
        </div>
      </Frame>
    );
  }
  return (
    <Frame>
      <p className="eyebrow">Client questionnaire</p>
      <h1 className="mt-1 text-3xl font-black text-forest">{d.client_name}</h1>
      <p className="mb-4 mt-1 text-sm text-ink-soft">
        Save a draft at any time and come back with this link (valid until {fmtDate(d.expires_at)}). Link to existing documents rather than repeating them.
        Never share passwords, access tokens or API keys here.
      </p>
      <QuestionnaireForm
        initial={d.answers}
        uploader={upload}
        onSave={async (answers, submit) => {
          try {
            await rpc('save_questionnaire_by_token', { p_token: token, p_answers: answers, p_submit: submit });
            if (submit) setSubmitted(true);
          } catch (e) { throw new Error(friendlyError(e)); }
        }}
      />
    </Frame>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-3xl px-4 py-10">{children}</div>;
}
