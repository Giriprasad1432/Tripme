"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Send,
  RefreshCw,
  BookmarkCheck,
  SlidersHorizontal,
  MapPin,
  Calendar,
  Users,
  Wallet,
  Route,
  Loader2,
  AlertCircle,
  MessageSquare,
  CheckCircle2,
  Hotel,
  Lightbulb,
  Utensils,
  Train,
  Download,
  Pencil,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils/money";
import { planToMarkdown, triggerFileDownload } from "@/lib/utils/export-itinerary";
import type { AIGeneratedPlan } from "@/types";

interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  plan?: AIGeneratedPlan | null;
  toolsUsed?: string[];
}

interface ConversationSummary {
  id: string;
  title: string;
  updatedAt: string;
  messages: Array<{
    id: string;
    role: string;
    content: string;
    metadata?: {
      plan?: AIGeneratedPlan | null;
      toolsUsed?: string[];
    } | null;
  }>;
}

const SUGGESTED_PROMPTS = [
  "Plan a 5-day trip to Kerala for 4 friends within ₹40,000. We love waterfalls, nature, adventure activities, and beautiful landscapes. Starting from Vizianagaram.",
  "Design a 6-day Ladakh mountain road trip for 2 travelers under ₹45,000 starting from Delhi.",
  "Create a 4-day relaxing South Goa coastal trip for 3 friends within ₹30,000 with beaches and heritage walks.",
  "Plan a 3-day cultural heritage trip to Jaipur & Amber Hills for a family of 4 under ₹35,000.",
];

