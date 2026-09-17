import { env } from "@/lib/env";
import Link from "next/link";
// request a password reset email

import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotForm } from "@/components/auth/forgot-form";

export const metadata: Metadata = {
  title: "Reset password",
  robots: { index: false, follow: false },
};
export default function ForgotPasswordPage() {
  if (env.EMAIL_PROVIDER === "disabled")
    return (
      <AuthShell
        title="Password recovery unavailable"
        description="Email delivery is disabled on this site."
      >
        <Link href="/login">Back to sign in</Link>
      </AuthShell>
    );
  return (
    <AuthShell
      title="Reset your password"
      description="Enter your email and we’ll send a secure, single-use recovery link."
    >
      <ForgotForm />
    </AuthShell>
  );
}
