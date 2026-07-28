import "server-only";
import { z } from "zod";

const resendFromEmailSchema = z.string().min(1).refine((value) => {
  const bracketedAddress = value.match(/<([^<>]+)>$/)?.[1];
  return z.email().safeParse(bracketedAddress ?? value).success;
}, "RESEND_FROM_EMAIL must be an email or 'Name <email@example.com>'.");

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  RESEND_API_KEY: z.string().min(1),
  RESEND_FROM_EMAIL: resendFromEmailSchema,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/** Parse lazily so static UI builds do not require runtime secrets. */
export function getServerEnv(): ServerEnv {
  return serverEnvSchema.parse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL,
  });
}
