"use client";

// set a new password using the token from the email link

import Link from "next/link";
import { useState } from "react";
import { resetPasswordSchema } from "@/lib/validators";
import type { ActionResult } from "@/lib/errors";
import { CheckCircle2, Eye, EyeOff } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function PasswordField({
  name,
  label,
  error,
}: {
  name: "password" | "confirmPassword";
  label: string;
  error?: string;
}) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <Input
          id={name}
          name={name}
          className="pr-12"
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          required
          aria-invalid={!!error}
          aria-describedby={
            error
              ? name + "-error"
              : name === "password"
                ? "password-rules"
                : undefined
          }
        />
        <button
          type="button"
          aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
          aria-controls={name}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-lg text-muted-foreground hover:text-primary focus-visible:ring-2 focus-visible:ring-primary"
          onClick={() => setVisible(!visible)}
        >
          <Icon className="size-5" aria-hidden="true" />
        </button>
      </div>
      {name === "password" && (
        <p id="password-rules" className="mt-2 text-sm text-muted-foreground">
          Use at least 8 characters with an uppercase letter, a lowercase letter
          and a number.
        </p>
      )}
      {error && (
        <p
          id={name + "-error"}
          role="alert"
          className="mt-2 text-sm text-destructive"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [loading, setLoading] = useState(false);
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState("");

  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [invalid, setInvalid] = useState(
    !token || token.length < 32 || token.length > 200,
  );

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError("");
    const form = new FormData(event.currentTarget);
    // Mirror server validation before using a limited reset attempt.
    const parsed = resetPasswordSchema.safeParse({
      token,
      password: form.get("password"),
      confirmPassword: form.get("confirmPassword"),
    });
    if (!parsed.success) {
      setFields(parsed.error.flatten().fieldErrors);
      return;
    }
    setFields({});
    setLoading(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result: ActionResult<{ reset: boolean }> = await response.json();
      if (!result.ok) {
        if (result.error.code === "INVALID_TOKEN") setInvalid(true);
        else if (result.error.fields) setFields(result.error.fields);
        else setError(result.error.message);
        return;
      }
      if (!response.ok || !result.data.reset) throw new Error();
      setComplete(true);
    } catch {
      setError(
        "Could not confirm the update. Check your connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  }
  if (invalid)
    return (
      <div className="mt-8 space-y-4">
        <p role="alert">
          This link is incomplete, expired or already used. Open the latest
          reset email or request a new link.
        </p>
        <Link className={buttonVariants()} href="/forgot-password">
          Request a new link
        </Link>
      </div>
    );
  if (complete)
    return (
      <div className="mt-8 text-center">
        <CheckCircle2 className="mx-auto size-12 text-emerald-500" />
        <h2 className="mt-4 text-lg font-bold">Password updated</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Existing sessions have been invalidated. Sign in with the new
          password.
        </p>
        <Link href="/login" className={buttonVariants({ className: "mt-6" })}>
          Continue to sign in
        </Link>
      </div>
    );

  return (
    <form
      onSubmit={submit}
      onInput={() => {
        setError("");
        setFields({});
      }}
      className="mt-8 space-y-5"
    >
      <PasswordField
        name="password"
        label="New password"
        error={fields.password?.join(". ")}
      />
      <PasswordField
        name="confirmPassword"
        label="Confirm new password"
        error={fields.confirmPassword?.[0]}
      />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button className="w-full" size="lg" disabled={loading || !token}>
        {loading ? "Updating…" : "Update password"}
      </Button>
    </form>
  );
}
