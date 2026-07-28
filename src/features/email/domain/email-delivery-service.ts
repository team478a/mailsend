/** One recipient per request. Deliberately no cc/bcc fields. */
export type EmailDeliveryRequest = Readonly<{
  recipientId: string;
  to: string;
  subject: string;
  html: string;
  text?: string;
  idempotencyKey: string;
}>;

export type EmailDeliveryResult = Readonly<{
  providerMessageId: string;
}>;

/** Provider-independent boundary for future API and LeadHIVE integrations. */
export interface EmailDeliveryService {
  sendOne(request: EmailDeliveryRequest): Promise<EmailDeliveryResult>;
}
