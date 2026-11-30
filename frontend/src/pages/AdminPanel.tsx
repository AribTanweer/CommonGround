import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Check, Loader2, Shield, Trash2 } from 'lucide-react';
import { apiClient } from '@/api/axios';
import { Challenge, Solution } from '@/api/types';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Button } from '@/components/ui/button';

type AdminReport = {
  id: number; reporter_username: string; target_type: string; target_title: string;
  reason: string; resolved: boolean; challenge: number | null; solution: number | null; comment: number | null;
};
type AdminComment = {
  id: number; author_username: string; body: string; challenge: number | null; solution: number | null; created_at: string;
};
type AdminSpace = { id: number; name: string; slug: string; kind: string; description: string; location: string; creator: string; is_approved: boolean; reviewed_at: string | null; rejection_reason: string };
type AdminData = { reports: AdminReport[]; challenges: Challenge[]; solutions: Solution[]; comments: AdminComment[]; spaces: AdminSpace[] };
type Section = 'reports' | 'spaces' | 'challenges' | 'solutions' | 'discussions';

export const AdminPanel: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const client = useQueryClient();
  const [section, setSection] = useState<Section>('reports');
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => (await apiClient.get<AdminData>('/admin/dashboard/')).data,
    enabled: !!user?.is_staff,
  });
  const refresh = () => client.invalidateQueries({ queryKey: ['admin-dashboard'] });
  const action = useMutation({
    mutationFn: async (args: { method: 'patch' | 'post' | 'delete'; url: string; data?: unknown }) => {
      if (args.method === 'delete') return apiClient.delete(args.url);
      if (args.method === 'post') return apiClient.post(args.url, args.data);
      return apiClient.patch(args.url, args.data);
    },
    onSuccess: () => {
      refresh();
      client.invalidateQueries({ queryKey: ['challenges'] });
      client.invalidateQueries({ queryKey: ['challenge'] });
      client.invalidateQueries({ queryKey: ['solutions'] });
      client.invalidateQueries({ queryKey: ['challengeUpdates'] });
      client.invalidateQueries({ queryKey: ['stats'] });
      toast({ title: 'Admin action completed', variant: 'success' });
    },
    onError: (error: any) => toast({ title: 'Admin action failed', description: error?.response?.data?.detail || 'Please try again.', variant: 'error' }),
  });

  if (!user?.is_staff) return <div className="container max-w-3xl py-20 text-center"><Shield className="mx-auto mb-4 h-10 w-10 text-muted-foreground" /><h1 className="text-2xl font-bold">Admin access required</h1><p className="mt-2 text-muted-foreground">This area is available to CommonGround administrators.</p></div>;
  if (isLoading) return <div className="container py-16 text-muted-foreground">Loading moderation workspace…</div>;
  if (isError || !data) return <div className="container py-16 text-destructive">Could not load the admin workspace.</div>;

  const tabs: { id: Section; label: string; count: number }[] = [
    { id: 'reports', label: 'Reports', count: data.reports.length },
    { id: 'spaces', label: 'Spaces', count: data.spaces.filter((space) => !space.is_approved && !space.reviewed_at).length },
    { id: 'challenges', label: 'Challenges', count: data.challenges.length },
    { id: 'solutions', label: 'Solutions', count: data.solutions.length },
    { id: 'discussions', label: 'Discussions', count: data.comments.length },
  ];
  const remove = (label: string, url: string) => {
    if (window.confirm(`Permanently delete this ${label}? This cannot be undone.`)) action.mutate({ method: 'delete', url });
  };
  const changeStatus = (challenge: Challenge, nextStatus: string) => {
    const evidence = nextStatus === 'resolved' ? window.prompt('Public evidence URL for this resolution') : '';
    if (nextStatus === 'resolved' && !evidence?.trim()) return;
    const note = window.prompt('Add a note to the challenge timeline', `Status updated to ${nextStatus.replace('_', ' ')} by a moderator.`);
    if (note === null) return;
    action.mutate({ method: 'patch', url: `/challenges/${challenge.id}/status/`, data: { status: nextStatus, note, evidence_url: evidence || '' } });
  };
  const editSolutionProgress = (solution: Solution) => {
    const responsibleParty = window.prompt('Responsible party', solution.responsible_party || '');
    if (responsibleParty === null) return;
    const targetDate = window.prompt('Target date (YYYY-MM-DD, or blank to clear)', solution.target_date || '');
    if (targetDate === null) return;
    action.mutate({ method: 'patch', url: `/solutions/${solution.id}/progress/`, data: { responsible_party: responsibleParty, target_date: targetDate || null } });
  };
  const editSolutionOutcome = (solution: Solution) => {
    const notes = window.prompt('Outcome notes', solution.outcome_notes || '');
    if (notes === null) return;
    const evidence = window.prompt('Public outcome evidence URL', solution.outcome_evidence_url || '');
    if (evidence === null) return;
    action.mutate({ method: 'patch', url: `/solutions/${solution.id}/outcome/`, data: { outcome_notes: notes, outcome_evidence_url: evidence } });
  };

  return <main className="container max-w-6xl px-4 py-10">
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div><div className="mb-2 inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"><Shield className="h-3.5 w-3.5" /> Administrator</div><h1 className="text-3xl font-bold">Moderation workspace</h1><p className="mt-2 text-muted-foreground">Review reports and manage all challenges, proposals, and discussions.</p></div>
      <Button variant="outline" disabled={action.isPending} onClick={() => refresh()}>{action.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}Refresh</Button>
    </header>
    <div className="mb-6 flex flex-wrap gap-2 border-b border-border pb-3">{tabs.map((tab) => <button key={tab.id} onClick={() => setSection(tab.id)} className={`rounded-lg px-4 py-2 text-sm font-semibold ${section === tab.id ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}`}>{tab.label} <span className="ml-1 opacity-75">{tab.count}</span></button>)}</div>

    {section === 'reports' && <div className="space-y-3">{data.reports.map((report) => <article key={report.id} className="rounded-2xl border border-border bg-card p-5"><div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0 flex-1"><div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-600"><AlertTriangle className="h-4 w-4" />{report.target_type} report · {report.resolved ? 'Resolved' : 'Needs review'}</div><h2 className="font-bold">{report.target_title}</h2><p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{report.reason}</p><p className="mt-3 text-xs text-muted-foreground">Reported by {report.reporter_username}</p></div><div className="flex gap-2">{!report.resolved && <Button size="sm" variant="outline" disabled={action.isPending} onClick={() => action.mutate({ method: 'patch', url: `/admin/reports/${report.id}/`, data: { resolved: true } })}><Check className="mr-1.5 h-4 w-4" />Resolve</Button>}{report.challenge && <Button size="sm" variant="destructive" disabled={action.isPending} onClick={() => remove('challenge', `/challenges/${report.challenge}/`)}><Trash2 className="mr-1.5 h-4 w-4" />Remove target</Button>}{report.solution && <Button size="sm" variant="destructive" disabled={action.isPending} onClick={() => remove('solution', `/solutions/${report.solution}/`)}><Trash2 className="mr-1.5 h-4 w-4" />Remove target</Button>}{report.comment && <Button size="sm" variant="destructive" disabled={action.isPending} onClick={() => remove('discussion', `/comments/${report.comment}/`)}><Trash2 className="mr-1.5 h-4 w-4" />Remove target</Button>}</div></div></article>)}{!data.reports.length && <Empty>There are no reports yet.</Empty>}</div>}

    {section === 'spaces' && <div className="space-y-3">{data.spaces.map((space) => <article key={space.id} className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-border bg-card p-5"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-bold">{space.name}</h2><span className={`rounded-full px-2 py-0.5 text-xs ${space.is_approved ? 'bg-emerald-100 text-emerald-800' : space.reviewed_at ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'}`}>{space.is_approved ? 'Approved' : space.reviewed_at ? 'Rejected' : 'Awaiting review'}</span></div><p className="mt-1 text-xs text-muted-foreground">{space.kind} · {space.location || 'No location'} · Created by {space.creator}</p><p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{space.description}</p>{space.rejection_reason && <p className="mt-2 text-sm text-destructive">Rejection reason: {space.rejection_reason}</p>}</div>{!space.is_approved && !space.reviewed_at && <div className="flex gap-2"><Button size="sm" disabled={action.isPending} onClick={() => action.mutate({ method: 'post', url: `/spaces/${space.slug}/review/`, data: { decision: 'approve' } })}>Approve</Button><Button size="sm" variant="outline" disabled={action.isPending} onClick={() => { const reason = window.prompt('Reason for rejecting this space (required)'); if (!reason?.trim()) return; action.mutate({ method: 'post', url: `/spaces/${space.slug}/review/`, data: { decision: 'reject', reason: reason.trim() } }); }}>Reject</Button></div>}</article>)}{!data.spaces.length && <Empty>No spaces have been submitted.</Empty>}</div>}

    {section === 'challenges' && <div className="space-y-3">{data.challenges.map((item) => <article key={item.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5"><div className="min-w-0 flex-1"><h2 className="font-bold">{item.title}</h2><p className="mt-1 text-sm text-muted-foreground">By {item.author_username || item.author?.username} · {item.location || 'No location'} · {item.solutions_count || 0} proposals</p></div><div className="flex flex-wrap items-center gap-2"><select aria-label={`Status for ${item.title}`} value={item.status} disabled={action.isPending} onChange={(e) => changeStatus(item, e.target.value)} className="h-9 rounded-lg border border-border bg-background px-3 text-sm"><option value="open">Open</option><option value="proposed">Proposed</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select><Button size="sm" variant="outline" onClick={() => { const title = window.prompt('Edit challenge title', item.title); if (!title?.trim()) return; const description = window.prompt('Edit challenge description', item.description); if (description !== null) action.mutate({ method: 'patch', url: `/challenges/${item.id}/`, data: { title: title.trim(), description } }); }}>Edit challenge</Button><Button size="sm" variant="destructive" disabled={action.isPending} onClick={() => remove('challenge', `/challenges/${item.id}/`)}><Trash2 className="mr-1.5 h-4 w-4" />Delete</Button></div></article>)}{!data.challenges.length && <Empty>No challenges found.</Empty>}</div>}

    {section === 'solutions' && <div className="space-y-3">{data.solutions.map((item) => <article key={item.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5"><div className="min-w-0 flex-1"><h2 className="font-bold">{item.title}</h2><p className="mt-1 text-sm text-muted-foreground">{item.challenge_title} · By {item.author?.username}{item.is_accepted ? ' · Accepted' : ''}</p><p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{item.summary}</p></div><div className="flex flex-wrap gap-2">{!item.is_accepted && <Button size="sm" variant="outline" disabled={action.isPending} onClick={() => action.mutate({ method: 'post', url: `/solutions/${item.id}/accept/`, data: {} })}>Accept proposal</Button>}{item.is_accepted && <Button size="sm" variant="outline" disabled={action.isPending} onClick={() => editSolutionProgress(item)}>Update progress</Button>}{item.is_accepted && <Button size="sm" variant="outline" disabled={action.isPending} onClick={() => editSolutionOutcome(item)}>Record outcome</Button>}<Button size="sm" variant="outline" onClick={() => { const title = window.prompt('Edit proposal title', item.title); if (!title?.trim()) return; const summary = window.prompt('Edit proposal summary', item.summary); if (summary !== null) action.mutate({ method: 'patch', url: `/solutions/${item.id}/`, data: { title: title.trim(), summary, revision_note: 'Edited by a moderator.' } }); }}>Edit proposal</Button><Button size="sm" variant="destructive" disabled={action.isPending} onClick={() => remove('proposal', `/solutions/${item.id}/`)}><Trash2 className="mr-1.5 h-4 w-4" />Delete</Button></div></article>)}{!data.solutions.length && <Empty>No proposals found.</Empty>}</div>}

    {section === 'discussions' && <div className="space-y-3">{data.comments.map((item) => <article key={item.id} className="flex items-start justify-between gap-4 rounded-2xl border border-border bg-card p-5"><div className="min-w-0"><p className="whitespace-pre-wrap text-sm">{item.body}</p><p className="mt-3 text-xs text-muted-foreground">By {item.author_username} · {item.challenge ? `Challenge #${item.challenge}` : `Proposal #${item.solution}`}</p></div><Button size="sm" variant="destructive" disabled={action.isPending} onClick={() => remove('discussion', `/comments/${item.id}/`)}><Trash2 className="mr-1.5 h-4 w-4" />Remove</Button></article>)}{!data.comments.length && <Empty>No discussions found.</Empty>}</div>}
  </main>;
};

const Empty: React.FC<{ children: React.ReactNode }> = ({ children }) => <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">{children}</div>;

