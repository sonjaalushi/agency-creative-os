import { useMemo, useState } from 'react';
import { Controller, useForm, type Control } from 'react-hook-form';
import { Button, ErrorBox, Notice, Progress, Tabs, cn } from '@/components/ui';
import { ALL_FIELDS, SECTIONS, draftSchema, missingRequired, type Answers, type FieldDef } from './schema';

export interface FileRef { path: string; name: string; size: number; mime: string; field: string }

interface Props {
  initial: Answers;
  readOnly?: boolean;
  /** Persist answers. submit=true asks the server to validate required fields and submit. */
  onSave: (answers: Answers, submit: boolean) => Promise<void>;
  uploader?: (file: File, field: string) => Promise<FileRef>;
  submitLabel?: string;
}

const MAX_FILE = 50 * 1024 * 1024;

function normalise(a: Answers): Answers {
  // drop empty strings for select/url so draft validation stays lenient
  const out: Answers = {};
  for (const [k, v] of Object.entries(a)) {
    if (v === undefined) continue;
    out[k] = v;
  }
  return out;
}

export function QuestionnaireForm({ initial, readOnly, onSave, uploader, submitLabel = 'Submit questionnaire' }: Props) {
  const [section, setSection] = useState(SECTIONS[0].id);
  const [busy, setBusy] = useState<'save' | 'submit' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [missing, setMissing] = useState<string[]>([]);
  const { register, control, getValues, watch } = useForm<Answers>({ defaultValues: initial });
  const values = watch();
  const idx = SECTIONS.findIndex((s) => s.id === section);
  const current = SECTIONS[idx];
  const filled = useMemo(() => ALL_FIELDS.filter((f) => {
    const v = values[f.key];
    return Array.isArray(v) ? v.length > 0 : typeof v === 'string' ? v.trim() !== '' : v != null;
  }).length, [values]);

  async function save(submit: boolean) {
    setError(null); setSaved(null);
    const answers = normalise(getValues());
    const parsed = draftSchema.safeParse(answers);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      const f = ALL_FIELDS.find((x) => x.key === first.path[0]);
      setError(`${f?.label ?? first.path.join('.')}: ${first.message}`);
      const s = SECTIONS.find((sec) => sec.fields.some((x) => x.key === first.path[0]));
      if (s) setSection(s.id);
      return;
    }
    if (submit) {
      const m = missingRequired(answers);
      setMissing(m);
      if (m.length) {
        setError(`Please complete the required fields: ${m.map((k) => ALL_FIELDS.find((f) => f.key === k)?.label ?? k).join(', ')}.`);
        const s = SECTIONS.find((sec) => sec.fields.some((x) => x.key === m[0]));
        if (s) setSection(s.id);
        return;
      }
    }
    setBusy(submit ? 'submit' : 'save');
    try {
      await onSave(answers, submit);
      setSaved(submit ? 'Submitted.' : `Saved ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`);
    } catch (e) {
      setError((e as Error).message);
    } finally { setBusy(null); }
  }

  return (
    <div>
      <Tabs value={section} onChange={setSection}
        tabs={SECTIONS.map((s, i) => ({ value: s.id, label: `${i + 1} · ${s.title}` }))} />
      <div className="rounded-card border border-line bg-white p-6">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-black text-forest">{current.title}</h2>
          <span className="text-xs text-ink-muted">{idx + 1} / {SECTIONS.length}</span>
        </div>
        <Progress value={filled} max={ALL_FIELDS.length} />
        <p className="mb-5 mt-1 text-xs text-ink-muted">{filled} of {ALL_FIELDS.length} answers filled · required fields marked *</p>
        <fieldset disabled={readOnly}>
          {current.fields.map((f) => (
            <FieldInput key={f.key} f={f} register={register} control={control} invalid={missing.includes(f.key)} />
          ))}
          {current.id === 'assets' && uploader && !readOnly && (
            <Controller control={control} name="files" render={({ field }) => (
              <FileList files={(field.value as FileRef[] | undefined) ?? []} onChange={field.onChange} uploader={uploader} />
            )} />
          )}
          {current.id === 'assets' && readOnly && Array.isArray(values.files) && values.files.length > 0 && (
            <p className="text-sm text-ink-soft">{(values.files as FileRef[]).length} file(s) attached.</p>
          )}
        </fieldset>
      </div>
      <div className="sticky bottom-0 mt-4 flex flex-wrap items-center gap-2 rounded-card border border-line bg-white/95 p-3 backdrop-blur">
        {!readOnly && <Button variant="primary" onClick={() => save(false)} loading={busy === 'save'}>Save answers</Button>}
        <Button onClick={() => setSection(SECTIONS[idx - 1].id)} disabled={idx === 0}>Previous</Button>
        <Button onClick={() => setSection(SECTIONS[idx + 1].id)} disabled={idx === SECTIONS.length - 1}>Next section →</Button>
        {!readOnly && <Button onClick={() => save(true)} loading={busy === 'submit'}>{submitLabel}</Button>}
        {saved && <span role="status" className="text-sm font-bold text-forest-600">{saved}</span>}
      </div>
      {error && <div className="mt-3"><ErrorBox error={new Error(error)} /></div>}
    </div>
  );
}

