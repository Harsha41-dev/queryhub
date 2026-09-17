// public landing feed (no login required)

import { AppShell } from "@/components/layout/app-shell";
import { FeedView } from "@/components/feed/feed-view";
import { getActiveSession } from "@/lib/session";
import { getFeedQuestions } from "@/lib/query-data";

export default async function PublicHomePage() {
  // Signed-in readers should be able to save posts from the landing feed.
  const session = await getActiveSession();
  const questions = await getFeedQuestions({
    take: 40,
    viewerId: session?.user.id,
  });
  return (
    <AppShell publicMode={!session}>
      <FeedView publicMode={!session} questions={questions} />
    </AppShell>
  );
}