export function AIPlannerClient({ initialPrompt }: { initialPrompt?: string }) {
  const router = useRouter();
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [activePlan, setActivePlan] = useState<AIGeneratedPlan | null>(null);
  const [isEditingPlan, setIsEditingPlan] = useState(false);

  const [promptInput, setPromptInput] = useState(initialPrompt || "");
  const [isPlanning, setIsPlanning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showRequirements, setShowRequirements] = useState(false);

  // Structured editable requirements
  const [startingLocation, setStartingLocation] = useState("");
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [durationDays, setDurationDays] = useState("");
  const [travelers, setTravelers] = useState("");
  const [budget, setBudget] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [transportMode, setTransportMode] = useState("");
  const [interests, setInterests] = useState("");
  const [accommodationStyle, setAccommodationStyle] = useState("");

  useEffect(() => {
    fetch("/api/ai/conversations")
      .then((res) => (res.ok ? res.json() : { conversations: [] }))
      .then((data) => setConversations(data.conversations ?? []))
      .catch(() => {});
  }, []);

  function loadConversation(conv: ConversationSummary) {
    setConversationId(conv.id);
    setIsEditingPlan(false);
    const mapped: ChatMessageItem[] = conv.messages
      .filter((m) => m.role === "user" || m.role === "assistant")
      .map((m) => ({
        id: m.id,
        role: m.role as "user" | "assistant",
        content: m.content,
        plan: m.metadata?.plan ?? null,
        toolsUsed: m.metadata?.toolsUsed ?? [],
      }));
    setMessages(mapped);

    const lastWithPlan = [...mapped].reverse().find((m) => m.plan);
    setActivePlan(lastWithPlan?.plan ?? null);
    setError(null);
  }

  async function handlePlanSubmit(overridePrompt?: string) {
    const text = (overridePrompt ?? promptInput).trim();
    if (!text) return;

    setError(null);
    setIsPlanning(true);
    setIsEditingPlan(false);
    const optimisticMsg: ChatMessageItem = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
    };
    setMessages((prev) => [...prev, optimisticMsg]);
    if (!overridePrompt) setPromptInput("");

    try {
      const endpoint = conversationId ? "/api/ai/chat" : "/api/ai/plan";
      const payload = conversationId
        ? { conversationId, message: text }
        : {
            prompt: text,
            ...(startingLocation ? { startingLocation } : {}),
            ...(destination ? { destination } : {}),
            ...(startDate ? { startDate } : {}),
            ...(durationDays ? { durationDays: Number(durationDays) } : {}),
            ...(travelers ? { travelers: Number(travelers) } : {}),
            ...(budget ? { budget: Number(budget) } : {}),
            currency,
            ...(transportMode ? { transportMode } : {}),
            ...(interests
              ? {
                  interests: interests
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                }
              : {}),
            ...(accommodationStyle ? { accommodationStyle } : {}),
          };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "AI planning failed. Please check your configuration.");
        return;
      }

      setConversationId(data.conversationId);
      const result = data.result;
      const assistantContent = result.needsClarification
        ? result.question
        : result.assistantSummary;
      const plan = result.needsClarification ? null : (result.plan as AIGeneratedPlan);

      setMessages((prev) => [
        ...prev,
        {
          id: data.messageId || `assistant-${Date.now()}`,
          role: "assistant",
          content: assistantContent,
          plan,
          toolsUsed: data.toolsUsed ?? [],
        },
      ]);

      if (plan) {
        setActivePlan(plan);
        setStartingLocation(plan.startingLocation);
        setDestination(plan.destination);
        setStartDate(plan.startDate);
        setDurationDays(String(plan.durationDays));
        setTravelers(String(plan.travelers));
        setBudget(String(plan.budget));
        setCurrency(plan.currency);
        setTransportMode(plan.transportMode);
      }

      fetch("/api/ai/conversations")
        .then((r) => (r.ok ? r.json() : { conversations: [] }))
        .then((d) => setConversations(d.conversations ?? []))
        .catch(() => {});
    } catch {
      setError("Network error communicating with TripMe AI.");
    } finally {
      setIsPlanning(false);
    }
  }

  async function handleRegenerate() {
    if (!conversationId) return;
    setError(null);
    setIsPlanning(true);
    setIsEditingPlan(false);

    try {
      const res = await fetch("/api/ai/regenerate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId,
          feedback: destination
            ? `Keep destination ${destination}, ${travelers || 2} travelers, budget ${budget || 30000} ${currency}.`
            : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not regenerate itinerary.");
        return;
      }

      const result = data.result;
      const plan = result.needsClarification ? null : (result.plan as AIGeneratedPlan);
      setMessages((prev) => [
        ...prev,
        {
          id: data.messageId || `assistant-${Date.now()}`,
          role: "assistant",
          content: result.needsClarification
            ? result.question
            : result.assistantSummary,
          plan,
          toolsUsed: data.toolsUsed ?? [],
        },
      ]);
      if (plan) setActivePlan(plan);
    } catch {
      setError("Network error while regenerating itinerary.");
    } finally {
      setIsPlanning(false);
    }
  }

  async function handleSavePlan() {
    if (!activePlan) return;
    setIsSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: activePlan.title,
          startingLocation: activePlan.startingLocation,
          destination: activePlan.destination,
          startDate: activePlan.startDate,
          endDate: activePlan.endDate,
          budget: activePlan.budget,
          currency: activePlan.currency,
          travelers: activePlan.travelers,
          transportMode: activePlan.transportMode,
          description: activePlan.overview,
          preferences: {
            interests: activePlan.interests,
            ...(accommodationStyle ? { accommodationStyle } : {}),
          },
          destinations: activePlan.destinations.map((d, i) => ({
            name: d.name,
            address: d.address,
            latitude: d.latitude,
            longitude: d.longitude,
            category: d.category,
            orderIndex: i,
            notes: d.notes,
          })),
          days: activePlan.days.map((day) => ({
            dayNumber: day.dayNumber,
            date: day.date,
            title: day.title,
            notes: day.notes,
            activities: day.activities.map((act, j) => ({
              title: act.title,
              description: act.description,
              type: act.type,
              startTime: act.startTime,
              duration: act.durationMinutes,
              estimatedCost: act.estimatedCost,
              orderIndex: j,
              destinationName: act.locationName,
            })),
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save trip.");
        return;
      }

      router.push(`/trips/${data.trip.id}`);
    } catch {
      setError("Network error while saving trip.");
    } finally {
      setIsSaving(false);
    }
  }

  function handleExportMarkdown() {
    if (!activePlan) return;
    const slug = activePlan.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    triggerFileDownload(
      planToMarkdown(activePlan),
      `${slug || "tripme-itinerary"}.md`,
      "text/markdown;charset=utf-8"
    );
  }

  function updateActivityInline(
    dayNumber: number,
    actIdx: number,
    patch: { title?: string; startTime?: string; estimatedCost?: number }
  ) {
    if (!activePlan) return;
    setActivePlan({
      ...activePlan,
      days: activePlan.days.map((day) =>
        day.dayNumber !== dayNumber
          ? day
          : {
              ...day,
              activities: day.activities.map((act, idx) =>
                idx === actIdx ? { ...act, ...patch } : act
              ),
            }
      ),
    });
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-ocean">
            <Sparkles className="h-3.5 w-3.5" />
            Intelligent Orchestrator
          </span>
          <h1 className="mt-1 font-heading text-3xl font-bold text-ink">
            AI Travel Planner
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Describe your trip naturally. TripMe verifies stops, computes road routes, and
            calculates per-person budgets before you save or export.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowRequirements((prev) => !prev)}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Trip Preferences
          </Button>
          {conversationId && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setConversationId(null);
                setMessages([]);
                setActivePlan(null);
                setIsEditingPlan(false);
                setError(null);
              }}
            >
              New Conversation
            </Button>
          )}
        </div>
      </div>

      {/* Requirements Drawer */}
      {showRequirements && (
        <Card className="border-ocean/25 bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Trip Requirements & Preferences</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1">
              <Label className="text-xs">Starting Location</Label>
              <Input
                value={startingLocation}
                onChange={(e) => setStartingLocation(e.target.value)}
                placeholder="e.g., Vizianagaram"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Destination</Label>
              <Input
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g., Kerala"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Start Date</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Duration (days)</Label>
              <Input
                type="number"
                min={1}
                max={30}
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                placeholder="5"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Travelers</Label>
              <Input
                type="number"
                min={1}
                max={50}
                value={travelers}
                onChange={(e) => setTravelers(e.target.value)}
                placeholder="4"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Total Budget ({currency})</Label>
              <Input
                type="number"
                min={0}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                placeholder="40000"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Transportation Preference</Label>
              <Input
                value={transportMode}
                onChange={(e) => setTransportMode(e.target.value)}
                placeholder="train, car, flight..."
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Accommodation Preference</Label>
              <Input
                value={accommodationStyle}
                onChange={(e) => setAccommodationStyle(e.target.value)}
                placeholder="homestays, boutique resorts, hostels"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Travel Interests</Label>
              <Input
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                placeholder="waterfalls, nature, local food"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-medium">{error}</p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Chat & History */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          <Card className="flex flex-1 flex-col overflow-hidden">
            <CardHeader className="border-b border-forest/10 pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <MessageSquare className="h-4 w-4 text-forest" />
                Planning Assistant
              </CardTitle>
            </CardHeader>

            <CardContent className="flex flex-1 flex-col justify-between p-4">
              <div className="max-h-[460px] space-y-4 overflow-y-auto pr-1">
                {messages.length === 0 ? (
                  <div className="space-y-4 py-2">
                    <p className="text-sm text-ink-muted">
                      Tell me where you want to go, who&apos;s traveling, and your budget.
                      Try one of these prompts:
                    </p>
                    <div className="space-y-2">
                      {SUGGESTED_PROMPTS.map((sample) => (
                        <button
                          key={sample}
                          type="button"
                          onClick={() => handlePlanSubmit(sample)}
                          disabled={isPlanning}
                          className="w-full rounded-xl border border-forest/10 bg-cream-50 p-3 text-left text-xs leading-relaxed text-ink transition-colors hover:border-forest/30 hover:bg-forest/5"
                        >
                          {sample}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        msg.role === "user" ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                          msg.role === "user"
                            ? "bg-forest text-white"
                            : "border border-forest/10 bg-cream-50 text-ink"
                        }`}
                      >
                        <p>{msg.content}</p>
                        {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-1 border-t border-forest/10 pt-2">
                            {Array.from(new Set(msg.toolsUsed)).map((tool) => (
                              <span
                                key={tool}
                                className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-forest"
                              >
                                <CheckCircle2 className="h-2.5 w-2.5 text-ocean" />
                                {tool}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}

                {isPlanning && (
                  <div className="flex items-center gap-3 rounded-2xl border border-ocean/20 bg-ocean/5 p-4 text-sm text-ocean-700">
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                    <div>
                      <p className="font-medium">TripMe AI is planning your journey...</p>
                      <p className="text-xs text-ink-muted">
                        Geocoding stops, calculating real road routes, and balancing your
                        budget.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handlePlanSubmit();
                }}
                className="mt-4 flex gap-2 border-t border-forest/10 pt-3"
              >
                <Input
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  placeholder="Describe your trip or ask for adjustments..."
                  disabled={isPlanning}
                />
                <Button type="submit" disabled={isPlanning || !promptInput.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </CardContent>
          </Card>

          {conversations.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Recent Planning Sessions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5">
                {conversations.slice(0, 5).map((conv) => (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => loadConversation(conv)}
                    className={`w-full truncate rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                      conv.id === conversationId
                        ? "bg-forest text-white"
                        : "bg-cream-50 text-ink-muted hover:bg-forest/5 hover:text-forest"
                    }`}
                  >
                    {conv.title}
                  </button>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: Structured Itinerary Preview */}
        <div className="lg:col-span-7">
          {!activePlan ? (
            <Card className="flex h-full min-h-[480px] flex-col items-center justify-center border-dashed border-forest/20 p-10 text-center">
              <Route className="h-12 w-12 text-ocean/70" />
              <h2 className="mt-4 font-heading text-xl font-semibold text-ink">
                Your AI itinerary preview appears here
              </h2>
              <p className="mt-2 max-w-md text-sm text-ink-muted">
                Once TripMe AI finishes verifying coordinates and route durations, you can
                edit activities inline, export as Markdown, or save directly to your
                trips.
              </p>
            </Card>
          ) : (
            <Card className="overflow-hidden">
              <CardHeader className="border-b border-forest/10 bg-forest text-white">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="flex-1">
                    <Badge className="mb-2 bg-sand text-ink">
                      {isEditingPlan ? "Editing Draft" : "Ready to Review & Save"}
                    </Badge>
                    {isEditingPlan ? (
                      <Input
                        value={activePlan.title}
                        onChange={(e) =>
                          setActivePlan({ ...activePlan, title: e.target.value })
                        }
                        className="mt-1 bg-white/95 font-heading text-lg font-bold text-ink"
                      />
                    ) : (
                      <CardTitle className="text-2xl text-white">
                        {activePlan.title}
                      </CardTitle>
                    )}
                    <p className="mt-1 text-xs text-cream/80">
                      {activePlan.startingLocation} → {activePlan.destination} •{" "}
                      {activePlan.startDate} to {activePlan.endDate}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
                      onClick={() => setIsEditingPlan((p) => !p)}
                    >
                      {isEditingPlan ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Done Editing
                        </>
                      ) : (
                        <>
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </>
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
                      onClick={handleExportMarkdown}
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
                      onClick={handleRegenerate}
                      disabled={isPlanning}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Regenerate
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={handleSavePlan}
                      disabled={isSaving}
                    >
                      {isSaving ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <BookmarkCheck className="h-3.5 w-3.5" />
                      )}
                      Save Trip
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-6 p-6">
                {isEditingPlan ? (
                  <Textarea
                    value={activePlan.overview}
                    onChange={(e) =>
                      setActivePlan({ ...activePlan, overview: e.target.value })
                    }
                    className="text-sm"
                  />
                ) : (
                  <p className="text-sm leading-relaxed text-ink-muted">
                    {activePlan.overview}
                  </p>
                )}

                {/* Key Stats */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl bg-cream p-3">
                    <p className="flex items-center gap-1 text-[11px] text-ink-subtle">
                      <Calendar className="h-3 w-3" /> Duration
                    </p>
                    <p className="mt-1 font-heading text-sm font-bold text-ink">
                      {activePlan.durationDays} Days
                    </p>
                  </div>
                  <div className="rounded-xl bg-cream p-3">
                    <p className="flex items-center gap-1 text-[11px] text-ink-subtle">
                      <Users className="h-3 w-3" /> Travelers
                    </p>
                    <p className="mt-1 font-heading text-sm font-bold text-ink">
                      {activePlan.travelers} People
                    </p>
                  </div>
                  <div className="rounded-xl bg-cream p-3">
                    <p className="flex items-center gap-1 text-[11px] text-ink-subtle">
                      <Wallet className="h-3 w-3" /> Per Person
                    </p>
                    <p className="mt-1 font-heading text-sm font-bold text-forest">
                      {formatCurrency(
                        activePlan.budgetBreakdown.perPerson,
                        activePlan.currency
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl bg-cream p-3">
                    <p className="flex items-center gap-1 text-[11px] text-ink-subtle">
                      <Route className="h-3 w-3" /> Route Distance
                    </p>
                    <p className="mt-1 font-heading text-sm font-bold text-ocean">
                      {activePlan.routeSummary
                        ? `${activePlan.routeSummary.totalDistanceKm} km`
                        : `${activePlan.destinations.length} stops`}
                    </p>
                  </div>
                </div>

                {/* Verified Stops */}
                <div>
                  <h3 className="font-heading text-sm font-semibold text-ink">
                    Verified Route Stops
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {activePlan.destinations.map((dest, idx) => (
                      <Badge key={`${dest.name}-${idx}`} variant="outline">
                        <MapPin className="h-3 w-3 text-forest" />
                        {idx + 1}. {dest.name}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Day-wise schedule */}
                <div className="space-y-3">
                  <h3 className="font-heading text-sm font-semibold text-ink">
                    Day-by-Day Itinerary
                  </h3>
                  {activePlan.days.map((day) => (
                    <div
                      key={day.dayNumber}
                      className="rounded-xl border border-forest/10 bg-cream-50 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="font-heading text-sm font-bold text-forest">
                          Day {day.dayNumber}: {day.title}
                        </h4>
                        <span className="text-xs text-ink-subtle">{day.date}</span>
                      </div>
                      <div className="mt-3 space-y-2">
                        {day.activities.map((act, idx) => (
                          <div
                            key={`${day.dayNumber}-${idx}`}
                            className="flex items-start justify-between gap-3 rounded-lg bg-white p-2.5 text-xs"
                          >
                            {isEditingPlan ? (
                              <div className="grid flex-1 gap-2 sm:grid-cols-3">
                                <Input
                                  value={act.startTime}
                                  onChange={(e) =>
                                    updateActivityInline(day.dayNumber, idx, {
                                      startTime: e.target.value,
                                    })
                                  }
                                  className="h-8 text-xs"
                                />
                                <Input
                                  value={act.title}
                                  onChange={(e) =>
                                    updateActivityInline(day.dayNumber, idx, {
                                      title: e.target.value,
                                    })
                                  }
                                  className="h-8 text-xs sm:col-span-2"
                                />
                              </div>
                            ) : (
                              <div>
                                <p className="font-semibold text-ink">
                                  {act.startTime} • {act.title}
                                </p>
                                <p className="mt-0.5 text-ink-muted">{act.description}</p>
                              </div>
                            )}
                            {isEditingPlan ? (
                              <Input
                                type="number"
                                min={0}
                                value={act.estimatedCost}
                                onChange={(e) =>
                                  updateActivityInline(day.dayNumber, idx, {
                                    estimatedCost: Number(e.target.value) || 0,
                                  })
                                }
                                className="h-8 w-24 shrink-0 text-xs"
                              />
                            ) : (
                              <span className="shrink-0 font-medium text-forest">
                                {formatCurrency(act.estimatedCost, activePlan.currency)}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Budget & Stays */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-forest/10 p-4">
                    <h4 className="flex items-center gap-1.5 font-heading text-sm font-semibold text-ink">
                      <Wallet className="h-4 w-4 text-forest" />
                      Budget Estimate (
                      {formatCurrency(
                        activePlan.budgetBreakdown.totalEstimated,
                        activePlan.currency
                      )}
                      )
                    </h4>
                    <dl className="mt-3 space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <dt className="text-ink-muted">Transport</dt>
                        <dd className="font-medium">
                          {formatCurrency(
                            activePlan.budgetBreakdown.transport,
                            activePlan.currency
                          )}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-ink-muted">Accommodation</dt>
                        <dd className="font-medium">
                          {formatCurrency(
                            activePlan.budgetBreakdown.accommodation,
                            activePlan.currency
                          )}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-ink-muted">Food & Dining</dt>
                        <dd className="font-medium">
                          {formatCurrency(
                            activePlan.budgetBreakdown.food,
                            activePlan.currency
                          )}
                        </dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="text-ink-muted">Activities</dt>
                        <dd className="font-medium">
                          {formatCurrency(
                            activePlan.budgetBreakdown.activities,
                            activePlan.currency
                          )}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="rounded-xl border border-forest/10 p-4">
                    <h4 className="flex items-center gap-1.5 font-heading text-sm font-semibold text-ink">
                      <Hotel className="h-4 w-4 text-ocean" />
                      Accommodation Suggestions
                    </h4>
                    <ul className="mt-3 space-y-2 text-xs">
                      {activePlan.accommodationSuggestions.map((stay, idx) => (
                        <li key={idx} className="rounded-lg bg-cream-50 p-2">
                          <p className="font-semibold text-ink">{stay.name}</p>
                          <p className="text-ink-muted">
                            {stay.area} • {stay.priceRangePerNight}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Food & Transportation Recommendations */}
                {(activePlan.foodRecommendations?.length ||
                  activePlan.transportationSuggestions?.length) ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {activePlan.foodRecommendations &&
                      activePlan.foodRecommendations.length > 0 && (
                        <div className="rounded-xl border border-forest/10 p-4">
                          <h4 className="flex items-center gap-1.5 font-heading text-sm font-semibold text-ink">
                            <Utensils className="h-4 w-4 text-sand-700" />
                            Food Recommendations
                          </h4>
                          <ul className="mt-3 space-y-2 text-xs">
                            {activePlan.foodRecommendations.map((f, idx) => (
                              <li key={idx} className="rounded-lg bg-cream-50 p-2">
                                <p className="font-semibold text-ink">{f.name}</p>
                                <p className="text-ink-muted">
                                  {f.area} • {f.specialty}
                                </p>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                    {activePlan.transportationSuggestions &&
                      activePlan.transportationSuggestions.length > 0 && (
                        <div className="rounded-xl border border-forest/10 p-4">
                          <h4 className="flex items-center gap-1.5 font-heading text-sm font-semibold text-ink">
                            <Train className="h-4 w-4 text-forest" />
                            Transportation Suggestions
                          </h4>
                          <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs text-ink-muted">
                            {activePlan.transportationSuggestions.map((t, idx) => (
                              <li key={idx}>{t}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                  </div>
                ) : null}

                {activePlan.travelTips.length > 0 && (
                  <div className="rounded-xl bg-sand/15 p-4 text-xs">
                    <p className="flex items-center gap-1.5 font-heading text-sm font-semibold text-ink">
                      <Lightbulb className="h-4 w-4 text-sand-700" />
                      Travel Tips
                    </p>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-ink-muted">
                      {activePlan.travelTips.map((tip, i) => (
                        <li key={i}>{tip}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
