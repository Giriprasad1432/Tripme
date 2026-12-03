import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/layout/logo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col justify-between bg-cream px-6 py-8 sm:px-12 lg:px-16">
        <div>
          <Logo />
        </div>
        <div className="mx-auto w-full max-w-md py-10">{children}</div>
        <div className="text-xs text-ink-subtle">
          <Link href="/" className="hover:text-forest transition-colors">
            ← Back to TripMe home
          </Link>
        </div>
      </div>

      <div className="relative hidden overflow-hidden lg:block">
        <Image
          src="/images/dest-kerala.jpg"
          alt="Serene Kerala backwaters at sunrise"
          fill
          priority
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-900/85 via-forest-900/35 to-transparent" />
        <div className="absolute bottom-12 left-12 right-12 text-white">
          <p className="font-serif text-3xl italic leading-snug text-sand-100">
            &ldquo;The best journeys feel effortless before you even pack.&rdquo;
          </p>
          <p className="mt-3 text-sm text-cream/80">
            Plan AI-guided itineraries, map every mile, and share budgets with your travel crew.
          </p>
        </div>
      </div>
    </div>
  );
}
