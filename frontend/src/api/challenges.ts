import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './axios';
import { Category, Challenge, ChallengeUpdate, CommunitySpace, PaginatedResponse, Tag } from './types';

export const useSpaces = () => useQuery({
  queryKey: ['spaces'],
  queryFn: async (): Promise<CommunitySpace[]> => {
    const { data } = await apiClient.get<CommunitySpace[] | PaginatedResponse<CommunitySpace>>('/spaces/');
    return Array.isArray(data) ? data : data.results;
  },
});

export const useSpace = (slug: string | undefined) => useQuery({
  queryKey: ['space', slug],
  queryFn: async (): Promise<CommunitySpace> => (await apiClient.get<CommunitySpace>(`/spaces/${slug}/`)).data,
  enabled: !!slug,
});

export const useCreateSpace = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Pick<CommunitySpace, 'name' | 'kind' | 'description' | 'location' | 'is_private'>) => {
      const { data } = await apiClient.post<CommunitySpace>('/spaces/', payload);
      return data;
    },
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['spaces'] });
      client.invalidateQueries({ queryKey: ['user'] });
    },
  });
};

export const useReviewSpace = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ slug, decision, reason }: { slug: string; decision: 'approve' | 'reject'; reason?: string }) =>
      apiClient.post(`/spaces/${slug}/review/`, { decision, reason }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['spaces'] }),
  });
};

export const useChallengeRewards = (challengeId: number, enabled = true) => useQuery({
  queryKey: ['challenge-rewards', challengeId],
  queryFn: async () => (await apiClient.get(`/challenges/${challengeId}/rewards/`)).data,
  enabled: !!challengeId && enabled,
});

export const useAllocateChallengeRewards = (challengeId: number) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (allocations: { user_id: number; points: number; reason: string }[]) => apiClient.post(`/challenges/${challengeId}/rewards/`, { allocations }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['challenge-rewards', challengeId] }),
  });
};

export const useJoinSpace = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (slug: string) => apiClient.post(`/spaces/${slug}/join/`),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['spaces'] });
      client.invalidateQueries({ queryKey: ['space'] });
      client.invalidateQueries({ queryKey: ['user'] });
    },
  });
};

export interface SpaceInvitation { id: number; space: string; slug: string; invited_by: string; created_at: string }
export const useSpaceInvitations = (enabled = true) => useQuery({
  queryKey: ['space-invitations'],
  queryFn: async (): Promise<SpaceInvitation[]> => (await apiClient.get('/spaces/invitations/')).data,
  enabled,
});
export const useAcceptSpaceInvitation = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => apiClient.post(`/spaces/invitations/${id}/accept/`),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['spaces'] });
      client.invalidateQueries({ queryKey: ['space-invitations'] });
      client.invalidateQueries({ queryKey: ['user'] });
    },
  });
};
export const useDeclineSpaceInvitation = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => apiClient.post(`/spaces/invitations/${id}/decline/`),
    onSuccess: () => client.invalidateQueries({ queryKey: ['space-invitations'] }),
  });
};
export const useCancelSpaceInvitation = (slug: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => apiClient.post(`/spaces/invitations/${id}/cancel/`),
    onSuccess: () => client.invalidateQueries({ queryKey: ['space', slug] }),
  });
};
export const useInviteToSpace = (slug: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (username: string) => apiClient.post(`/spaces/${slug}/invite/`, { username }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['space', slug] }),
  });
};

export interface ChallengeInvitation {
  id: number;
  challenge_id: number;
  challenge_title: string;
  challenge_slug: string;
  invited_by: string;
  created_at: string;
}
export const useChallengeInvitations = (enabled = true) => useQuery({
  queryKey: ['challenge-invitations'],
  queryFn: async (): Promise<ChallengeInvitation[]> => (await apiClient.get('/challenges/invitations/')).data,
  enabled,
});
export const useInviteToChallenge = (challengeId: number) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (username: string) => apiClient.post(`/challenges/${challengeId}/invite/`, { username }),
    onSuccess: () => client.invalidateQueries({ queryKey: ['challenge', String(challengeId)] }),
  });
};
export const useRespondToChallengeInvitation = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, decision }: { id: number; decision: 'accept' | 'decline' }) =>
      apiClient.post(`/challenges/invitations/${id}/${decision}/`),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['challenge-invitations'] });
      client.invalidateQueries({ queryKey: ['challenge'] });
    },
  });
};

export interface ChallengeQueryParams {
  category?: string;
  author?: string;
  status?: string;
  tag?: string;
  location?: string;
  space?: string;
  search?: string;
  ordering?: string;
  page?: number;
}

export const useChallenges = (params: ChallengeQueryParams = {}, enabled = true) => {
  return useQuery({
    queryKey: ['challenges', params],
    queryFn: async (): Promise<PaginatedResponse<Challenge>> => {
      const { data } = await apiClient.get<PaginatedResponse<Challenge>>('/challenges/', {
        params,
      });
      return data;
    },
    enabled,
    staleTime: 1000 * 60,
  });
};

export const useChallenge = (idOrSlug: string | number | undefined) => {
  const key = idOrSlug !== undefined ? String(idOrSlug) : undefined;
  return useQuery({
    queryKey: ['challenge', key],
    queryFn: async (): Promise<Challenge> => {
      const { data } = await apiClient.get<Challenge>(`/challenges/${idOrSlug}/`);
      return data;
    },
    enabled: !!idOrSlug,
  });
};

