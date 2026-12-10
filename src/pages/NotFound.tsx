import { useDocumentTitle } from "@/hooks/misc";
import { ButtonLink } from "@/components/ui/button";
import { SplitFlap } from "@/components/board/SplitFlap";

export default function NotFound() {
  useDocumentTitle("Not found");
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <div className="rounded-md bg-board px-5 py-4 text-[clamp(18px,4vw,30px)] text-board-amber">
        <SplitFlap text="404 NO SERVICE" length={14} />
      </div>
      <h1 className="sign mt-8 text-6xl sm:text-7xl">Platform not found.</h1>
      <p className="mt-3 max-w-sm text-muted">This page has been withdrawn, or the link has a typo.</p>
      <div className="mt-8 flex gap-2">
        <ButtonLink to="/" variant="primary">
          Back to the concourse
        </ButtonLink>
        <ButtonLink to="/app">Open the timetable</ButtonLink>
      </div>
    </div>
  );
}
