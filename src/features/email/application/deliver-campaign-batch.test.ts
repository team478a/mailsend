import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { deliverCampaignBatch } from "@/features/email/application/deliver-campaign-batch";
import type { EmailDeliveryService } from "@/features/email/domain/email-delivery-service";
import type { ClaimedDelivery } from "@/features/email/data/delivery-repository";
import type { Database } from "@/lib/supabase/database.types";

const client = {} as SupabaseClient<Database>;
const delivery: ClaimedDelivery = {
  attempt_number: 1,
  email_html: "<p>Hello</p>",
  email_subject: "Subject",
  email_text: "Hello",
  idempotency_key: "campaign:customer",
  job_id: "job-id",
  recipient_email: "buyer@example.com",
  recipient_id: "customer-id",
};

function dependencies(finish = vi.fn(async () => true)) {
  return {
    begin: vi.fn(async () => true),
    claim: vi.fn(async () => delivery),
    finalize: vi.fn(async () => "completed" as const),
    finish,
    listIds: vi.fn(async () => ["job-id"]),
  };
}

describe("deliverCampaignBatch", () => {
  it("sends exactly one recipient with the durable idempotency key", async () => {
    const sendOne = vi.fn<EmailDeliveryService["sendOne"]>(async () => ({ providerMessageId: "provider-id" }));
    const deps = dependencies();
    const result = await deliverCampaignBatch(client, { sendOne }, "campaign-id", deps);

    expect(sendOne).toHaveBeenCalledWith(expect.objectContaining({ to: "buyer@example.com", idempotencyKey: "campaign:customer" }));
    expect(deps.finish).toHaveBeenCalledWith(client, delivery, { providerMessageId: "provider-id" });
    expect(result).toEqual({ attempted: 1, sent: 1, failed: 0, status: "completed" });
  });

  it("records provider failures without marking the message sent", async () => {
    const sendOne = vi.fn<EmailDeliveryService["sendOne"]>(async () => { throw new Error("provider unavailable"); });
    const deps = dependencies();
    const result = await deliverCampaignBatch(client, { sendOne }, "campaign-id", deps);

    expect(deps.finish).toHaveBeenCalledWith(client, delivery, { error: "provider unavailable" });
    expect(result.failed).toBe(1);
    expect(result.sent).toBe(0);
  });
});
