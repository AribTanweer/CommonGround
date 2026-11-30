import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


def preserve_accepted_space_invitations(apps, schema_editor):
    SpaceInvitation = apps.get_model("challenges", "SpaceInvitation")
    SpaceInvitation.objects.filter(accepted_at__isnull=False).update(status="accepted", responded_at=models.F("accepted_at"))


class Migration(migrations.Migration):
    dependencies = [
        ("challenges", "0003_communityspace_challenge_space_spacemembership_and_more"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name="spaceinvitation",
            name="status",
            field=models.CharField(choices=[("pending", "Pending"), ("accepted", "Accepted"), ("declined", "Declined")], default="pending", max_length=12),
        ),
        migrations.AddField(
            model_name="spaceinvitation",
            name="responded_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.RunPython(preserve_accepted_space_invitations, migrations.RunPython.noop),
        migrations.CreateModel(
            name="ChallengeInvitation",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("status", models.CharField(choices=[("pending", "Pending"), ("accepted", "Accepted"), ("declined", "Declined")], default="pending", max_length=12)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("responded_at", models.DateTimeField(blank=True, null=True)),
                ("challenge", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="invitations", to="challenges.challenge")),
                ("invited_by", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="sent_challenge_invitations", to=settings.AUTH_USER_MODEL)),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="challenge_invitations", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ["-created_at"]},
        ),
        migrations.AddConstraint(
            model_name="challengeinvitation",
            constraint=models.UniqueConstraint(fields=("challenge", "user"), name="unique_challenge_invitation"),
        ),
    ]
