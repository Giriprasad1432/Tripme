import Link from "next/link";
import { Settings, ShieldCheck, Globe, Sparkles, Map } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";
import { isAIConfigured } from "@/lib/ai/providers";

export default function SettingsPage() {
  const supabaseOk = isSupabaseServerConfigured();
  const aiOk = isAIConfigured();
  const orsOk = Boolean(process.env.OPENROUTESERVICE_API_KEY);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-heading text-3xl font-bold text-ink">Settings</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Platform preferences and external service integration status.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Settings className="h-4 w-4 text-forest" />
            Default Travel Preferences
          </CardTitle>
          <CardDescription>
            Currency and route defaults used across new AI and manual trips.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="flex items-center justify-between rounded-xl bg-cream p-4">
            <div className="flex items-center gap-3">
              <Globe className="h-5 w-5 text-forest" />
              <div>
                <p className="font-semibold text-ink">Default Currency</p>
                <p className="text-xs text-ink-muted">
                  Indian Rupee (₹ INR) with multi-currency support per trip
                </p>
              </div>
            </div>
            <Badge>INR (₹)</Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ShieldCheck className="h-4 w-4 text-ocean" />
            Service Integration Health
          </CardTitle>
          <CardDescription>
            Server-side credentials are verified securely without exposing keys to the browser.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center justify-between rounded-xl border border-forest/10 p-3.5">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-4 w-4 text-forest" />
              <span>Supabase Authentication & PostgreSQL</span>
            </div>
            <Badge variant={supabaseOk ? "default" : "sand"}>
              {supabaseOk ? "Configured" : "Env Missing"}
            </Badge>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-forest/10 p-3.5">
            <div className="flex items-center gap-3">
              <Sparkles className="h-4 w-4 text-ocean" />
              <span>AI Orchestrator Provider</span>
            </div>
            <Badge variant={aiOk ? "default" : "sand"}>
              {aiOk ? "Configured" : "Set AI_API_KEY"}
            </Badge>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-forest/10 p-3.5">
            <div className="flex items-center gap-3">
              <Map className="h-4 w-4 text-forest" />
              <span>OpenRouteService Directions</span>
            </div>
            <Badge variant={orsOk ? "default" : "ocean"}>
              {orsOk ? "ORS Active" : "OSRM Fallback"}
            </Badge>
          </div>

          <div className="pt-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/forgot-password">Reset Account Password</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
