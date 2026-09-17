import { NextResponse } from "next/server";

import { consumePasswordReset, invalidResetToken } from "@/lib/email/tokens";
import { actionError, actionSuccess } from "@/lib/errors";
import {
  checkRateLimit,
  clientRateLimitKey,
  rateLimitResponse,
} from "@/lib/rate-limit";
import { parseJson } from "@/lib/request";
import { resetPasswordSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const limit = await checkRateLimit(
    `reset:${clientRateLimitKey(request)}`,
    6,
    15 * 60_000,
  );
  if (!limit.allowed) return rateLimitResponse(limit);
  const parsed = resetPasswordSchema.safeParse(await parseJson(request));
  if (!parsed.success) {
    // Invalid links and field errors need different recovery steps.
    const fields = parsed.error.flatten().fieldErrors;
    if (fields.token)
      return NextResponse.json(
        actionError(
          "INVALID_TOKEN",
          "This reset link is incomplete. Request a new one.",
        ),
        { status: 400 },
      );
    return NextResponse.json(
      actionError("VALIDATION_ERROR", parsed.error.issues[0].message, fields),
      { status: 400 },
    );
  }
  try {
    await consumePasswordReset(parsed.data.token, parsed.data.password);
    return NextResponse.json(actionSuccess({ reset: true }));
  } catch (error) {
    if (error !== invalidResetToken)
      return NextResponse.json(
        actionError(
          "RESET_FAILED",
          "Could not update your password. Please try again shortly.",
        ),
        { status: 503 },
      );
    return NextResponse.json(
      actionError(
        "INVALID_TOKEN",
        "This reset link is invalid or has expired.",
      ),
      { status: 400 },
    );
  }
}
