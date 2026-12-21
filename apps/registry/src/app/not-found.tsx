import Link from "next/link";
import { Lamp } from "@/components/lamp";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60dvh] max-w-3xl flex-col items-start justify-center gap-5 px-4 py-16">
      <Lamp state="held" />
      <h1 className="font-display text-[clamp(2.4rem,7vw,4.5rem)] font-extrabold uppercase leading-[0.92] tracking-tight">Cue not found</h1>
      <p className="max-w-xl text-ink-secondary">That page is not on the cue sheet. It may have moved, or the component name is misspelled.</p>
      <Link href="/#cue-sheet" className="inline-flex min-h-11 items-center rounded-md border border-control bg-subtle px-4 text-ink-primary hover:border-line-hover">
        Back to the cue sheet
      </Link>
    </div>
  );
}
