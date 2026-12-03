import { AIPlannerClient } from "@/components/ai/ai-planner-client";

export default async function AIPlannerPage({
  searchParams,
}: {
  searchParams: Promise<{ prompt?: string }>;
}) {
  const params = await searchParams;
  return <AIPlannerClient initialPrompt={params.prompt} />;
}
