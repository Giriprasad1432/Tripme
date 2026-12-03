"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { UserPlus, Mail, Trash2, Shield, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { TripRole } from "@/types";

export interface TripMemberView {
  id: string;
  userId: string;
  role: TripRole;
  user: {
    id: string;
    name: string | null;
    email: string;
    avatar: string | null;
  };
}

export interface TripInvitationView {
  id: string;
  email: string;
  role: TripRole;
  status: string;
  createdAt: string;
}

export function TripTravelersPanel({
  tripId,
  members,
  invitations,
  userRole,
}: {
  tripId: string;
  members: TripMemberView[];
  invitations: TripInvitationView[];
  userRole: TripRole;
}) {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"EDITOR" | "VIEWER">("EDITOR");
  const [feedback, setFeedback] = useState<{ type: "error" | "ok"; text: string } | null>(
    null
  );

  const canInvite = userRole === "OWNER" || userRole === "EDITOR";
  const isOwner = userRole === "OWNER";

  const inviteMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tripId, email, role: inviteRole }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to send invitation");
      return json;
    },
    onSuccess: () => {
      setFeedback({
        type: "ok",
        text: `Invitation sent to ${email}. They can accept it from Group Trips once signed in.`,
      });
      setEmail("");
      queryClient.invalidateQueries({ queryKey: ["trip", tripId] });
    },
    onError: (err: Error) => {
      setFeedback({ type: "error", text: err.message });
    },
  });

  const roleMutation = useMutation({
    mutationFn: async ({ memberId, role }: { memberId: string; role: "EDITOR" | "VIEWER" }) => {
      const res = await fetch(`/api/trips/${tripId}/members/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update role");
      return json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trip", tripId] });
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (memberId: string) => {
      const res = await fetch(`/api/trips/${tripId}/members/${memberId}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to remove member");
      return json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trip", tripId] });
    },
  });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Shield className="h-4 w-4 text-forest" />
            Trip Crew ({members.length})
          </CardTitle>
          <CardDescription>
            Owners manage permissions. Editors can add stops, activities, and expenses.
            Viewers have read-only access.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {members.map((m) => {
            const initials = (m.user.name || m.user.email)
              .slice(0, 2)
              .toUpperCase();
            return (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-cream p-3.5"
              >
                <div className="flex items-center gap-3">
                  <Avatar className="h-9 w-9">
                    {m.user.avatar && <AvatarImage src={m.user.avatar} alt="" />}
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {m.user.name || "Traveler"}
                    </p>
                    <p className="text-xs text-ink-subtle">{m.user.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {m.role === "OWNER" || !isOwner ? (
                    <Badge variant={m.role === "OWNER" ? "default" : "ocean"}>
                      {m.role}
                    </Badge>
                  ) : (
                    <>
                      <select
                        value={m.role}
                        onChange={(e) =>
                          roleMutation.mutate({
                            memberId: m.id,
                            role: e.target.value as "EDITOR" | "VIEWER",
                          })
                        }
                        aria-label={`Change role for ${m.user.email}`}
                        className="h-8 rounded-lg border border-forest/15 bg-white px-2 text-xs font-medium text-ink"
                      >
                        <option value="EDITOR">EDITOR</option>
                        <option value="VIEWER">VIEWER</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => removeMutation.mutate(m.id)}
                        aria-label="Remove member"
                        className="rounded-lg p-1.5 text-ink-muted hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <UserPlus className="h-4 w-4 text-ocean" />
            Invite Friends
          </CardTitle>
          <CardDescription>
            Collaborate on itinerary stops, routes, and shared expenses together.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {feedback && (
            <div
              className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                feedback.type === "error"
                  ? "border-destructive/30 bg-destructive/10 text-destructive"
                  : "border-forest/20 bg-forest/5 text-forest"
              }`}
            >
              {feedback.type === "error" ? (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {canInvite ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setFeedback(null);
                inviteMutation.mutate();
              }}
              className="space-y-3"
            >
              <div className="space-y-1.5">
                <Label>Friend&apos;s Email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="friend@example.com"
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Permission Role</Label>
                <select
                  value={inviteRole}
                  onChange={(e) =>
                    setInviteRole(e.target.value as "EDITOR" | "VIEWER")
                  }
                  className="flex h-10 w-full rounded-xl border border-forest/15 bg-white px-3 text-sm text-ink"
                >
                  <option value="EDITOR">Editor (can edit stops, activities & expenses)</option>
                  <option value="VIEWER">Viewer (read-only access)</option>
                </select>
              </div>

              <Button type="submit" disabled={inviteMutation.isPending} className="w-full">
                {inviteMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending Invitation...
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    Send Invite
                  </>
                )}
              </Button>
            </form>
          ) : (
            <p className="text-xs text-ink-muted">
              Only trip Owners and Editors can send new invitations.
            </p>
          )}

          {invitations.length > 0 && (
            <div className="border-t border-forest/10 pt-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
                Pending Invitations ({invitations.length})
              </h4>
              <div className="mt-2 space-y-2">
                {invitations.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between rounded-lg bg-cream-50 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-ink">{inv.email}</span>
                    <Badge variant="sand">{inv.role} • Pending</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
