import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CampaignInput } from "@/features/campaigns/domain/campaign-schema";
import type { Database, TableRow } from "@/lib/supabase/database.types";

type Client = SupabaseClient<Database>;
export type Campaign = TableRow<"campaigns">;

export async function listCampaigns(client: Client): Promise<Campaign[]> {
  const { data, error } = await client.from("campaigns").select("*").order("created_at", { ascending: false });
  if (error) throw new Error("キャンペーン一覧を取得できませんでした。", { cause: error });
  return data;
}

export async function getCampaign(client: Client, id: string): Promise<Campaign | null> {
  const { data, error } = await client.from("campaigns").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("キャンペーンを取得できませんでした。", { cause: error });
  return data;
}

export async function createCampaign(client: Client, input: CampaignInput): Promise<string> {
  const { data, error } = await client.from("campaigns").insert({ name: input.name, subject: input.subject, html_body: input.htmlBody, text_body: input.textBody || null }).select("id").single();
  if (error) throw error;
  return data.id;
}

export async function updateCampaign(client: Client, id: string, input: CampaignInput): Promise<boolean> {
  const { data, error } = await client.from("campaigns").update({ name: input.name, subject: input.subject, html_body: input.htmlBody, text_body: input.textBody || null }).eq("id", id).in("status", ["draft", "ready"]).select("id").maybeSingle();
  if (error) throw error;
  return data !== null;
}

export async function deleteCampaign(client: Client, id: string): Promise<boolean> {
  const { data, error } = await client.from("campaigns").delete().eq("id", id).in("status", ["draft", "ready"]).select("id").maybeSingle();
  if (error) throw error;
  return data !== null;
}

export async function getAudienceIds(client: Client, campaignId: string): Promise<string[]> {
  const { data, error } = await client.from("delivery_jobs").select("customer_id").eq("campaign_id", campaignId);
  if (error) throw new Error("配信対象を取得できませんでした。", { cause: error });
  return data.map((job) => job.customer_id);
}

export async function setAudience(client: Client, campaignId: string, customerIds: string[]): Promise<number> {
  const { data, error } = await client.rpc("set_campaign_audience", { p_campaign_id: campaignId, p_customer_ids: customerIds });
  if (error) throw error;
  return data;
}
