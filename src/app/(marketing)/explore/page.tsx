import { DestinationExplorer } from "@/components/discovery/destination-explorer";

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ highlight?: string }>;
}) {
  const params = await searchParams;
  return <DestinationExplorer initialHighlight={params.highlight} />;
}
