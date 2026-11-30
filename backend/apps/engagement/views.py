from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.generics import RetrieveUpdateAPIView
from django.shortcuts import get_object_or_404

from apps.challenges.models import Challenge
from apps.challenges.space_access import can_view_challenge, visible_challenges
from apps.solutions.models import Solution
from apps.challenges.models import CommunitySpace
from .models import Comment, Report
from .serializers import (
    CommentSerializer,
    CommentCreateSerializer,
    ReportSerializer,
    AdminReportSerializer,
)
from apps.challenges.serializers import ChallengeListSerializer
from apps.solutions.serializers import SolutionListSerializer


class IsCommentAuthorOrModerator(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if not request.user.is_authenticated:
            return False
        if obj.author == request.user:
            return True
        if request.user.is_staff or request.user.groups.filter(name="moderator").exists():
            return True
        return False


class ChallengeCommentListCreateView(generics.ListCreateAPIView):
    """GET/POST /challenges/{challenge_pk}/comments/"""
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Comment.objects.none()
        challenge = get_object_or_404(Challenge.objects.select_related("space"), pk=self.kwargs["challenge_pk"])
        if not can_view_challenge(self.request.user, challenge):
            return Comment.objects.none()
        return (
            Comment.objects
            .filter(challenge=challenge, parent__isnull=True)
            .select_related("author")
            .prefetch_related("replies__author")
        )

    def get_serializer_class(self):
        if self.request and self.request.method == "POST":
            return CommentCreateSerializer
        return CommentSerializer

    def perform_create(self, serializer):
        challenge = get_object_or_404(Challenge, pk=self.kwargs["challenge_pk"])
        if not can_view_challenge(self.request.user, challenge):
            from rest_framework.exceptions import NotFound
            raise NotFound("Challenge not found.")
        serializer.save(author=self.request.user, challenge=challenge)


class SolutionCommentListCreateView(generics.ListCreateAPIView):
    """GET/POST /solutions/{solution_pk}/comments/"""
    permission_classes = [permissions.IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Comment.objects.none()
        return (
            Comment.objects
            .filter(solution_id=self.kwargs["solution_pk"], solution__challenge__in=visible_challenges(self.request.user), parent__isnull=True)
            .select_related("author")
            .prefetch_related("replies__author")
        )

    def get_serializer_class(self):
        if self.request and self.request.method == "POST":
            return CommentCreateSerializer
        return CommentSerializer

    def perform_create(self, serializer):
        solution = get_object_or_404(Solution.objects.filter(challenge__in=visible_challenges(self.request.user)), pk=self.kwargs["solution_pk"])
        serializer.save(author=self.request.user, solution=solution)


class CommentDetailDeleteView(generics.DestroyAPIView):
    """DELETE /comments/{pk}/ (Author or moderator)"""
    queryset = Comment.objects.all()
    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticated, IsCommentAuthorOrModerator]


class ReportCreateView(generics.CreateAPIView):
    """POST /reports/"""
    serializer_class = ReportSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(reporter=self.request.user)


class AdminDashboardView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        challenges = Challenge.objects.select_related("author", "category", "space").prefetch_related("tags")
        solutions = Solution.objects.select_related("author", "challenge").order_by("-created_at")
        comments = Comment.objects.select_related("author", "challenge", "solution", "parent").order_by("-created_at")
        reports = Report.objects.select_related("reporter", "challenge", "solution", "comment").order_by("resolved", "-created_at")
        spaces = CommunitySpace.objects.select_related("creator").order_by("reviewed_at", "-created_at")
        return Response({
            "reports": AdminReportSerializer(reports, many=True).data,
            "challenges": ChallengeListSerializer(challenges, many=True, context={"request": request}).data,
            "solutions": SolutionListSerializer(solutions, many=True, context={"request": request}).data,
            "comments": CommentSerializer(comments, many=True).data,
            "spaces": [{"id": s.id, "name": s.name, "slug": s.slug, "kind": s.kind, "description": s.description, "location": s.location, "creator": s.creator.username, "is_approved": s.is_approved, "reviewed_at": s.reviewed_at, "rejection_reason": s.rejection_reason} for s in spaces],
        })


class AdminReportDetailView(RetrieveUpdateAPIView):
    permission_classes = [permissions.IsAdminUser]
    queryset = Report.objects.select_related("reporter", "challenge", "solution", "comment")
    serializer_class = AdminReportSerializer
