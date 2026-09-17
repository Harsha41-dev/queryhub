import { PrismaClient } from "@prisma/client";
import { topicSeeds } from "../prisma/topics";

async function initializeTopics() {
  const db = new PrismaClient({ datasourceUrl: process.env.DIRECT_URL });
  try {
    // Production must never run the demo seed with its sample accounts.
    const result = await db.topic.createMany({
      data: topicSeeds.map(([name, slug, description, color]) => ({
        name,
        slug,
        description,
        color,
      })),
      skipDuplicates: true,
    });
    console.log("Topics added", result.count);
    if (process.env.QH_STARTER_CONTENT === "once") {
      const { addStarterContent } = await import("./starter-content");
      await addStarterContent(db);
    }
  } finally {
    await db.$disconnect();
  }
}
void initializeTopics();
