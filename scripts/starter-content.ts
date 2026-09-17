import { PrismaClient } from "@prisma/client";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { topicSeeds } from "../prisma/topics";

const profiles = [
  ["Mira Sen", "Design and everyday objects", "#ffe4be", "#e8593e", "#692953"],
  ["Dev Rao", "Code and small experiments", "#b8f1ea", "#0a9582", "#12395b"],
  ["Ira Das", "Learning and language", "#ebdbff", "#9753ce", "#392f73"],
  ["Kabir Shah", "Cities and the environment", "#d5edfa", "#2b94c1", "#184e4e"],
  ["Anya Roy", "Work and collaboration", "#ffdfed", "#da4f87", "#512665"],
  [
    "Neil Bose",
    "Numbers and everyday choices",
    "#ffec99",
    "#e88d28",
    "#743c30",
  ],
];

// First item is the newest. Topic indexes refer to prisma/topics.ts.
const posts: [number[], string, string, ...string[]][] = [
  [
    [5, 4],
    "What makes a weekend coding project worth putting on a résumé?",
    "I built a tiny app that splits flat expenses. It works, but it looks like a dozen other projects. What would make it useful in an interview?",
    "Show one awkward case you solved. Split ₹100 among three flatmates and you get a spare paisa. Who gets it? Explain your rounding rule, show a test that the shares always add up, and link to a running example. That gives an interviewer something concrete to explore with you.",
    "Put a short walkthrough at the top of the README. A visitor should be able to try a sample bill, edit a roommate’s share and see the balance change without creating an account. Then describe one design decision you would revisit.",
  ],
  [
    [0, 9],
    "How can I tell whether an AI tutor is helping me learn?",
    "My solutions make sense when I read them. The next morning I struggle to start a similar problem on my own.",
    "Save a fresh problem for tomorrow. Today, ask for one hint at a time and write down the step you got stuck on. Tomorrow, close the chat and solve the new problem on paper. If you can explain why that step works and spot when it would fail, you have a useful sign of progress.",
    "Try teaching the solution back. Ask the tutor to play a confused student and ask questions. Check any disputed step against your course material or a worked example from your teacher.",
  ],
  [
    [1, 2],
    "Why is the first screen of an empty app so hard to design?",
    "A new user opens my reading list and sees a blank table. I want the next action to feel obvious without adding a tutorial.",
    "Give the empty screen a job. For a reading list, try “Save an article for later” above a URL field and a single Save button. Underneath, offer a sample article so people can try the interaction even if they have nothing on their clipboard.",
    "Distinguish an empty library from an empty search. Someone with no matches needs a way to clear filters. Someone with no saved articles needs an invitation to add the first one.",
  ],
  [
    [3, 8],
    "How would you measure the value of shade at a bus stop?",
    "Our design class has a budget for one shelter. Two stops have similar passenger numbers, but their queues look very different.",
    "Count minutes spent waiting in direct sun. Twelve riders waiting ten minutes each add up to 120 exposed passenger-minutes. A busier stop with twenty riders waiting two minutes adds up to 40. Make the counts at several times of day because a roof can miss the queue when the sun is low.",
    "Mark the proposed shadow on a photograph of each stop. Check whether it covers the wheelchair boarding area and where people actually stand. A bench in shade is useful only if riders can still see their bus coming.",
  ],
  [
    [6, 4],
    "How do you give useful feedback on a first pull request?",
    "A new teammate has a working solution. I spotted a bug and several style differences. How do I keep the review manageable?",
    "Start with the bug and a small input that reproduces it. For example, “With an empty cart the total shows NaN. Could we add a test for zero items?” Label optional suggestions separately. If the formatter can handle a style issue, give that task to the formatter.",
  ],
  [
    [8, 2],
    "Why can a bigger pack cost more per serving?",
    "A café sells 250 grams of coffee for ₹300 and 600 grams for ₹750. Is the larger bag a better deal?",
    "Divide the price by the weight. The small bag costs ₹1.20 per gram and the big one ₹1.25. At 15 grams per cup that works out to ₹18 versus ₹18.75. If the larger bag includes delivery and the smaller one costs extra to ship, repeat the calculation with the delivered prices.",
  ],
  [
    [9, 5],
    "What small program made a difficult concept click for you?",
    "I want to teach recursion with something students can draw and debug in one lesson. What examples worked for your class?",
  ],
  [
    [7, 1],
    "How can a clinic make a reminder easier to read on a small phone?",
    "The current message opens with a long greeting. People have to scroll to find the appointment time and location.",
    "Lead with a short line such as “Tuesday, 14 July at 10 am”. Put the building, floor and entrance on the next line. Give rescheduling a clear label and keep private details out of the lock-screen preview. Test the message with large text enabled.",
  ],
  [
    [5, 1],
    "How do you keep a slow search result from replacing a newer one?",
    "When I type “tea” quickly, results for “te” sometimes arrive last and overwrite the right list.",
    "Give each request a sequence number. Before rendering a response, compare its number with the latest one. Discard older responses, including their loading and error updates. Clearing the field should advance the number too, or an old request can refill an empty search.",
    "Write a test with two promises you control. Resolve the second search first and the first search last. Assert that the visible results still belong to the second query. This reproduces the issue without waiting for a slow network.",
  ],
  [
    [2, 9],
    "What should I write in a notebook after getting a problem wrong?",
    "Copying the correct solution takes ages and I rarely look at the page again.",
    "Try three lines. Record the first decision that went wrong, the clue you overlooked and a question to try later. For a percentage mistake that might read “I added the discounts. The second discount uses a smaller base. What happens to ₹500 after two 10% cuts?” Check your answer against ₹405.",
  ],
  [
    [4, 6],
    "What is a useful question to ask in a first one-on-one?",
    "I start an internship next week. How can I find out what my manager expects from me in the first month?",
    "Ask “What could I deliver by the end of week two that would make your work easier?” Once you have an example, agree on who should review it and when to show a draft. A five-minute check halfway through can reveal a misunderstanding while it is still easy to fix.",
  ],
  [
    [0, 5],
    "How do you test a chatbot that answers questions about a handbook?",
    "Our prototype sounds convincing even when the handbook says nothing about the topic. What should we put in the test set?",
    "Build three groups of questions. Include direct lookups, questions that need two sections, and questions the handbook leaves unanswered. Save the supporting passage with each expected answer. For the last group, check that the bot acknowledges the gap and points to the appropriate contact.",
    "Add near misses. If a rule applies to full-time employees, ask the same question about contractors. Compare the answer with the exact scope of the rule. A correct quote can still be used to support the wrong conclusion.",
  ],
  [
    [3, 1],
    "What would make a reusable cup easy to return on campus?",
    "Our canteen wants to try a cup library. Where would you put the return bins, and what would you count during the first week?",
  ],
  [
    [7, 8],
    "How do you explain a percentage point with a simple example?",
    "A draft newsletter says appointment attendance rose from 80% to 88%. One editor calls that an 8% increase and another says 10%.",
    "Imagine 100 appointments each month. Attendance went from 80 to 88, a difference of eight people per hundred, or eight percentage points. Relative to the original 80, the increase was 8 divided by 80, which is 10%. For a general audience, showing both original counts may be the clearest choice.",
  ],
  [
    [6, 2],
    "What can a team do when the same two people speak in every meeting?",
    "We want more ideas from quieter teammates without putting anyone on the spot.",
    "Send one specific question in advance. Start the meeting with three minutes of quiet writing, then let everyone add an idea to a shared document. Group similar ideas before discussion and leave a window for follow-up comments. Rotate who summarises the decision.",
  ],
  [
    [9, 3],
    "Can a classroom use a school electricity bill for a maths lesson?",
    "I want students to practise averages using two billing periods of different lengths.",
    "Use a fictional pair of bills. In April the school used 900 kWh over 30 days. In May it used 930 kWh over 31 days. Both average 30 kWh a day. Now ask what changes if the school was open for fewer days in May. Students have to decide which denominator fits the question.",
  ],
];

