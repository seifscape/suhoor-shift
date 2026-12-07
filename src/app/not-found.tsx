import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 px-5 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">This page isn’t here</h1>
      <p className="text-muted">A shared plan stops opening once the person who made it deletes it.</p>
      <Link href="/" className="underline underline-offset-4">
        Plan my own day
      </Link>
    </main>
  );
}
