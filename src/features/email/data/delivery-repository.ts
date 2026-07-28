import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

type Client = SupabaseClient<Database>;
export type ClaimedDelivery = Database["public"]["Functions"]["claim_delivery_job"]["Returns"][number];

export async function beginCampaignDelivery(client: Client, campaignId: string): Promise<boolean> {
  const { data, error } = await client.rpc("begin_campaign_delivery", { p_campaign_id: campaignId });
  if (error) throw error;
  return data === true;
}

export async function listBatchJobIds(client: Client, campaignId: string, limit = 10): Promise<string[]> {
  const { data, error } = await client.from("delivery_jobs").select("id,status,updated_at").eq("campaign_id", campaignId).in("status", ["pending", "failed", "processing"]).order("created_at");
  if (error) throw error;
  const staleBefore = Date.now() - 10 * 60 * 1000;
  return data.filter((job) => job.status !== "processing" || new Date(job.updated_at).getTime() < staleBefore).slice(0, limit).map((job) => job.id);
}

export async function claimDeliveryJob(client: Client, jobId: string): Promise<ClaimedDelivery | null> {
  const { data, error } = await client.rpc("claim_delivery_job", { p_job_id: jobId });
  if (error) throw error;
  return data[0] ?? null;
}

export async function finishDeliveryJob(client: Client, delivery: ClaimedDelivery, result: { providerMessageId: string } | { error: string }): Promise<boolean> {
  const succeeded = "providerMessageId" in result;
  const { data, error } = await client.rpc("finish_delivery_job", {
    p_job_id: delivery.job_id,
    p_attempt_number: delivery.attempt_number,
    p_succeeded: succeeded,
    p_provider_message_id: succeeded ? result.providerMessageId : null,
    p_error_message: succeeded ? null : result.error,
  });
  if (error) throw error;
  return data;
}

export async function finalizeCampaignDelivery(client: Client, campaignId: string) {
  const { data, error } = await client.rpc("finalize_campaign_delivery", { p_campaign_id: campaignId });
  if (error) throw error;
  return data;
}

export async function getDeliverySummary(client: Client, campaignId: string) {
  const { data, error } = await client.from("delivery_jobs").select("status").eq("campaign_id", campaignId);
  if (error) throw error;
  return data.reduce<Record<Database["public"]["Enums"]["delivery_status"], number>>((summary, job) => {
    summary[job.status] += 1;
    return summary;
  }, { pending: 0, processing: 0, sent: 0, failed: 0, skipped_unsubscribed: 0 });
}
