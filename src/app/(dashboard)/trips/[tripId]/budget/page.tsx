import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { redirect } from "next/navigation";
import { getCurrentUser, requireTripAccess } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { BudgetManager } from "@/components/budget/budget-manager";

export default async function TripBudgetPage({
  params,
}: {
  params: Promise<{ tripId: string }>;
}) {
  const { tripId } = await params;
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=/trips/${tripId}/budget`);
  }

  const access = await requireTripAccess(tripId, user.id, [
    "OWNER",
    "EDITOR",
    "VIEWER",
  ]);
  if (access.errorResponse || !access.trip || !access.role) {
    redirect("/trips");
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" asChild>
          <Link href={`/trips/${tripId}`}>
            <ArrowLeft className="h-4 w-4" />
            Back to {access.trip.title}
          </Link>
        </Button>
      </div>

      <BudgetManager tripId={tripId} userRole={access.role} />
    </div>
  );
}
