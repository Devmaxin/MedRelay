import { Suspense } from "react";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-mr-canvas">
      <Suspense
        fallback={
          <header className="h-[72px] border-b border-mr-border bg-mr-canvas" aria-hidden="true" />
        }
      >
        <PublicHeader />
      </Suspense>
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <PublicFooter />
    </div>
  );
}
