import { useDocumentTitle } from "@/hooks/misc";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  useDocumentTitle("Not found");
  return (
    <div className="graph flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="font-mono text-sm text-muted">404 · slot not found</p>
      <h1 className="mt-3 text-5xl font-extrabold tracking-[-0.04em]">
        Nothing is <span className="mark">booked here.</span>
      </h1>
      <p className="mt-4 max-w-sm text-muted">The page you're after has moved, or the link has a typo.</p>
      <div className="mt-8 flex gap-2">
        <ButtonLink to="/" variant="primary">
          Go home
        </ButtonLink>
        <ButtonLink to="/app">Open the calendar</ButtonLink>
      </div>
    </div>
  );
}
