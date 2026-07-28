import "server-only";
import { Resend } from "resend";
import { getServerEnv } from "@/lib/env/server";

/**
 * Provider client factory only. Calling Resend's send API is intentionally deferred
 * until Phase 1 implements unsubscribe checks and durable idempotency first.
 */
export function createResendClient(): Resend {
  return new Resend(getServerEnv().RESEND_API_KEY);
}
