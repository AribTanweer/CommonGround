import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, LockKeyhole, MapPin, ShieldCheck, UserPlus, Users, X } from 'lucide-react';
import { useCancelSpaceInvitation, useInviteToSpace, useJoinSpace, useSpace } from '@/api/challenges';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

export const SpaceDetail: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const { data: space, isLoading, isError } = useSpace(slug);
  const joinSpace = useJoinSpace();
  const inviteMember = useInviteToSpace(slug || '');
  const cancelInvite = useCancelSpaceInvitation(slug || '');
  const [username, setUsername] = useState('');

  if (isLoading) return <main className="container max-w-5xl py-12 px-4 space-y-5"><Skeleton className="h-10 w-64" /><Skeleton className="h-56 w-full rounded-2xl" /><Skeleton className="h-48 w-full rounded-2xl" /></main>;
  if (isError || !space) return <main className="container max-w-xl py-20 px-4 text-center space-y-4"><h1 className="text-2xl font-bold">Space unavailable</h1><p className="text-sm text-muted-foreground">This space may be private, or it may have been removed.</p><Link to="/spaces"><Button variant="outline">Browse spaces</Button></Link></main>;

  const isOwner = user?.id === space.creator.id;
  const isVerified = !!user?.is_email_verified;
  const members = space.members || [];

  return <main className="container max-w-5xl py-10 px-4 space-y-7">
    <Link to="/spaces" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />All spaces</Link>
    <section className="rounded-3xl border border-border/80 bg-card p-6 shadow-sm md:p-9">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"><Building2 className="h-3.5 w-3.5" />{space.kind === 'organization' ? 'Organization' : 'Neighborhood'}{space.is_private && <><span>·</span><LockKeyhole className="h-3.5 w-3.5" />Private</>}</div>
          <div><h1 className="font-display text-4xl leading-tight">{space.name}</h1>{space.location && <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="h-4 w-4" />{space.location}</p>}</div>
          <p className="whitespace-pre-line text-base leading-relaxed text-muted-foreground">{space.description}</p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 md:min-w-48">
          <div className="flex items-center gap-2 text-sm text-muted-foreground"><Users className="h-4 w-4" /><strong className="text-foreground">{space.member_count}</strong> members</div>
          {!space.is_member && <Button disabled={!isAuthenticated || !isVerified || space.is_private || joinSpace.isPending} title={!isAuthenticated ? 'Sign in to join' : !isVerified ? 'Verify your email to join' : undefined} onClick={() => joinSpace.mutate(space.slug, { onSuccess: () => { toast({ title: 'Joined space', variant: 'success' }); } })}>{space.is_private ? 'Invite only' : 'Join this space'}</Button>}
          {space.is_member && <Button variant="outline" asChild><Link to={`/explore?space=${encodeURIComponent(space.slug)}`}>View space challenges</Link></Button>}
        </div>
      </div>
      {!isVerified && isAuthenticated && <p className="mt-5 text-xs text-muted-foreground">Verify your email to join spaces or invite members.</p>}
    </section>

    <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="rounded-2xl border border-border/80 bg-card p-6">
        <div className="mb-5 flex items-center justify-between"><div><h2 className="text-xl font-bold">People in this space</h2><p className="mt-1 text-sm text-muted-foreground">The creator is always shown first.</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">{space.member_count}</span></div>
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
          <Avatar className="h-11 w-11"><AvatarImage src={space.creator.avatar || undefined} /><AvatarFallback>{space.creator.username[0]?.toUpperCase()}</AvatarFallback></Avatar>
          <div className="min-w-0 flex-1"><p className="truncate font-semibold">{space.creator.username}</p><p className="text-xs text-muted-foreground">Space creator</p></div>
          <ShieldCheck className="h-4 w-4 text-primary" />
        </div>
        <div className="max-h-[30rem] space-y-2 overflow-y-auto pr-1">
          {members.filter((member) => member.id !== space.creator.id).map((member) => <div key={member.id} className="flex items-center gap-3 rounded-xl border border-border/60 p-3">
            <Avatar className="h-9 w-9"><AvatarImage src={member.avatar || undefined} /><AvatarFallback>{member.username[0]?.toUpperCase()}</AvatarFallback></Avatar>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{member.username}</p><p className="text-xs text-muted-foreground">Member</p></div>
            <Link to={`/profile/${member.username}`} className="text-xs font-semibold text-primary hover:underline">Profile</Link>
          </div>)}
          {members.filter((member) => member.id !== space.creator.id).length === 0 && <p className="py-5 text-center text-sm text-muted-foreground">No other members yet. Invite someone to get started.</p>}
        </div>
      </div>

      {isOwner && <aside className="h-fit space-y-5">
        <section className="rounded-2xl border border-border/80 bg-card p-5 space-y-4">
          <div><h2 className="flex items-center gap-2 font-bold"><UserPlus className="h-4 w-4 text-primary" />Invite a member</h2><p className="mt-1 text-xs text-muted-foreground">Send an invitation by username. They can accept or decline it.</p></div>
          <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); inviteMember.mutate(username.trim(), { onSuccess: () => { setUsername(''); toast({ title: 'Invitation sent', variant: 'success' }); }, onError: (error: any) => toast({ title: 'Invitation failed', description: error?.response?.data?.detail || 'Check the username and try again.', variant: 'error' }) }); }}>
            <Input aria-label="Invite by username" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Username" required />
            <Button type="submit" disabled={!isVerified || inviteMember.isPending}><UserPlus className="h-4 w-4" /></Button>
          </form>
          {(space.pending_invitations || []).length > 0 && <div className="space-y-2 border-t border-border/60 pt-4"><h3 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Pending invitations</h3>{space.pending_invitations?.map((invite) => <div key={invite.id} className="flex items-center gap-2 text-sm"><span className="min-w-0 flex-1 truncate">{invite.user.username}</span><span className="text-xs text-muted-foreground">Pending</span><Button variant="ghost" size="icon" aria-label={`Cancel invitation for ${invite.user.username}`} disabled={cancelInvite.isPending} onClick={() => cancelInvite.mutate(invite.id, { onSuccess: () => toast({ title: 'Invitation cancelled' }) })}><X className="h-4 w-4" /></Button></div>)}</div>}
        </section>
      </aside>}
    </section>
  </main>;
};
