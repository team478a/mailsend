"use server";

import { revalidatePath } from "next/cache";
import { audienceSchema, campaignIdSchema, campaignSchema } from "@/features/campaigns/domain/campaign-schema";
import { createCampaign, deleteCampaign, setAudience, updateCampaign } from "@/features/campaigns/data/campaign-repository";
import { createClient } from "@/lib/supabase/server";

export type CampaignActionState = Readonly<{
  status?: "success" | "error";
  message?: string;
  campaignId?: string;
  fieldErrors?: Readonly<{ name?: string[]; subject?: string[]; htmlBody?: string[]; textBody?: string[] }>;
}>;

async function authenticatedClient() {
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) throw new Error("認証が必要です。");
  return client;
}

function parseCampaign(formData: FormData) {
  return campaignSchema.safeParse({
    name: formData.get("name"),
    subject: formData.get("subject"),
    htmlBody: formData.get("htmlBody"),
    textBody: formData.get("textBody") ?? "",
  });
}

export async function createCampaignAction(_state: CampaignActionState, formData: FormData): Promise<CampaignActionState> {
  const parsed = parseCampaign(formData);
  if (!parsed.success) return { status: "error", message: "入力内容を確認してください。", fieldErrors: parsed.error.flatten().fieldErrors };
  try {
    const campaignId = await createCampaign(await authenticatedClient(), parsed.data);
    revalidatePath("/dashboard/campaigns");
    return { status: "success", message: "キャンペーンを作成しました。", campaignId };
  } catch {
    return { status: "error", message: "キャンペーンを作成できませんでした。" };
  }
}

export async function updateCampaignAction(id: string, _state: CampaignActionState, formData: FormData): Promise<CampaignActionState> {
  const parsedId = campaignIdSchema.safeParse(id);
  const parsed = parseCampaign(formData);
  if (!parsedId.success) return { status: "error", message: "キャンペーンIDが正しくありません。" };
  if (!parsed.success) return { status: "error", message: "入力内容を確認してください。", fieldErrors: parsed.error.flatten().fieldErrors };
  try {
    const updated = await updateCampaign(await authenticatedClient(), parsedId.data, parsed.data);
    if (!updated) return { status: "error", message: "編集できるキャンペーンが見つかりません。" };
    revalidatePath(`/dashboard/campaigns/${parsedId.data}`);
    revalidatePath("/dashboard/campaigns");
    return { status: "success", message: "キャンペーンを更新しました。" };
  } catch {
    return { status: "error", message: "キャンペーンを更新できませんでした。" };
  }
}

export async function deleteCampaignAction(id: string): Promise<CampaignActionState> {
  const parsed = campaignIdSchema.safeParse(id);
  if (!parsed.success) return { status: "error", message: "キャンペーンIDが正しくありません。" };
  try {
    const deleted = await deleteCampaign(await authenticatedClient(), parsed.data);
    if (!deleted) return { status: "error", message: "削除できるキャンペーンが見つかりません。" };
    revalidatePath("/dashboard/campaigns");
    return { status: "success", message: "キャンペーンを削除しました。" };
  } catch {
    return { status: "error", message: "キャンペーンを削除できませんでした。" };
  }
}

export async function setCampaignAudienceAction(id: string, _state: CampaignActionState, formData: FormData): Promise<CampaignActionState> {
  const parsed = audienceSchema.safeParse({ campaignId: id, customerIds: formData.getAll("customerIds") });
  if (!parsed.success) return { status: "error", message: "配信対象の指定が正しくありません。" };
  try {
    const count = await setAudience(await authenticatedClient(), parsed.data.campaignId, parsed.data.customerIds);
    revalidatePath(`/dashboard/campaigns/${parsed.data.campaignId}`);
    revalidatePath("/dashboard/campaigns");
    return { status: "success", message: count > 0 ? `${count}件を配信対象として準備しました。まだメールは送信されていません。` : "配信対象を解除しました。" };
  } catch {
    return { status: "error", message: "配信対象を更新できませんでした。" };
  }
}
