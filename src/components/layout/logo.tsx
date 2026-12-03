import Link from "next/link";
import { Compass } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface LogoProps {
  href?: string;
  inverted?: boolean;
  className?: string;
}

export function Logo({ href = "/", inverted = false, className }: LogoProps) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 group", className)}
    >
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105",
          inverted ? "bg-sand text-ink" : "bg-forest text-cream"
        )}
      >
        <Compass className="h-5 w-5" />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-heading text-xl font-bold tracking-tight",
            inverted ? "text-white" : "text-forest"
          )}
        >
          TripMe
        </span>
        <span
          className={cn(
            "text-[10px] font-medium uppercase tracking-[0.16em]",
            inverted ? "text-cream/70" : "text-ink-subtle"
          )}
        >
          Travel Studio
        </span>
      </span>
    </Link>
  );
}
