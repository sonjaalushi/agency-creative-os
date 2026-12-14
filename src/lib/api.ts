import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { rpc, supabase } from './supabase';
import type { Account, Client, Entry, FoundationSnapshot, Link, Overview, Source } from './types';

async function q<T>(p: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data as T;
}

export const useClients = () =>
  useQuery({
    queryKey: ['clients'],
    queryFn: () => q<Client[]>(supabase.from('clients').select('id,name,website,status,is_demo,created_at').order('created_at')),
  });

export const useOverview = (clientId?: string) =>
  useQuery({ queryKey: ['overview', clientId], queryFn: () => rpc<Overview>('get_client_overview', { p_client: clientId }), enabled: !!clientId });

export const useResponse = (clientId?: string) =>
  useQuery({
    queryKey: ['response', clientId],
    queryFn: () => q<{ answers: Record<string, unknown>; status: string; entry_route: string; schema_version: number; submitted_at: string | null; submitted_by_label: string | null }>(
      supabase.from('questionnaire_responses').select('answers,status,entry_route,schema_version,submitted_at,submitted_by_label').eq('client_id', clientId!).single()),
    enabled: !!clientId,
  });

export const useLinks = (clientId?: string) =>
  useQuery({
    queryKey: ['links', clientId],
    queryFn: () => q<Link[]>(supabase.from('questionnaire_links').select('id,expires_at,revoked_at,last_opened_at,created_at')
      .eq('client_id', clientId!).order('created_at', { ascending: false })),
    enabled: !!clientId,
  });

export const useSources = (clientId?: string) =>
  useQuery({
    queryKey: ['sources', clientId],
    queryFn: () => q<Source[]>(supabase.from('sources').select('*').eq('client_id', clientId!).order('created_at')),
    enabled: !!clientId,
  });

export const useAccounts = (clientId?: string) =>
  useQuery({
    queryKey: ['accounts', clientId],
    queryFn: () => q<Account[]>(supabase.from('account_associations').select('*').eq('client_id', clientId!).order('created_at')),
    enabled: !!clientId,
  });

export const useEntries = (clientId?: string) =>
  useQuery({
    queryKey: ['entries', clientId],
    queryFn: () => q<Entry[]>(supabase.from('foundation_entries').select('*').eq('client_id', clientId!).order('created_at')),
    enabled: !!clientId,
  });

export const useVersions = (clientId?: string) =>
  useQuery({
    queryKey: ['versions', clientId],
    queryFn: () => q<{ id: string; version_no: number; published_at: string; notes: string | null }[]>(
      supabase.from('foundation_versions').select('id,version_no,published_at,notes').eq('client_id', clientId!).order('version_no', { ascending: false })),
    enabled: !!clientId,
  });

export const usePublished = (clientId?: string, versionNo?: number) =>
  useQuery({
    queryKey: ['published', clientId, versionNo ?? 'latest'],
    queryFn: () => rpc<FoundationSnapshot>('get_published_foundation', { p_client: clientId, p_version_no: versionNo ?? null }),
    enabled: !!clientId,
    retry: false,
  });

/** Mutation that invalidates everything about a client afterwards. */
export function useClientMutation<A, R = unknown>(clientId: string | undefined, fn: (a: A) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      for (const k of ['overview', 'response', 'links', 'sources', 'accounts', 'entries', 'versions', 'published']) {
        qc.invalidateQueries({ queryKey: [k, clientId] });
      }
      qc.invalidateQueries({ queryKey: ['clients'] });
    },
  });
}

export { q };