export const useChallengeUpdates = (challengeId: number | undefined) => useQuery({
  queryKey: ['challengeUpdates', challengeId],
  queryFn: async (): Promise<ChallengeUpdate[]> => {
    const { data } = await apiClient.get<ChallengeUpdate[]>(`/challenges/${challengeId}/updates/`);
    return data;
  },
  enabled: !!challengeId,
});

export const useCreateChallengeUpdate = (challengeId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { body: string; evidence_url?: string }) => {
      const { data } = await apiClient.post<ChallengeUpdate>(`/challenges/${challengeId}/updates/`, payload);
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['challengeUpdates', challengeId] }),
  });
};

export const useCreateChallenge = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (formData: FormData | Record<string, unknown>) => {
      const headers = formData instanceof FormData ? { 'Content-Type': 'multipart/form-data' } : {};
      const { data } = await apiClient.post<Challenge>('/challenges/', formData, { headers });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
  });
};

export const useUpdateChallenge = (challengeId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      title?: string;
      description?: string;
      location?: string;
    }) => {
      const { data } = await apiClient.patch<Challenge>(`/challenges/${challengeId}/`, payload);
      return data;
    },
    onSuccess: (updated) => {
      if (updated?.id) {
        queryClient.setQueryData(['challenge', String(updated.id)], updated);
        if (updated.slug) {
          queryClient.setQueryData(['challenge', updated.slug], updated);
        }
      }
      queryClient.invalidateQueries({ queryKey: ['challenge'] });
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
    },
  });
};

export const useDeleteChallenge = (challengeId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await apiClient.delete(`/challenges/${challengeId}/`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
  });
};

export const useUpdateChallengeStatus = (challengeId: number) => {
  const queryClient = useQueryClient();
  const key = String(challengeId);
  return useMutation({
    mutationFn: async (payload: { status: string; note?: string; evidence_url?: string }) => {
      const { data } = await apiClient.patch<Challenge>(`/challenges/${challengeId}/status/`, payload);
      return data;
    },
    onSuccess: (updated) => {
      if (updated?.id) {
        queryClient.setQueryData(['challenge', key], updated);
        if (updated.slug) {
          queryClient.setQueryData(['challenge', updated.slug], updated);
        }
      }
      queryClient.invalidateQueries({ queryKey: ['challenge'] });
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['challengeUpdates', challengeId] });
    },
  });
};

export const useSupportChallenge = (challengeId: number) => {
  const queryClient = useQueryClient();
  const key = String(challengeId);

  return useMutation({
    mutationFn: async ({ isSupported }: { isSupported: boolean }) => {
      if (isSupported) {
        // Remove support (DELETE)
        const { data } = await apiClient.delete(`/challenges/${challengeId}/support/`);
        return data;
      } else {
        // Add support (POST)
        const { data } = await apiClient.post(`/challenges/${challengeId}/support/`);
        return data;
      }
    },
    // Optimistic Update
    onMutate: async ({ isSupported }) => {
      await queryClient.cancelQueries({ queryKey: ['challenge', key] });

      const prevDetail = queryClient.getQueryData<Challenge>(['challenge', key]);
      if (prevDetail) {
        queryClient.setQueryData<Challenge>(['challenge', key], {
          ...prevDetail,
          has_supported: !isSupported,
          support_count: Math.max(0, prevDetail.support_count + (isSupported ? -1 : 1)),
        });
      }

      return { prevDetail };
    },
    onError: (_err, _vars, context) => {
      if (context?.prevDetail) {
        queryClient.setQueryData(['challenge', key], context.prevDetail);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['challenge'] });
      queryClient.invalidateQueries({ queryKey: ['challenges'] });
    },
  });
};

export const useFollowChallenge = (challengeId: number) => {
  const queryClient = useQueryClient();
  const key = String(challengeId);

  return useMutation({
    mutationFn: async ({ isFollowing }: { isFollowing: boolean }) => {
      if (isFollowing) {
        const { data } = await apiClient.delete(`/challenges/${challengeId}/follow/`);
        return data;
      } else {
        const { data } = await apiClient.post(`/challenges/${challengeId}/follow/`);
        return data;
      }
    },
    onMutate: async ({ isFollowing }) => {
      await queryClient.cancelQueries({ queryKey: ['challenge', key] });
      const prev = queryClient.getQueryData<Challenge>(['challenge', key]);
      if (prev) {
        queryClient.setQueryData<Challenge>(['challenge', key], {
          ...prev,
          is_following: !isFollowing,
        });
      }
      return { prev };
    },
    onError: (_err, _vars, context) => {
      if (context?.prev) {
        queryClient.setQueryData(['challenge', key], context.prev);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['challenge'] });
    },
  });
};

export const useCategories = () => {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async (): Promise<Category[]> => {
      const { data } = await apiClient.get<Category[] | PaginatedResponse<Category>>('/categories/');
      return Array.isArray(data) ? data : data.results;
    },
    staleTime: 1000 * 60 * 30, // 30 min
  });
};

export const useTags = () => {
  return useQuery({
    queryKey: ['tags'],
    queryFn: async (): Promise<Tag[]> => {
      const { data } = await apiClient.get<Tag[] | PaginatedResponse<Tag>>('/tags/');
      return Array.isArray(data) ? data : data.results;
    },
    staleTime: 1000 * 60 * 30,
  });
};
