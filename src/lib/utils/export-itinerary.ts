import type { AIGeneratedPlan } from "@/types";
import { formatCurrency } from "@/lib/utils/money";

export function planToMarkdown(plan: AIGeneratedPlan): string {
  const lines: string[] = [
    `# ${plan.title}`,
    "",
    `**Route:** ${plan.startingLocation} → ${plan.destination}`,
    `**Dates:** ${plan.startDate} to ${plan.endDate} (${plan.durationDays} days)`,
    `**Travelers:** ${plan.travelers} • **Transport:** ${plan.transportMode}`,
    `**Target Budget:** ${formatCurrency(plan.budget, plan.currency)} (${formatCurrency(
      plan.budgetBreakdown.perPerson,
      plan.currency
    )} / person)`,
    "",
    `## Overview`,
    plan.overview,
    "",
    `## Verified Route Stops`,
    ...plan.destinations.map(
      (d, idx) =>
        `${idx + 1}. **${d.name}** (${d.category}) — ${d.address} (${d.latitude.toFixed(
          4
        )}, ${d.longitude.toFixed(4)})`
    ),
    "",
    `## Day-by-Day Itinerary`,
  ];

  for (const day of plan.days) {
    lines.push("", `### Day ${day.dayNumber}: ${day.title} (${day.date})`);
    if (day.notes) lines.push(`> ${day.notes}`);
    for (const act of day.activities) {
      lines.push(
        `- **${act.startTime} — ${act.title}** (${act.type}, ${
          act.durationMinutes
        } min, est. ${formatCurrency(act.estimatedCost, plan.currency)}): ${
          act.description
        }`
      );
    }
  }

  lines.push(
    "",
    `## Budget Breakdown`,
    `- Transport: ${formatCurrency(plan.budgetBreakdown.transport, plan.currency)}`,
    `- Accommodation: ${formatCurrency(plan.budgetBreakdown.accommodation, plan.currency)}`,
    `- Food & Dining: ${formatCurrency(plan.budgetBreakdown.food, plan.currency)}`,
    `- Activities: ${formatCurrency(plan.budgetBreakdown.activities, plan.currency)}`,
    `- Shopping: ${formatCurrency(plan.budgetBreakdown.shopping, plan.currency)}`,
    `- Other: ${formatCurrency(plan.budgetBreakdown.other, plan.currency)}`,
    `- **Total Estimated:** ${formatCurrency(
      plan.budgetBreakdown.totalEstimated,
      plan.currency
    )}`,
    ""
  );

  if (plan.foodRecommendations && plan.foodRecommendations.length > 0) {
    lines.push("## Food Recommendations");
    for (const food of plan.foodRecommendations) {
      lines.push(`- **${food.name}** (${food.area}): ${food.specialty}`);
    }
    lines.push("");
  }

  if (plan.transportationSuggestions && plan.transportationSuggestions.length > 0) {
    lines.push("## Transportation Suggestions");
    for (const t of plan.transportationSuggestions) {
      lines.push(`- ${t}`);
    }
    lines.push("");
  }

  if (plan.accommodationSuggestions.length > 0) {
    lines.push("## Accommodation Suggestions");
    for (const stay of plan.accommodationSuggestions) {
      lines.push(
        `- **${stay.name}** (${stay.area}) — ${stay.style}, ${stay.priceRangePerNight}`
      );
    }
    lines.push("");
  }

  if (plan.travelTips.length > 0) {
    lines.push("## Travel Tips");
    for (const tip of plan.travelTips) {
      lines.push(`- ${tip}`);
    }
  }

  return lines.join("\n");
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
