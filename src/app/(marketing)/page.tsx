import Image from "next/image";
import Link from "next/link";
import {
  Compass,
  Map,
  Sparkles,
  Wallet,
  Users,
  ArrowRight,
  CheckCircle2,
  Route,
  Quote,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { HeroPromptBar } from "@/components/landing/hero-prompt-bar";
import { EXPLORE_DESTINATIONS } from "@/features/destinations/catalog";
import { formatCurrency } from "@/lib/utils/money";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Describe your trip",
    description:
      "Share your starting city, travel style, group size, dates, and target budget in plain natural language.",
  },
  {
    step: "02",
    title: "Let AI plan it",
    description:
      "Our orchestrator verifies coordinates, calculates real driving routes, and crafts a balanced day-by-day itinerary.",
  },
  {
    step: "03",
    title: "Customize your journey",
    description:
      "Reorder stops on the interactive map, swap activities, adjust budgets, and invite friends to collaborate.",
  },
  {
    step: "04",
    title: "Travel with confidence",
    description:
      "Keep schedules, route durations, and shared group expenses organized in one calm workspace.",
  },
];

const FEATURES = [
  {
    icon: Sparkles,
    title: "AI Travel Planning",
    description:
      "Tool-grounded itinerary generation that pairs verified places and real route timings with your exact budget.",
  },
  {
    icon: Map,
    title: "Interactive Route Maps",
    description:
      "Visualize every stop, polyline, and driving duration with OpenStreetMap and OpenRouteService routing.",
  },
  {
    icon: Wallet,
    title: "Smart Budgeting",
    description:
      "Track transport, stays, food, and activities with decimal-accurate per-person expense breakdowns.",
  },
  {
    icon: Users,
    title: "Group Travel",
    description:
      "Invite companions with Owner, Editor, or Viewer roles to co-edit itineraries and split costs smoothly.",
  },
  {
    icon: Compass,
    title: "Destination Discovery",
    description:
      "Browse curated mountain passes, coastal escapes, heritage trails, and hidden waterfalls filtered by budget.",
  },
  {
    icon: Route,
    title: "Three-Panel Workspace",
    description:
      "Inspired by Furkot's road-trip clarity: your timeline, live map, and AI assistant synchronized side by side.",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "We planned a 5-day Kerala road trip for four from Vizianagaram in ten minutes. The route times and per-person split kept everyone aligned.",
    author: "Ananya Rao",
    trip: "Kerala Backwaters & Munnar, 4 Travelers",
  },
  {
    quote:
      "Having the map update instantly whenever we reordered stops felt effortless. Way calmer than juggling five spreadsheets.",
    author: "Rohan Deshmukh",
    trip: "Ladakh High-Altitude Loop, 6 Days",
  },
  {
    quote:
      "My friends could view and suggest food stops in South Goa while I managed the shared budget. Every rupee stayed transparent.",
    author: "Meera Nair",
    trip: "South Goa Coastal Escape, 3 Travelers",
  },
];