export async function addStarterContent(db: PrismaClient) {
  const users = await Promise.all(
    profiles.map(async ([name, interest, sky, sun, hill], i) => {
      const key = "avatars/" + randomUUID() + ".webp";
      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><rect width="160" height="160" fill="' +
        sky +
        '"/><circle cx="' +
        (43 + i * 14) +
        '" cy="56" r="30" fill="' +
        sun +
        '"/><path d="M0 115 L55 68 L108 115 L160 70 V160 H0Z" fill="' +
        hill +
        '"/><path d="M0 128 Q70 76 160 118 V160 H0Z" fill="' +
        sun +
        '"/></svg>';
      return {
        key,
        data: new Uint8Array(await sharp(Buffer.from(svg)).webp().toBuffer()),
        name,
        interest,
        username: "qh_sample_" + name.split(" ")[0].toLowerCase(),
      };
    }),
  );
  await db.$transaction(
    async (tx) => {
      const slugs = posts.map(([, title]) =>
        title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/-$/, ""),
      );
      const existing = await tx.question.count({
        where: { slug: { in: slugs } },
      });
      if (existing === posts.length) return;
      if (existing)
        throw new Error("Starter questions already present or slug collision");
      const ids: string[] = [];
      for (const { key, data, name, interest, username } of users) {
        await tx.storedImage.create({
          data: { key, data },
          select: { key: true },
        });
        const user = await tx.user.create({
          data: {
            username,
            email: username + "@example.invalid",
            name,
            image: process.env.APP_URL + "/api/uploads/" + key,
            occupation: interest + " · Sample profile",
            bio:
              "Fictional contributor to QueryHub’s starter discussions about " +
              interest.toLowerCase() +
              ".",
          },
        });
        ids.push(user.id);
      }
      const topics = await tx.topic.findMany({ where: { deletedAt: null } });
      const stamp = Date.now();
      for (const [
        i,
        [tags, title, description, ...answers],
      ] of posts.entries()) {
        const createdAt = new Date(stamp - i * 10);
        const topicIds = tags.map((idx) => {
          const item = topics.find((t) => t.slug === topicSeeds[idx][1]);
          if (!item) throw Error("Missing topic");
          return item.id;
        });
        await tx.question.create({
          data: {
            title,
            description,
            slug: slugs[i],
            authorId: ids[i % ids.length],
            createdAt,
            answerCount: answers.length,
            topics: { create: topicIds.map((topicId) => ({ topicId })) },
            answers: {
              create: answers.map((content, j) => ({
                content,
                authorId: ids[(i + j + 1) % ids.length],
                createdAt: new Date(createdAt.getTime() + j),
              })),
            },
          },
        });
        await tx.topic.updateMany({
          where: { id: { in: topicIds } },
          data: { questionCount: { increment: 1 } },
        });
      }
      console.log(
        "Starter content prepared",
        posts.length,
        "questions",
        posts.reduce((n, p) => n + p.length - 3, 0),
        "answers",
      );
    },
    { timeout: 30000 },
  );
  console.log("Starter content committed");
}
