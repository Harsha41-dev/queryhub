// saved questions / answers for the current user

import type { Metadata } from "next";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { AppShell } from "@/components/layout/app-shell";
import { BookmarkLibrary } from "@/components/bookmarks/bookmark-library";
import { PageHeading } from "@/components/page-heading";
import {
  getBookmarkedQuestions,
  getBookmarkCollections,
} from "@/lib/query-data";
import { getActiveSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Bookmarks",
  robots: { index: false, follow: false },
};

export default async function BookmarksPage() {
  const session = await getActiveSession();
  // Keep visitors on this page. Never query private collections without an active session.
  if (!session)
    return (
      <AppShell publicMode rightSidebar={false}>
        <section className="rounded-[28px] border border-border bg-card px-6 py-12 text-center">
          <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-primary/10 text-primary">
            <Bookmark className="size-6" aria-hidden="true" />
          </div>
          <h1 className="font-serif text-4xl">Bookmarks</h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
            Your bookmarks are private. Sign in to see your saved questions,
            answers and collections.
          </p>
          <Link
            className={buttonVariants({ className: "mt-6" })}
            href="/login?callbackUrl=/bookmarks"
          >
            Sign in to view bookmarks
          </Link>
        </section>
      </AppShell>
    );

  const [saved, collections] = await Promise.all([
    getBookmarkedQuestions(session.user.id),
    getBookmarkCollections(session.user.id),
  ]);
  return (
    <AppShell>
      <div className="space-y-4">
        <PageHeading
          title="Bookmarks"
          description="A private library of questions and answers you want to revisit."
        />
        <BookmarkLibrary saved={saved} initialCollections={collections} />
      </div>
    </AppShell>
  );
}