export default function LandingPage() {
  const popularDestinations = EXPLORE_DESTINATIONS.slice(0, 6);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <Image
            src="/images/hero-landscape.jpg"
            alt="Scenic mountain pass road overlooking green valleys and alpine lake at golden hour"
            fill
            priority
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-forest-900/65 via-forest-900/50 to-forest-900/75" />
        </div>

        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32 lg:px-8 lg:py-36">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-medium tracking-wide text-cream backdrop-blur-sm">
              Your Journey. Your Budget. Your Adventure.
            </span>
            <h1 className="mt-6 font-heading text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
              The world is waiting.{" "}
              <span className="font-serif font-normal italic text-sand-200">
                Let&apos;s plan your journey.
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-cream/90 sm:text-lg">
              Describe your dream trip in plain language. TripMe blends intelligent AI
              planning with verified route maps, smart budgeting, and group collaboration.
            </p>
          </div>

          <HeroPromptBar />

          <div className="mx-auto mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-cream/85">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-sand" />
              Verified OpenStreetMap coordinates
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-sand" />
              Real driving distances & times
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-sand" />
              Per-person INR & multi-currency budgets
            </span>
          </div>
        </div>
      </section>

      {/* Popular Destinations */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ocean">
              Curated Escapes
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold text-ink sm:text-4xl">
              Popular destinations
            </h2>
            <p className="mt-2 max-w-xl text-sm text-ink-muted sm:text-base">
              Start from a proven route or customize any region with TripMe AI.
            </p>
          </div>
          <Button variant="outline" asChild>
            <Link href="/explore">
              Explore all destinations
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {popularDestinations.map((dest) => (
            <article
              key={dest.id}
              className="group overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevated"
            >
              <div className="relative aspect-[4/3] overflow-hidden">
                <Image
                  src={dest.imageUrl}
                  alt={`${dest.name}, ${dest.location}`}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />
                <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-medium capitalize text-forest backdrop-blur-sm">
                  {dest.category}
                </span>
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                  <div>
                    <p className="text-xs font-medium text-cream/85">{dest.location}</p>
                    <h3 className="font-heading text-xl font-bold text-white">
                      {dest.name}
                    </h3>
                  </div>
                  <span className="rounded-lg bg-ink/60 px-2.5 py-1 text-xs font-medium text-sand-200 backdrop-blur-sm">
                    ~{formatCurrency(dest.estimatedBudgetInr, "INR")}
                  </span>
                </div>
              </div>
              <div className="p-5">
                <p className="line-clamp-2 text-sm leading-relaxed text-ink-muted">
                  {dest.description}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-forest/10 pt-4">
                  <span className="text-xs font-medium text-ink-subtle">
                    {dest.recommendedDays} days recommended
                  </span>
                  <Link
                    href={`/explore?highlight=${dest.id}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest transition-colors hover:text-ocean"
                  >
                    Explore
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* How TripMe Works */}
      <section id="how-it-works" className="border-y border-forest/10 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ocean">
              Workflow
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold text-ink sm:text-4xl">
              How TripMe works
            </h2>
            <p className="mt-3 text-sm text-ink-muted sm:text-base">
              From a single natural-language idea to a collaborative, map-synced travel plan.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-forest/10 bg-cream-50 p-6 transition-colors hover:border-forest/25"
              >
                <span className="font-serif text-3xl italic text-sand-600">
                  {item.step}
                </span>
                <h3 className="mt-4 font-heading text-lg font-semibold text-ink">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ocean">
            Built for Real Trips
          </p>
          <h2 className="mt-2 font-heading text-3xl font-bold text-ink sm:text-4xl">
            Everything your travel group needs
          </h2>
          <p className="mt-3 text-sm text-ink-muted sm:text-base">
            Thoughtful planning tools without spreadsheet fatigue or noisy clutter.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="rounded-2xl border border-forest/10 bg-white p-6 shadow-soft"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest/10 text-forest">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-heading text-lg font-semibold text-ink">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Testimonials */}
      <section className="border-t border-forest/10 bg-cream-200/50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ocean">
              Traveler Stories
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold text-ink sm:text-4xl">
              Loved by road-trippers & friend groups
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((item) => (
              <blockquote
                key={item.author}
                className="flex flex-col justify-between rounded-2xl border border-forest/10 bg-white p-6 shadow-soft"
              >
                <div>
                  <Quote className="h-6 w-6 text-sand-500" />
                  <p className="mt-4 text-sm leading-relaxed text-ink">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                </div>
                <footer className="mt-6 border-t border-forest/10 pt-4">
                  <p className="font-heading text-sm font-semibold text-ink">
                    {item.author}
                  </p>
                  <p className="text-xs text-ink-muted">{item.trip}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl bg-forest px-6 py-14 text-center text-white shadow-elevated sm:px-12 sm:py-16">
          <h2 className="font-heading text-3xl font-bold text-white sm:text-4xl">
            Ready to map your next adventure?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-cream/85 sm:text-base">
            Start with an AI prompt, refine stops on a live route map, and keep every
            traveler&apos;s budget crystal clear.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Button variant="secondary" size="lg" asChild>
              <Link href="/ai-planner">
                Launch AI Planner
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
              asChild
            >
              <Link href="/signup">Create Free Account</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
