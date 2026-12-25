"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  MapPin,
  Clock,
  Wallet,
  Route,
  Utensils,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Reveal, TRIPME_EASE } from "@/components/ui/motion";

const SHOWCASE_SCENARIOS = [
  {
    id: "kerala",
    label: "Kerala Waterfalls & Backwaters",
    prompt:
      "Plan a 5-day trip to Kerala for 4 friends within ₹40,000 starting from Vizianagaram.",
    routeDistance: "412 km verified route",
    perPerson: "₹10,000 / person",
    highlights: ["Athirappilly Falls", "Munnar Tea Ridges", "Alleppey Houseboat"],
    days: [
      {
        day: "Day 1",
        title: "Kochi Arrival → Athirappilly Cascades",
        items: [
          "09:30 AM • Scenic drive past Periyar forest edge",
          "01:00 PM • Traditional Kerala Sadya lunch",
          "03:30 PM • Athirappilly & Vazhachal Waterfalls trail",
        ],
      },
      {
        day: "Day 2",
        title: "Munnar Misty Plantations & Peaks",
        items: [
          "08:00 AM • Eravikulam National Park ridge walk",
          "12:30 PM • Spice-infused estate lunch in Chithirapuram",
          "04:00 PM • Top Station golden-hour viewpoint",
        ],
      },
      {
        day: "Day 3",
        title: "Alleppey Backwater Sunset Cruise",
        items: [
          "10:00 AM • Drive down Western Ghats to Alappuzha",
          "01:30 PM • Backwater canoe & village canal glide",
          "07:00 PM • Fresh coastal dinner by Vembanad Lake",
        ],
      },
    ],
  },
  {
    id: "ladakh",
    label: "Ladakh High-Altitude Loop",
    prompt:
      "Design a 6-day Ladakh mountain road trip for 2 travelers under ₹45,000 starting from Delhi.",
    routeDistance: "528 km alpine passes",
    perPerson: "₹22,500 / person",
    highlights: ["Leh Old Town", "Nubra Sand Dunes", "Pangong Tso Shore"],
    days: [
      {
        day: "Day 1",
        title: "Leh Acclimatization & Shanti Stupa",
        items: [
          "10:00 AM • Gentle rest & Leh heritage bazaar walk",
          "01:30 PM • Hot thukpa & apricot tea in Old Town",
          "05:00 PM • Shanti Stupa sunset panorama",
        ],
      },
      {
        day: "Day 2",
        title: "Khardung La → Nubra Valley",
        items: [
          "07:30 AM • Cross Khardung La mountain pass",
          "01:00 PM • Diskit Monastery & Valley overlook",
          "04:30 PM • Hunder silver sand dunes dusk walk",
        ],
      },
      {
        day: "Day 3",
        title: "Shyok River Trail → Pangong Lake",
        items: [
          "08:30 AM • Scenic Shyok canyon drive",
          "02:00 PM • Turquoise Pangong Tso shoreline walk",
          "08:00 PM • Stargazing & warm Himalayan stew",
        ],
      },
    ],
  },
];

export function AIShowcaseSection() {
  const [activeId, setActiveId] = useState(SHOWCASE_SCENARIOS[0].id);
  const scenario =
    SHOWCASE_SCENARIOS.find((s) => s.id === activeId) ?? SHOWCASE_SCENARIOS[0];

  return (
    <section id="ai-showcase" className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
      <div className="grid items-center gap-12 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ocean/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-ocean">
            <Sparkles className="h-3.5 w-3.5" />
            AI Travel Architect
          </span>
          <h2 className="mt-4 font-heading text-3xl font-bold text-ink sm:text-4xl">
            From a single sentence to a{" "}
            <span className="font-serif font-normal italic text-forest">
              verified route plan.
            </span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
            TripMe AI does not guess coordinates or fabricate road times. Our
            orchestrator calls geocoding, route calculation, and decimal budget tools to
            deliver structured itineraries you can edit, export, and share.
          </p>

          <div className="mt-6 space-y-2.5">
            {[
              "Verified OpenStreetMap coordinates & driving routes",
              "Food, stay, and attraction recommendations tuned to budget",
              "Inline editing, regeneration, and Markdown/JSON export",
            ].map((point) => (
              <div key={point} className="flex items-center gap-2.5 text-sm text-ink">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-forest" />
                <span>{point}</span>
              </div>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap gap-2">
            {SHOWCASE_SCENARIOS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                  item.id === activeId
                    ? "bg-forest text-white shadow-sm"
                    : "border border-forest/15 bg-white text-ink-muted hover:border-forest/35 hover:text-forest"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </Reveal>

        <Reveal delay={0.12} className="lg:col-span-7">
          <div className="overflow-hidden rounded-3xl border border-forest/15 bg-white shadow-elevated">
            <div className="border-b border-forest/10 bg-forest px-6 py-4 text-white">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-cream/85">
                  <Sparkles className="h-3.5 w-3.5 text-sand" />
                  <span>Prompt: &ldquo;{scenario.prompt}&rdquo;</span>
                </div>
                <Badge className="bg-sand text-ink">Structured JSON</Badge>
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={scenario.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: TRIPME_EASE }}
                className="space-y-5 p-6"
              >
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl bg-cream p-3">
                    <p className="flex items-center gap-1 text-[11px] text-ink-subtle">
                      <Route className="h-3 w-3 text-forest" /> Route
                    </p>
                    <p className="mt-1 font-heading text-xs font-bold text-ink sm:text-sm">
                      {scenario.routeDistance}
                    </p>
                  </div>
                  <div className="rounded-xl bg-cream p-3">
                    <p className="flex items-center gap-1 text-[11px] text-ink-subtle">
                      <Wallet className="h-3 w-3 text-ocean" /> Budget
                    </p>
                    <p className="mt-1 font-heading text-xs font-bold text-forest sm:text-sm">
                      {scenario.perPerson}
                    </p>
                  </div>
                  <div className="rounded-xl bg-cream p-3">
                    <p className="flex items-center gap-1 text-[11px] text-ink-subtle">
                      <Utensils className="h-3 w-3 text-sand-700" /> Curated
                    </p>
                    <p className="mt-1 font-heading text-xs font-bold text-ink sm:text-sm">
                      Food & Stays
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {scenario.highlights.map((stop, idx) => (
                    <Badge key={stop} variant="outline">
                      <MapPin className="h-3 w-3 text-forest" />
                      {idx + 1}. {stop}
                    </Badge>
                  ))}
                </div>

                <div className="space-y-3">
                  {scenario.days.map((d) => (
                    <div
                      key={d.day}
                      className="rounded-2xl border border-forest/10 bg-cream-50 p-4"
                    >
                      <p className="font-heading text-sm font-bold text-forest">
                        {d.day} — {d.title}
                      </p>
                      <ul className="mt-2 space-y-1.5 text-xs text-ink-muted">
                        {d.items.map((item) => (
                          <li key={item} className="flex items-center gap-1.5">
                            <Clock className="h-3 w-3 shrink-0 text-ocean" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-forest/10 pt-4">
                  <span className="text-xs text-ink-subtle">
                    Review, customize stops, and save to your dashboard
                  </span>
                  <Button asChild size="sm" className="group">
                    <Link
                      href={`/ai-planner?prompt=${encodeURIComponent(scenario.prompt)}`}
                    >
                      Customize in AI Planner
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </Button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
