"use server";

import { revalidatePath } from "next/cache";
import { campaignIdSchema } from "@/features/campaigns/domain/campaign-schema";
import { deliverCampaignBatch } from "@/features/email/application/deliver-campaign-batch";
import { ResendEmailDeliveryService } from "@/features/email/infrastructure/resend-email-delivery-service";
import { createClient } from "@/lib/supabase/server";

export type DeliveryActionState = Readonly<{ status?: "success" | "error"; message?: string }>;

export async function deliverCampaignBatchAction(campaignId: string, _state: DeliveryActionState, formData: FormData): Promise<DeliveryActionState> {
  void _state;
  if (formData.get("confirmed") !== "yes") return { status: "error", message: "実送信の確認にチェックしてください。" };
  const parsed = campaignIdSchema.safeParse(campaignId);
  if (!parsed.success) return { status: "error", message: "キャンペーンIDが正しくありません。" };
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return { status: "error", message: "認証が必要です。" };

  try {
    const result = await deliverCampaignBatch(client, new ResendEmailDeliveryService(), parsed.data);
    revalidatePath(`/dashboard/campaigns/${parsed.data}`);
    revalidatePath("/dashboard/campaigns");
    if (result.attempted === 0) return result.status === "completed"
      ? { status: "success", message: "送信対象はすべて配信停止として除外され、キャンペーンを完了しました。" }
      : { status: "error", message: "送信可能なジョブがありません。失敗が3回続いた宛先は管理者の確認が必要です。" };
    return { status: result.failed > 0 ? "error" : "success", message: `${result.attempted}件を処理しました（送信${result.sent}件、失敗${result.failed}件）。${result.status === "completed" ? "キャンペーンは完了しました。" : "残りは「次の10件を送信」から続行できます。"}` };
  } catch {
    return { status: "error", message: "配信処理を開始できませんでした。環境設定とキャンペーン状態を確認してください。" };
  }
}
