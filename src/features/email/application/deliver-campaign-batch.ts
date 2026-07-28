import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { EmailDeliveryService } from "@/features/email/domain/email-delivery-service";
import { beginCampaignDelivery, claimDeliveryJob, finalizeCampaignDelivery, finishDeliveryJob, listBatchJobIds } from "@/features/email/data/delivery-repository";
import type { Database } from "@/lib/supabase/database.types";

export type DeliveryBatchResult = Readonly<{ attempted: number; sent: number; failed: number; status: Database["public"]["Enums"]["campaign_status"] }>;

type WorkflowDependencies = Readonly<{
  begin: typeof beginCampaignDelivery;
  claim: typeof claimDeliveryJob;
  finalize: typeof finalizeCampaignDelivery;
  finish: typeof finishDeliveryJob;
  listIds: typeof listBatchJobIds;
}>;

const defaultDependencies: WorkflowDependencies = {
  begin: beginCampaignDelivery,
  claim: claimDeliveryJob,
  finalize: finalizeCampaignDelivery,
  finish: finishDeliveryJob,
  listIds: listBatchJobIds,
};

export async function deliverCampaignBatch(client: SupabaseClient<Database>, service: EmailDeliveryService, campaignId: string, dependencies: WorkflowDependencies = defaultDependencies): Promise<DeliveryBatchResult> {
  const started = await dependencies.begin(client, campaignId);
  if (!started) throw new Error("配信を開始できるキャンペーンではありません。");

  const jobIds = await dependencies.listIds(client, campaignId);
  let attempted = 0;
  let sent = 0;
  let failed = 0;

  // Sequential delivery intentionally respects provider rate limits and keeps one recipient per call.
  for (const jobId of jobIds) {
    const delivery = await dependencies.claim(client, jobId);
    if (!delivery) continue;
    attempted += 1;
    try {
      const result = await service.sendOne({
        recipientId: delivery.recipient_id,
        to: delivery.recipient_email,
        subject: delivery.email_subject,
        html: delivery.email_html,
        ...(delivery.email_text ? { text: delivery.email_text } : {}),
        idempotencyKey: delivery.idempotency_key,
      });
      if (!(await dependencies.finish(client, delivery, result))) throw new Error("配信結果を保存できませんでした。");
      sent += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown provider error.";
      await dependencies.finish(client, delivery, { error: message });
      failed += 1;
    }
  }

  const status = await dependencies.finalize(client, campaignId);
  return { attempted, sent, failed, status };
}
