import { expect, it, vi } from "vitest";
import { authOptions } from "@/lib/auth";
const db = vi.hoisted(() => ({
  account: { findUnique: vi.fn(), upsert: vi.fn() },
  user: { findUnique: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("@/lib/env", () => ({
  env: {
    GOOGLE_CLIENT_ID: "mock.apps.googleusercontent.com",
    GOOGLE_CLIENT_SECRET: "mock-secret",
  },
}));
const user = {
  id: "subject",
  email: "reader@example.org",
  username: "reader",
  role: "USER" as const,
  sessionVersion: 0,
};
const account = {
  provider: "google",
  type: "oauth" as const,
  providerAccountId: "subject",
};
const signIn = authOptions.callbacks!.signIn!;
it("includes Google alongside password login when configured", async () => {
  expect(authOptions.providers.map((p) => p.id)).toEqual([
    "credentials",
    "google",
  ]);
  expect(await signIn({ user, account: null })).toBe(true);
});
it("rejects unverified or mismatched identities before account lookup", async () => {
  for (const profile of [
    { sub: user.id, email: user.email, email_verified: false },
    { sub: "other", email: user.email, email_verified: true },
    { sub: user.id, email: "other@example.org", email_verified: true },
  ]) {
    expect(await signIn({ user, account, profile })).toBe(false);
  }
  expect(db.account.findUnique).not.toHaveBeenCalled();
});
it("uses the linked QueryHub identity after Google verifies the user", async () => {
  db.account.findUnique.mockResolvedValue({
    user: { ...user, id: "local-id" },
  });
  const profile = { sub: user.id, email: user.email, email_verified: true };
  const current = { ...user };
  expect(await signIn({ user: current, account, profile })).toBe(true);
  expect(current.id).toBe("local-id");
  expect(db.account.upsert).toHaveBeenCalledOnce();
});
