"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Sparkles, MapPin, Calendar, Users, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TRIPME_EASE } from "@/components/ui/motion";

const QUICK_DESTINATIONS = [
  "Kerala Waterfalls & Backwaters",
  "Ladakh Mountain Loop",
  "South Goa Coastal Escape",
  "Manali & Solang Valley",
];

const QUICK_DURATIONS = ["3 days", "5 days", "7 days"];

export function HeroPromptBar() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [selectedDest, setSelectedDest] = useState("");
  const [selectedDuration, setSelectedDuration] = useState("5 days");
  const [travelers, setTravelers] = useState("4");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parts: string[] = [];
    if (prompt.trim()) {
      parts.push(prompt.trim());
    } else {
      const dest = selectedDest || "Kerala Waterfalls & Backwaters";
      parts.push(
        `Plan a ${selectedDuration} trip to ${dest} for ${travelers} travelers with a balanced itinerary and budget breakdown.`
      );
    }
    if (
      prompt.trim() &&
      selectedDest &&
      !prompt.toLowerCase().includes(selectedDest.toLowerCase())
    ) {
      parts.push(`Destination focus: ${selectedDest}.`);
    }
    const query = encodeURIComponent(parts.join(" "));
    router.push(`/ai-planner?prompt=${query}`);
  }

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, delay: 0.35, ease: TRIPME_EASE }}
      className="mx-auto mt-9 w-full max-w-4xl rounded-3xl border border-white/25 bg-white/90 p-3.5 shadow-elevated backdrop-blur-xl"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-1 items-start gap-3 px-2.5 pt-1 sm:items-center sm:pt-0">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-ocean sm:mt-0" />
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder='Describe your trip: "5-day Kerala escape for 4 friends under ₹40,000 from Vizianagaram"'
            aria-label="Describe your dream trip"
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none sm:text-base"
          />
        </div>
        <Button
          type="submit"
          size="lg"
          className="group shrink-0 rounded-2xl px-7 shadow-soft"
        >
          Plan My Trip
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-forest/10 px-2.5 pt-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 font-medium text-ink-muted">
            <MapPin className="h-3.5 w-3.5 text-forest" />
            Destination:
          </span>
          {QUICK_DESTINATIONS.map((dest) => (
            <button
              key={dest}
              type="button"
              onClick={() => {
                const next = dest === selectedDest ? "" : dest;
                setSelectedDest(next);
                if (!prompt && next) {
                  setPrompt(
                    `Plan a ${selectedDuration} trip to ${next} for ${travelers} friends within ₹40,000`
                  );
                }
              }}
              className={`rounded-full px-3 py-1 font-medium transition-all ${
                selectedDest === dest
                  ? "bg-forest text-white shadow-sm"
                  : "bg-cream text-ink-muted hover:bg-forest/10 hover:text-forest"
              }`}
            >
              {dest.split(" ")[0]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 font-medium text-ink-muted">
            <Calendar className="h-3.5 w-3.5 text-ocean" />
            Stay:
          </span>
          {QUICK_DURATIONS.map((dur) => (
            <button
              key={dur}
              type="button"
              onClick={() => setSelectedDuration(dur)}
              className={`rounded-full px-2.5 py-1 font-medium transition-all ${
                selectedDuration === dur
                  ? "bg-ocean text-white"
                  : "bg-cream text-ink-muted hover:bg-ocean/10 hover:text-ocean"
              }`}
            >
              {dur}
            </button>
          ))}

          <label className="ml-1 inline-flex items-center gap-1 font-medium text-ink-muted">
            <Users className="h-3.5 w-3.5 text-sand-700" />
            <select
              value={travelers}
              onChange={(e) => setTravelers(e.target.value)}
              aria-label="Travelers"
              className="rounded-full bg-cream px-2.5 py-1 text-xs font-medium text-ink focus:outline-none"
            >
              <option value="1">1 Traveler</option>
              <option value="2">2 Travelers</option>
              <option value="4">4 Travelers</option>
              <option value="6">6+ Group</option>
            </select>
          </label>
        </div>
      </div>
    </motion.form>
  );
}
