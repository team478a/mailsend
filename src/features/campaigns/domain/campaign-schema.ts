import { z } from "zod";

export const campaignSchema = z.object({
  name: z.string().trim().min(1, "管理名を入力してください。").max(200, "管理名は200文字以内で入力してください。"),
  subject: z.string().trim().min(1, "件名を入力してください。").max(998, "件名が長すぎます。"),
  htmlBody: z.string().trim().min(1, "HTML本文を入力してください。"),
  textBody: z.string().trim(),
});

export const campaignIdSchema = z.uuid();
export const audienceSchema = z.object({
  campaignId: campaignIdSchema,
  customerIds: z.array(z.uuid()).max(100),
});

export type CampaignInput = z.infer<typeof campaignSchema>;
