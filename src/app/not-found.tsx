import Link from "next/link";
import { Logo } from "@/components/logo";
import site from "@/lib/site.json";

export default function NotFound() {
  return (
    <div className="wrap">
      <nav className="nav" aria-label="Main">
        <Link className="brand" href="/" aria-label="Offbell, home"><Logo /></Link>
      </nav>
      <main className="py-16 sm:py-24">
        <h1 className="text-h1 font-semibold">There&rsquo;s nothing at this address.</h1>
        <Link href="/" className="mt-6 inline-flex min-h-11 items-center text-accent underline underline-offset-4">
          Back to {site.name}
        </Link>
      </main>
    </div>
  );
}
