"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, MapPin, Calendar, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const QUICK_DESTINATIONS = [
  "Kerala Waterfalls & Backwaters",
  "Ladakh Mountain Road Trip",
  "South Goa Coastal Escape",
  "Manali & Solang Valley",
];

const QUICK_DURATIONS = ["3 days", "5 days", "7 days"];

export function HeroPromptBar() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [selectedDest, setSelectedDest] = useState("");
  const [selectedDuration, setSelectedDuration] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parts: string[] = [];
    if (prompt.trim()) {
      parts.push(prompt.trim());
    } else {
      const dest = selectedDest || "Kerala";
      const dur = selectedDuration || "5 days";
      parts.push(`Plan a ${dur} trip to ${dest} with a balanced itinerary and budget breakdown.`);
    }
    if (prompt.trim() && selectedDest && !prompt.toLowerCase().includes(selectedDest.toLowerCase())) {
      parts.push(`Destination focus: ${selectedDest}.`);
    }
    if (prompt.trim() && selectedDuration && !prompt.toLowerCase().includes(selectedDuration)) {
      parts.push(`Duration: ${selectedDuration}.`);
    }
    const query = encodeURIComponent(parts.join(" "));
    router.push(`/ai-planner?prompt=${query}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto mt-8 w-full max-w-3xl rounded-2xl border border-white/25 bg-white/95 p-3 shadow-elevated backdrop-blur-md"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-start gap-3 px-2 pt-1 sm:items-center sm:pt-0">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-ocean sm:mt-0" />
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder='Try: "5-day trip to Kerala for 4 friends under ₹40,000 from Vizianagaram"'
            aria-label="Describe your dream trip"
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none sm:text-base"
          />
        </div>
        <Button type="submit" size="lg" className="shrink-0 rounded-xl px-6">
          Plan My Trip
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-forest/10 px-2 pt-2.5 text-xs">
        <span className="inline-flex items-center gap-1 font-medium text-ink-muted">
          <MapPin className="h-3.5 w-3.5 text-forest" />
          Shortcuts:
        </span>
        {QUICK_DESTINATIONS.map((dest) => (
          <button
            key={dest}
            type="button"
            onClick={() => {
              setSelectedDest(dest === selectedDest ? "" : dest);
              if (!prompt) {
                setPrompt(`Plan a ${selectedDuration || "5-day"} trip to ${dest} for 4 friends within ₹40,000`);
              }
            }}
            className={`rounded-full px-2.5 py-1 transition-colors ${
              selectedDest === dest
                ? "bg-forest text-white"
                : "bg-cream text-ink-muted hover:bg-forest/10 hover:text-forest"
            }`}
          >
            {dest.split(" ")[0]}
          </button>
        ))}

        <span className="ml-1 inline-flex items-center gap-1 font-medium text-ink-muted">
          <Calendar className="h-3.5 w-3.5 text-ocean" />
          Dates:
        </span>
        {QUICK_DURATIONS.map((dur) => (
          <button
            key={dur}
            type="button"
            onClick={() => setSelectedDuration(dur === selectedDuration ? "" : dur)}
            className={`rounded-full px-2.5 py-1 transition-colors ${
              selectedDuration === dur
                ? "bg-ocean text-white"
                : "bg-cream text-ink-muted hover:bg-ocean/10 hover:text-ocean"
            }`}
          >
            {dur}
          </button>
        ))}
      </div>
    </form>
  );
}
