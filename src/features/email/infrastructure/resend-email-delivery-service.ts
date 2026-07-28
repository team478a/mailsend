import "server-only";
import type { EmailDeliveryRequest, EmailDeliveryResult, EmailDeliveryService } from "@/features/email/domain/email-delivery-service";
import { createResendClient } from "@/features/email/infrastructure/resend-client";
import { getServerEnv } from "@/lib/env/server";

export class EmailProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmailProviderError";
  }
}

/** Resend adapter. The domain contract has no cc/bcc fields by design. */
export class ResendEmailDeliveryService implements EmailDeliveryService {
  async sendOne(request: EmailDeliveryRequest): Promise<EmailDeliveryResult> {
    const env = getServerEnv();
    const { data, error } = await createResendClient().emails.send(
      {
        from: env.RESEND_FROM_EMAIL,
        to: request.to,
        subject: request.subject,
        html: request.html,
        ...(request.text ? { text: request.text } : {}),
      },
      { idempotencyKey: request.idempotencyKey },
    );
    if (error || !data) throw new EmailProviderError(error?.message ?? "Resend returned no message ID.");
    return { providerMessageId: data.id };
  }
}