function FieldInput({ f, register, control, invalid }: {
  f: FieldDef; register: ReturnType<typeof useForm<Answers>>['register']; control: Control<Answers>; invalid: boolean;
}) {
  const id = `q-${f.key}`;
  const base = cn('input', invalid && 'border-rose-ink');
  let input: React.ReactNode;
  switch (f.type) {
    case 'textarea':
    case 'urls':
      input = <textarea id={id} rows={f.type === 'urls' ? 3 : 4} className={base} placeholder={f.type === 'urls' ? 'https://…' : ''} {...register(f.key)} />;
      break;
    case 'select':
      input = (
        <select id={id} className={base} {...register(f.key)}>
          <option value="">Select…</option>
          {f.options!.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      );
      break;
    case 'multiselect':
      input = (
        <Controller control={control} name={f.key} render={({ field }) => {
          const v = (field.value as string[] | undefined) ?? [];
          return (
            <div id={id} role="group" aria-label={f.label} className={cn('flex flex-wrap gap-2 rounded-lg border border-line p-2', invalid && 'border-rose-ink')}>
              {f.options!.map((o) => {
                const on = v.includes(o);
                return (
                  <label key={o} className={cn('cursor-pointer select-none rounded-full border px-3 py-1 text-xs font-bold transition-colors',
                    on ? 'border-forest-600 bg-forest-600 text-white' : 'border-line bg-white text-ink-soft hover:border-forest-500')}>
                    <input type="checkbox" className="sr-only" checked={on}
                      onChange={() => field.onChange(on ? v.filter((x) => x !== o) : [...v, o])} />
                    {o}
                  </label>
                );
              })}
            </div>
          );
        }} />
      );
      break;
    case 'products':
      input = <Controller control={control} name={f.key} render={({ field }) => (
        <Repeat value={(field.value as Record<string, unknown>[] | undefined) ?? []} onChange={field.onChange} max={20}
          blank={{ name: '', price: '', currency: 'USD', subscription: false }}
          render={(row, set) => (
            <div className="grid grid-cols-[2fr_1fr_1fr_auto] items-center gap-2">
              <input aria-label="Product name" className="input" placeholder="Product name" value={String(row.name ?? '')} onChange={(e) => set({ ...row, name: e.target.value })} />
              <input aria-label="Price" className="input" placeholder="Price" value={String(row.price ?? '')} onChange={(e) => set({ ...row, price: e.target.value })} />
              <input aria-label="Currency" className="input" placeholder="Currency" value={String(row.currency ?? '')} onChange={(e) => set({ ...row, currency: e.target.value })} />
              <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={!!row.subscription} onChange={(e) => set({ ...row, subscription: e.target.checked })} /> Subscription</label>
            </div>
          )} addLabel="+ Add product" />
      )} />;
      break;
    case 'competitors':
      input = <Controller control={control} name={f.key} render={({ field }) => (
        <Repeat value={(field.value as Record<string, unknown>[] | undefined) ?? []} onChange={field.onChange} max={3}
          blank={{ name: '', url: '' }}
          render={(row, set) => (
            <div className="grid grid-cols-2 gap-2">
              <input aria-label="Competitor name" className="input" placeholder="Name" value={String(row.name ?? '')} onChange={(e) => set({ ...row, name: e.target.value })} />
              <input aria-label="Competitor URL" className="input" placeholder="https://" value={String(row.url ?? '')} onChange={(e) => set({ ...row, url: e.target.value })} />
            </div>
          )} addLabel="+ Add competitor" />
      )} />;
      break;
    default:
      input = <input id={id} type={f.type === 'url' ? 'url' : 'text'} className={base} placeholder={f.placeholder} {...register(f.key)} />;
  }
  return (
    <div className="mb-5">
      <label htmlFor={id} className="field-label">{f.label}{f.required && <span className="text-rose-ink"> *</span>}</label>
      {input}
      {f.help && <p className="mt-1 text-xs text-ink-muted">{f.help}</p>}
    </div>
  );
}

function Repeat({ value, onChange, render, blank, max, addLabel }: {
  value: Record<string, unknown>[]; onChange: (v: Record<string, unknown>[]) => void; max: number; addLabel: string;
  blank: Record<string, unknown>; render: (row: Record<string, unknown>, set: (r: Record<string, unknown>) => void) => React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      {value.map((row, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="flex-1">{render(row, (r) => onChange(value.map((x, j) => (j === i ? r : x))))}</div>
          <button type="button" aria-label="Remove row" className="text-xs font-bold text-rose-ink" onClick={() => onChange(value.filter((_, j) => j !== i))}>Remove</button>
        </div>
      ))}
      {value.length < max && <Button type="button" size="sm" onClick={() => onChange([...value, { ...blank }])}>{addLabel}</Button>}
    </div>
  );
}

// Same list as the client-upload Edge Function (server is the real guard).
const BLOCKED_FILE = /\.(exe|bat|cmd|sh|js|msi|dll|scr|com|ps1|jar|app|html?|svg)$/i;

function FileList({ files, onChange, uploader }: { files: FileRef[]; onChange: (v: FileRef[]) => void; uploader: (f: File, field: string) => Promise<FileRef> }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > MAX_FILE) return setErr('Files must be 50 MB or smaller.');
    if (BLOCKED_FILE.test(f.name)) return setErr('This file type is not allowed. Please upload documents, images, PDFs or videos — or paste a link instead.');
    setBusy(true); setErr(null);
    try { onChange([...files, await uploader(f, 'assets')]); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  }
  return (
    <div className="mb-2">
      <p className="field-label">Upload files (optional)</p>
      <Notice>Files are stored privately and only your agency team can open them. Max 50 MB each.</Notice>
      <ul className="my-2 space-y-1 text-sm">
        {files.map((f) => (
          <li key={f.path} className="flex items-center justify-between rounded-lg border border-line px-3 py-1.5">
            <span>{f.name} <span className="text-xs text-ink-muted">({Math.round(f.size / 1024)} KB)</span></span>
            <button type="button" className="text-xs font-bold text-rose-ink" onClick={() => onChange(files.filter((x) => x.path !== f.path))}>Remove</button>
          </li>
        ))}
      </ul>
      <label className={cn('inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-bold text-forest-700', busy && 'opacity-50')}>
        <input type="file" className="sr-only" onChange={pick} disabled={busy} />
        {busy ? 'Uploading…' : '+ Attach file'}
      </label>
      {err && <p className="mt-1 text-xs font-bold text-rose-ink">{err}</p>}
    </div>
  );
}
