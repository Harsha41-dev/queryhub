import { afterEach, expect, it, vi } from "vitest";
import {
  requestPasswordReset,
  issueEmailVerification,
  tokenHash,
} from "@/lib/email/tokens";

const db = vi.hoisted(() => {
  const tokens = { deleteMany: vi.fn(), create: vi.fn() };
  return {
    user: { findFirst: vi.fn() },
    passwordResetToken: tokens,
    emailVerificationToken: tokens,
    $transaction: vi.fn(),
  };
});
vi.mock("@/lib/prisma", () => ({ prisma: db }));
vi.mock("@/lib/env", () => ({
  env: {
    APP_URL: "https://example.org",
    EMAIL_PROVIDER: "brevo",
    EMAIL_FROM: "sender@example.org",
    BREVO_API_KEY: "test-only",
  },
}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
const user = { id: "sample", name: "Test", email: "reader@example.org" };
it.each(["reset", "verify"])(
  "sends a %s link and persists only its hash",
  async (kind) => {
    const send = vi.fn().mockResolvedValue({ ok: true, status: 201 });
    vi.stubGlobal("fetch", send);
    db.user.findFirst.mockResolvedValue(user);
    if (kind === "reset") await requestPasswordReset(user.email);
    else await issueEmailVerification(user.id);
    expect(send).toHaveBeenCalledTimes(1);
    const [url, opts] = send.mock.calls[0];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect(opts.headers["api-key"]).toBe("test-only");
    const body = JSON.parse(opts.body);
    expect(body.sender.email).toBe("sender@example.org");
    expect(body.to).toEqual([{ email: user.email }]);
    const link = new URL(body.htmlContent.match(/href="([^"]+)"/)[1]);
    expect(link.pathname).toBe(
      kind === "reset" ? "/reset-password" : "/api/auth/verify-email",
    );
    expect(body.textContent).toContain(link.href);
    expect(db.passwordResetToken.create.mock.calls[0][0].data.tokenHash).toBe(
      tokenHash(link.searchParams.get("token")!),
    );
  },
);
it("skips unknown addresses", async () => {
  const send = vi.fn();
  vi.stubGlobal("fetch", send);
  db.user.findFirst.mockResolvedValue(null);
  await requestPasswordReset(user.email);
  expect(send).not.toHaveBeenCalled();
});
it("omits provider details on rejection", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 401 }));
  db.user.findFirst.mockResolvedValue(user);
  await expect(requestPasswordReset(user.email)).rejects.toThrow(
    /^Brevo send failed with status 401$/,
  );
});
