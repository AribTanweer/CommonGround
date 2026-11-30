import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ThumbsUp,
  Bookmark,
  MapPin,
  Calendar,
  Share2,
  PlusCircle,
  AlertCircle,
  Lightbulb,
  MessageSquare,
  ShieldCheck,
  ChevronLeft,
  Flag,
  Pencil,
  Trash2,
  Users,
} from 'lucide-react';
import {
  useChallenge,
  useSupportChallenge,
  useFollowChallenge,
  useUpdateChallengeStatus,
  useUpdateChallenge,
  useDeleteChallenge,
  useChallengeUpdates,
  useCreateChallengeUpdate,
  useInviteToChallenge,
  useChallengeRewards,
  useAllocateChallengeRewards,
} from '@/api/challenges';
import { useSolutions } from '@/api/solutions';
import { useComments } from '@/api/engagement';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { StatusStepper } from '@/components/StatusStepper';
import { SolutionCard } from '@/components/SolutionCard';
import { CommentThread } from '@/components/CommentThread';
import { ReportDialog } from '@/components/ReportDialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDate, timeAgo } from '@/lib/utils';
import { STATUS_CONFIG, getCategoryColor } from '@/lib/constants';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { ProposeSolutionForm } from './ProposeSolution';

export const ChallengeDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [proposeOpen, setProposeOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [resolutionOpen, setResolutionOpen] = useState(false);
  const [resolutionNote, setResolutionNote] = useState('');
  const [resolutionEvidence, setResolutionEvidence] = useState('');
  const [rewardsOpen, setRewardsOpen] = useState(false);
  const [rewardDrafts, setRewardDrafts] = useState<{ user_id: number | ''; points: number; reason: string }[]>([{ user_id: '', points: 0, reason: '' }]);
  const [progressBody, setProgressBody] = useState('');
  const [progressEvidence, setProgressEvidence] = useState('');
  const [activeTab, setActiveTab] = useState('solutions');
  const [inviteUsername, setInviteUsername] = useState('');

  const { data: challenge, isLoading, isError } = useChallenge(id);
  const { data: solutions = [], isLoading: solutionsLoading } = useSolutions(challenge?.id);
  const commentsQuery = useComments({
    challengeId: activeTab === 'discussion' ? challenge?.id : undefined,
  });
  const comments = commentsQuery.data ?? [];
  const commentsLoading = commentsQuery.isLoading;
  const inviteCollaborator = useInviteToChallenge(challenge?.id ?? 0);
  const {
    data: challengeUpdates = [],
    isLoading: updatesLoading,
    isError: updatesError,
  } = useChallengeUpdates(challenge?.id);

  const supportMutation = useSupportChallenge(challenge?.id || 0);
  const followMutation = useFollowChallenge(challenge?.id || 0);
  const statusMutation = useUpdateChallengeStatus(challenge?.id || 0);
  const updateChallengeMutation = useUpdateChallenge(challenge?.id || 0);
  const deleteChallengeMutation = useDeleteChallenge(challenge?.id || 0);
  const createUpdateMutation = useCreateChallengeUpdate(challenge?.id || 0);
  const rewardData = useChallengeRewards(challenge?.id || 0, !!challenge && challenge.status === 'resolved');
  const allocateRewards = useAllocateChallengeRewards(challenge?.id || 0);

  const rewardTotal = rewardDrafts.reduce((sum, draft) => sum + (Number(draft.points) || 0), 0);
  const submitChallengeRewards = (event: React.FormEvent) => {
    event.preventDefault();
    const allocations = rewardDrafts.filter((draft) => draft.user_id !== '' && draft.points > 0 && draft.reason.trim()).map((draft) => ({ user_id: Number(draft.user_id), points: Number(draft.points), reason: draft.reason.trim() }));
    if (!allocations.length || allocations.length !== rewardDrafts.length || rewardTotal > 100 || new Set(allocations.map((item) => item.user_id)).size !== allocations.length) return;
    allocateRewards.mutate(allocations, { onSuccess: () => { setRewardsOpen(false); toast({ title: 'Challenge rewards allocated', variant: 'success' }); }, onError: (error: any) => toast({ title: 'Could not allocate rewards', description: error?.response?.data?.detail || 'Check the pool total and try again.', variant: 'error' }) });
  };

  if (isLoading) {
    return (
      <div className="container max-w-6xl py-10 px-4 space-y-6">
        <Skeleton className="h-6 w-32" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-6">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-72 w-full rounded-2xl" />
          </div>
          <div className="lg:col-span-4 space-y-4">
            <Skeleton className="h-48 w-full rounded-2xl" />
            <Skeleton className="h-56 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !challenge) {
    return (
      <div className="container max-w-md py-20 text-center space-y-4">
        <AlertCircle className="h-12 w-12 text-destructive mx-auto" />
        <h2 className="text-xl font-bold">Challenge Not Found</h2>
        <p className="text-sm text-muted-foreground">
          The challenge you are looking for does not exist or has been removed.
        </p>
        <Link to="/explore">
          <Button variant="default">Back to Explore</Button>
        </Link>
      </div>
    );
  }

  const isAuthor = user?.id === challenge.author?.id;
  const authorName = challenge.author?.username || challenge.author_username || 'Anonymous';
  const categoryName = challenge.category?.name || challenge.category_name || 'General';
  const categorySlug = challenge.category?.slug || categoryName.toLowerCase();
  const categoryColor = getCategoryColor(categorySlug);
  const isSupported = !!(challenge.has_supported ?? challenge.is_supported);
  const statusInfo = STATUS_CONFIG[challenge.status] || STATUS_CONFIG.open;

  const handleSupport = () => {
    if (!isAuthenticated) {
      window.location.href = '/login';
      return;
    }
    if (isAuthor) return;
    supportMutation.mutate({ isSupported }, {
      onSuccess: () => toast({
        title: isSupported ? 'Support removed' : 'Challenge supported',
        variant: 'success',
      }),
      onError: (error: any) => toast({
        title: 'Could not update support',
        description: error?.response?.data?.detail || 'Please try again.',
        variant: 'error',
      }),
    });
  };

  const handleFollow = () => {
    if (!isAuthenticated) {
      window.location.href = '/login';
      return;
    }
    followMutation.mutate(
      { isFollowing: !!challenge.is_following },
      {
        onSuccess: () => {
          toast({
            title: challenge.is_following ? 'Unfollowed challenge' : 'Following challenge',
            description: challenge.is_following
              ? 'You will no longer receive updates.'
              : 'You will be notified of new solutions and status changes.',
            variant: 'default',
          });
        },
      }
    );
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: challenge.title,
          text: challenge.description.slice(0, 100),
          url: window.location.href,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(window.location.href);
    toast({
      title: 'Link copied',
      description: 'Challenge URL copied to your clipboard.',
      variant: 'success',
    });
  };

  const handleStatusChange = (newStatus: string) => {
    if (newStatus === 'resolved') {
      setResolutionOpen(true);
      return;
    }
    statusMutation.mutate({ status: newStatus }, {
      onSuccess: () => {
        toast({
          title: 'Status updated',
          description: `Challenge marked as ${STATUS_CONFIG[newStatus as keyof typeof STATUS_CONFIG]?.label || newStatus}.`,
          variant: 'success',
        });
      },
      onError: () => toast({ title: 'Status update failed', description: 'Please try again.', variant: 'error' }),
    });
  };

  const handleResolve = (event: React.FormEvent) => {
    event.preventDefault();
    if (!resolutionEvidence.trim()) return;
    statusMutation.mutate(
      { status: 'resolved', note: resolutionNote.trim(), evidence_url: resolutionEvidence.trim() },
      {
        onSuccess: () => {
          setResolutionOpen(false);
          setResolutionNote('');
          setResolutionEvidence('');
          toast({ title: 'Resolution recorded', description: 'The evidence is now part of the public challenge timeline.', variant: 'success' });
        },
        onError: () => toast({ title: 'Could not record resolution', description: 'Check the evidence link and try again.', variant: 'error' }),
      }
    );
  };

  const handleCreateUpdate = (event: React.FormEvent) => {
    event.preventDefault();
    if (!progressBody.trim()) return;
    createUpdateMutation.mutate(
      { body: progressBody.trim(), evidence_url: progressEvidence.trim() || undefined },
      {
        onSuccess: () => {
          setProgressBody('');
          setProgressEvidence('');
          toast({ title: 'Progress update posted', variant: 'success' });
        },
        onError: () => toast({ title: 'Update failed', description: 'Could not post this progress update.', variant: 'error' }),
      }
    );
  };

  const handleOpenEdit = () => {
    setEditTitle(challenge.title);
    setEditDescription(challenge.description);
    setEditLocation(challenge.location || '');
    setEditOpen(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTitle.trim() || !editDescription.trim()) return;
    updateChallengeMutation.mutate(
      {
        title: editTitle.trim(),
        description: editDescription.trim(),
        location: editLocation.trim(),
      },
      {
        onSuccess: () => {
          setEditOpen(false);
          toast({
            title: 'Challenge updated',
            description: 'Your changes have been saved.',
            variant: 'success',
          });
        },
        onError: () => {
          toast({
            title: 'Update failed',
            description: 'Could not save challenge changes.',
            variant: 'error',
          });
        },
      }
    );
  };

  const handleDeleteChallenge = () => {
    deleteChallengeMutation.mutate(undefined, {
      onSuccess: () => {
        setDeleteConfirmOpen(false);
        toast({
          title: 'Challenge deleted',
          description: 'The challenge has been removed.',
          variant: 'success',
        });
        navigate('/explore');
      },
      onError: () => {
        toast({
          title: 'Delete failed',
          description: 'Could not delete this challenge.',
          variant: 'error',
        });
      },
    });
  };

  return (
    <div className="container case-file-page max-w-6xl py-8 px-4 space-y-6">
      {/* Back button & Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Back to Explore</span>
        </Link>

        <div className="flex items-center gap-2">
          {isAuthor && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleOpenEdit}
                className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDeleteConfirmOpen(true)}
                className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleShare}
            className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Share</span>
          </Button>
          {isAuthenticated && !isAuthor && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setReportOpen(true)}
              className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-destructive"
            >
              <Flag className="h-3.5 w-3.5" />
              <span>Report</span>
            </Button>
          )}
        </div>
      </div>

      {/* Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Narrative, Solutions & Comments */}
        <div className="lg:col-span-8 space-y-6">
          {/* Header Info */}
          <div className="space-y-5">
            <p className="eyebrow">Community case file</p>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className={`text-xs font-semibold ${categoryColor}`}>
                {categoryName}
              </Badge>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold border ${statusInfo.bgColor} ${statusInfo.color} ${statusInfo.borderColor}`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {statusInfo.label}
              </span>
              {challenge.location && (
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  {challenge.location}
                </span>
              )}
              {challenge.space && (
                <Link to="/spaces" className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-2.5 py-1 text-xs font-medium text-foreground hover:border-primary/40">
                  {challenge.space.is_private ? <ShieldCheck className="h-3.5 w-3.5 text-primary" /> : <Users className="h-3.5 w-3.5 text-primary" />}
                  {challenge.space.name}
                  {challenge.space.is_private && <span className="text-muted-foreground">· private</span>}
                </Link>
              )}
            </div>

            <h1 className="font-display text-4xl md:text-5xl leading-[1.08] text-foreground">
              {challenge.title}
            </h1>

            {/* Author bar */}
            <div className="flex items-center gap-3 py-4 border-y border-border/70">
              <Avatar className="h-10 w-10 ring-2 ring-border">
                <AvatarImage src={challenge.author?.avatar || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary font-bold">
                  {authorName[0] || 'U'}
                </AvatarFallback>
              </Avatar>
              <div>
                <div className="flex items-center gap-1.5">
                  <Link
                    to={`/profile/${authorName}`}
                    className="font-semibold text-sm hover:underline text-foreground"
                  >
                    {authorName}
                  </Link>
                  {challenge.author?.reputation !== undefined && challenge.author.reputation > 50 && (
                    <span title="High reputation contributor">
                      <ShieldCheck className="h-4 w-4 text-amber-500" />
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {formatDate(challenge.created_at)} ({timeAgo(challenge.created_at)})
                  </span>
                  <span>•</span>
                  <span>Reputation: {challenge.author?.reputation ?? 0}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Challenge Image if exists */}
          {challenge.image && (
            <div className="w-full max-h-[420px] overflow-hidden rounded-2xl border bg-muted shadow-sm">
              <img
                src={challenge.image}
                alt={challenge.title}
                className="w-full h-full object-cover"
                decoding="async"
              />
            </div>
          )}

          {/* Challenge Description */}
          <div className="paper-panel p-6 md:p-8 space-y-4">
            <p className="eyebrow">The situation</p>
            <h2 className="font-display text-2xl text-foreground">Challenge overview</h2>
            <div className="text-base text-foreground/90 whitespace-pre-line leading-relaxed">
              {challenge.description}
            </div>

            {(challenge.collaborators?.length || isAuthor) ? (
              <div className="space-y-3 border-t border-border/60 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><h3 className="text-sm font-semibold">Challenge team</h3><p className="text-xs text-muted-foreground">{challenge.collaborators?.length || 0} collaborators have joined</p></div>
                  {isAuthor && isAuthenticated && user?.is_email_verified && <form className="flex w-full max-w-sm gap-2" onSubmit={(event) => { event.preventDefault(); inviteCollaborator.mutate(inviteUsername.trim(), { onSuccess: () => { setInviteUsername(''); toast({ title: 'Collaboration invitation sent', variant: 'success' }); }, onError: (error: any) => toast({ title: 'Invitation failed', description: error?.response?.data?.detail || 'Check the username and try again.', variant: 'error' }) }); }}>
                    <Input aria-label="Invite a challenge collaborator by username" value={inviteUsername} onChange={(event) => setInviteUsername(event.target.value)} placeholder="Invite by username" required />
                    <Button type="submit" size="sm" disabled={inviteCollaborator.isPending}>Invite</Button>
                  </form>}
                </div>
                {!!challenge.collaborators?.length && <div className="flex flex-wrap gap-2">{challenge.collaborators.map((collaborator) => <Link key={collaborator.id} to={`/profile/${collaborator.username}`} className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1.5 text-xs font-medium hover:border-primary/40"><Avatar className="h-5 w-5"><AvatarImage src={collaborator.avatar || undefined} /><AvatarFallback>{collaborator.username[0]?.toUpperCase()}</AvatarFallback></Avatar>{collaborator.username}</Link>)}</div>}
              </div>
            ) : null}

            {/* Tags */}
            {challenge.tags && challenge.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-4 border-t border-border/60">
                {challenge.tags.map((tag) => (
                  <Link key={tag.id} to={`/explore?tag=${tag.slug}`}>
                    <Badge variant="secondary" className="text-xs font-medium hover:bg-primary/10 hover:text-primary transition-colors">
                      #{tag.name}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Tabs: Solutions vs Discussion */}
          <div className="rounded-2xl border border-border/80 bg-card p-6 md:p-8 shadow-sm">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
                <TabsList className="grid grid-cols-2 w-full sm:w-80">
                  <TabsTrigger value="solutions" className="gap-2">
                    <Lightbulb className="h-4 w-4" />
                    <span>Solutions ({solutions.length})</span>
                  </TabsTrigger>
                  <TabsTrigger value="discussion" className="gap-2">
                    <MessageSquare className="h-4 w-4" />
                    <span>Discussion{commentsQuery.data ? ` (${comments.length})` : ''}</span>
                  </TabsTrigger>
                </TabsList>

                <Dialog open={proposeOpen} onOpenChange={setProposeOpen}>
                  <DialogTrigger asChild>
                    <Button
                      size="sm"
                      variant="cta"
                      disabled={challenge.status === 'closed'}
                      title={challenge.status === 'closed' ? 'This challenge is closed' : 'Propose a solution'}
                      className="gap-1.5 rounded-xl shadow-sm"
                    >
                      <PlusCircle className="h-4 w-4" />
                      <span>Propose Solution</span>
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-xl">
                    <DialogHeader>
                      <DialogTitle>Propose a Solution</DialogTitle>
                    </DialogHeader>
                    <ProposeSolutionForm
                      challengeId={challenge.id}
                      onSuccess={() => setProposeOpen(false)}
                    />
                  </DialogContent>
                </Dialog>
              </div>

              {/* Solutions Content */}
              <TabsContent value="solutions" className="space-y-4 pt-2">
                {solutionsLoading ? (
                  <div className="space-y-4">
                    <Skeleton className="h-32 w-full rounded-2xl" />
                    <Skeleton className="h-32 w-full rounded-2xl" />
                  </div>
                ) : solutions.length === 0 ? (
                  <div className="p-8 text-center space-y-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 mx-auto">
                      <Lightbulb className="h-6 w-6" />
                    </div>
                    <h4 className="font-semibold text-base text-foreground">
                      No solutions proposed yet
                    </h4>
                    <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                      Have an idea or action plan to solve this issue? Be the first to submit a proposal!
                    </p>
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => setProposeOpen(true)}
                      className="gap-2 mt-2"
                    >
                      <PlusCircle className="h-4 w-4" />
                      <span>Submit First Proposal</span>
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {solutions.map((sol) => (
                      <SolutionCard
                        key={sol.id}
                        solution={sol}
                        challengeOwnerId={challenge.author?.id}
                        challengeId={challenge.id}
                        challengeResolved={challenge.status === 'resolved'}
                      />
                    ))}
                  </div>
                )}
              </TabsContent>

              {/* Discussion Content */}
              <TabsContent value="discussion" className="pt-2">
                {commentsLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-20 w-full" />
                  </div>
                ) : (
                  <CommentThread comments={comments} challengeId={challenge.id} />
                )}
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* Sticky Right Summary Rail */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
          {/* Primary CTAs Card */}
          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Take Action
            </h3>

            <Button
              variant={isSupported ? 'default' : 'outline'}
              onClick={handleSupport}
              disabled={isAuthor || supportMutation.isPending}
              title={isAuthor ? 'You cannot support your own challenge' : 'Support this challenge'}
              className="w-full justify-between rounded-xl font-semibold"
            >
              <span className="flex items-center gap-2">
                <ThumbsUp className={`h-4 w-4 ${isSupported ? 'fill-current' : ''}`} />
                <span>{isSupported ? 'Supported' : 'Support Challenge'}</span>
              </span>
              <span
                className={`rounded-lg px-2 py-0.5 text-xs font-bold ${
                  isSupported
                    ? 'bg-primary-foreground/20 text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {challenge.support_count}
              </span>
            </Button>

            <Button
              variant="outline"
              onClick={handleFollow}
              disabled={followMutation.isPending}
              className={`w-full justify-start gap-2 rounded-xl ${
                challenge.is_following ? 'bg-primary/10 text-primary border-primary/30' : ''
              }`}
            >
              <Bookmark className={`h-4 w-4 ${challenge.is_following ? 'fill-current' : ''}`} />
              <span>{challenge.is_following ? 'Following Updates' : 'Follow Challenge'}</span>
            </Button>

            <Button
              variant="cta"
              onClick={() => setProposeOpen(true)}
              disabled={challenge.status === 'closed'}
              title={challenge.status === 'closed' ? 'This challenge is closed' : 'Propose a solution'}
              className="w-full justify-start gap-2 rounded-xl shadow-sm"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Propose a Solution</span>
            </Button>
          </div>

          {/* Lifecycle Status Stepper Card */}
          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Progress Lifecycle
              </h3>
              {isAuthor && challenge.status !== 'closed' && (
                <select
                  value={challenge.status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  aria-label="Update challenge status"
                  className="text-xs rounded-lg border bg-background px-2 py-1 font-medium focus:ring-1 focus:ring-primary"
                >
                  <option value="open">Open</option>
                  <option value="proposed">Proposed</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              )}
            </div>
            <StatusStepper status={challenge.status} orientation="vertical" />
            {challenge.status === 'resolved' && <div className="rounded-xl border border-primary/20 bg-primary/5 p-3"><p className="text-sm font-semibold">Challenge reputation pool: 100 points</p>{rewardData.data?.awards?.length ? <div className="mt-2 space-y-2 text-xs">{rewardData.data.awards.map((award: any) => <p key={award.recipient_id} className="rounded-lg bg-background/70 p-2"><strong>{award.recipient__username}: +{award.points}</strong><span className="block text-muted-foreground">{award.reason}</span></p>)}</div> : user?.id === challenge.author?.id ? <Button className="mt-2" size="sm" disabled={allocateRewards.isPending || rewardData.isLoading || !rewardData.data?.candidates?.length} onClick={() => { setRewardDrafts([{ user_id: '', points: 0, reason: '' }]); setRewardsOpen(true); }}>Allocate to contributors</Button> : <p className="mt-1 text-xs text-muted-foreground">The challenge author can allocate this pool to up to three contributors.</p>}<p className="mt-2 text-xs text-muted-foreground">Allocations are one-time and total at most 100 points.</p></div>}
            <div className="border-t border-border/70 pt-3 space-y-3">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Progress &amp; evidence</h4>
                <p className="mt-1 text-xs text-muted-foreground">Status changes and owner updates are recorded here.</p>
              </div>
              {updatesLoading ? (
                <Skeleton className="h-16 w-full rounded-xl" />
              ) : updatesError ? (
                <p className="rounded-xl bg-destructive/10 p-3 text-xs text-destructive">Could not load progress updates. Please refresh to try again.</p>
              ) : challengeUpdates.length === 0 ? (
                <p className="rounded-xl bg-muted/40 p-3 text-xs text-muted-foreground">No progress updates yet.</p>
              ) : (
                <ol className="space-y-3">
                  {challengeUpdates.map((update) => (
                    <li key={update.id} className="border-l-2 border-primary/30 pl-3">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-foreground">
                          {update.status ? STATUS_CONFIG[update.status]?.label || update.status : 'Progress update'}
                        </span>
                        <time className="text-[10px] text-muted-foreground" dateTime={update.created_at}>
                          {new Date(update.created_at).toLocaleDateString()}
                        </time>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">{update.body}</p>
                      {update.evidence_url && (
                        <a href={update.evidence_url} target="_blank" rel="noreferrer" className="mt-1 inline-flex text-xs font-semibold text-primary hover:underline">
                          View supporting evidence
                        </a>
                      )}
                      <p className="mt-1 text-[10px] text-muted-foreground">Posted by {update.author.username}</p>
                    </li>
                  ))}
                </ol>
              )}
              {isAuthor && (
                <details className="rounded-xl border border-border/70 p-3">
                  <summary className="cursor-pointer text-xs font-semibold text-primary">Post a progress update</summary>
                  <form onSubmit={handleCreateUpdate} className="mt-3 space-y-2">
                    <Textarea
                      value={progressBody}
                      onChange={(event) => setProgressBody(event.target.value)}
                      placeholder="Share what changed, who was contacted, or what happens next..."
                      rows={3}
                      required
                    />
                    <Input
                      type="url"
                      value={progressEvidence}
                      onChange={(event) => setProgressEvidence(event.target.value)}
                      placeholder="Evidence link (optional)"
                    />
                    <Button type="submit" size="sm" disabled={createUpdateMutation.isPending || !progressBody.trim()}>
                      {createUpdateMutation.isPending ? 'Posting...' : 'Post update'}
                    </Button>
                  </form>
                </details>
              )}
            </div>
          </div>

          {/* Quick Stats Card */}
          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Challenge Details
            </h3>
            <dl className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">Category</dt>
                <dd className="font-semibold text-foreground">{categoryName}</dd>
              </div>
              {challenge.location && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Location</dt>
                  <dd className="font-semibold text-foreground text-right truncate max-w-[180px]">
                    {challenge.location}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">Solutions Proposed</dt>
                <dd className="font-semibold text-foreground">{solutions.length}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">Discussion Replies</dt>
                <dd className="font-semibold text-foreground">{comments.length}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>

      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        targetType="challenge"
        targetId={challenge.id}
      />

      {/* Edit Challenge Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Challenge</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-ch-title">Title</Label>
              <Input
                id="edit-ch-title"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-ch-desc">Description</Label>
              <Textarea
                id="edit-ch-desc"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                rows={5}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-ch-location">Location (Optional)</Label>
              <Input
                id="edit-ch-location"
                value={editLocation}
                onChange={(e) => setEditLocation(e.target.value)}
                placeholder="e.g. Elm Street & 4th Ave"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateChallengeMutation.isPending}>
                {updateChallengeMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Delete this challenge?"
        description="This will permanently remove the challenge along with its proposals and discussion."
        confirmLabel="Delete Challenge"
        variant="destructive"
        isPending={deleteChallengeMutation.isPending}
        onConfirm={handleDeleteChallenge}
      />

      <Dialog open={resolutionOpen} onOpenChange={setResolutionOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Record resolution evidence</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleResolve} className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Add a public link that helps the community verify the outcome, such as a repair notice, dated photo, or service update.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="resolution-note">Resolution note</Label>
              <Textarea
                id="resolution-note"
                value={resolutionNote}
                onChange={(event) => setResolutionNote(event.target.value)}
                placeholder="What was completed and when?"
                rows={3}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="resolution-evidence">Evidence link</Label>
              <Input
                id="resolution-evidence"
                type="url"
                value={resolutionEvidence}
                onChange={(event) => setResolutionEvidence(event.target.value)}
                placeholder="https://..."
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setResolutionOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={statusMutation.isPending || !resolutionEvidence.trim()}>
                {statusMutation.isPending ? 'Saving...' : 'Mark resolved'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={rewardsOpen} onOpenChange={setRewardsOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>Allocate challenge reputation</DialogTitle></DialogHeader>
          <form onSubmit={submitChallengeRewards} className="space-y-4">
            <p className="text-sm text-muted-foreground">Recognize up to three meaningful contributors. The awards must total no more than 100 points; every award needs a reason.</p>
            <div className={`rounded-lg px-3 py-2 text-sm font-semibold ${rewardTotal > 100 ? 'bg-destructive/10 text-destructive' : 'bg-muted text-foreground'}`}>Allocated: {rewardTotal} / 100 points · Remaining: {Math.max(0, 100 - rewardTotal)}</div>
            {rewardDrafts.map((draft, index) => <div key={index} className="space-y-3 rounded-xl border p-4">
              <div className="space-y-1.5"><Label htmlFor={`reward-contributor-${index}`}>Contributor {index + 1}</Label><select id={`reward-contributor-${index}`} required value={draft.user_id} onChange={(event) => setRewardDrafts((rows) => rows.map((row, i) => i === index ? { ...row, user_id: event.target.value ? Number(event.target.value) : '' } : row))} className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"><option value="">Select a contributor</option>{(rewardData.data?.candidates || []).filter((candidate: any) => !rewardDrafts.some((row, i) => i !== index && row.user_id === candidate.id)).map((candidate: any) => <option key={candidate.id} value={candidate.id}>{candidate.username}</option>)}</select></div>
              <div className="space-y-1.5"><Label htmlFor={`reward-points-${index}`}>Points</Label><Input id={`reward-points-${index}`} type="number" min={1} max={100} required value={draft.points || ''} onChange={(event) => setRewardDrafts((rows) => rows.map((row, i) => i === index ? { ...row, points: Number(event.target.value) } : row))} placeholder="For example, 50" /></div>
              <div className="space-y-1.5"><Label htmlFor={`reward-reason-${index}`}>Why are you recognizing this contribution?</Label><Textarea id={`reward-reason-${index}`} required maxLength={240} rows={2} value={draft.reason} onChange={(event) => setRewardDrafts((rows) => rows.map((row, i) => i === index ? { ...row, reason: event.target.value } : row))} placeholder="Describe the meaningful contribution" /></div>
              {rewardDrafts.length > 1 && <Button type="button" size="sm" variant="ghost" onClick={() => setRewardDrafts((rows) => rows.filter((_, i) => i !== index))}>Remove contributor</Button>}
            </div>)}
            {rewardDrafts.length < 3 && rewardDrafts.length < (rewardData.data?.candidates?.length || 0) && <Button type="button" variant="outline" onClick={() => setRewardDrafts((rows) => [...rows, { user_id: '', points: 0, reason: '' }])}>Add another contributor</Button>}
            <DialogFooter><Button type="button" variant="outline" onClick={() => setRewardsOpen(false)}>Cancel</Button><Button type="submit" disabled={allocateRewards.isPending || rewardTotal < 1 || rewardTotal > 100 || rewardDrafts.some((draft) => draft.user_id === '' || draft.points < 1 || !draft.reason.trim())}>{allocateRewards.isPending ? 'Allocating…' : 'Allocate points'}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
