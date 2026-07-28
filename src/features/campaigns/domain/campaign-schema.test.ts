import { describe, expect, it } from "vitest";
import { audienceSchema, campaignSchema } from "@/features/campaigns/domain/campaign-schema";

describe("campaignSchema", () => {
  it("accepts a complete draft", () => {
    expect(campaignSchema.safeParse({ name: "購入者フォロー", subject: "ありがとうございます", htmlBody: "<p>本文</p>", textBody: "本文" }).success).toBe(true);
  });

  it("rejects blank required content", () => {
    expect(campaignSchema.safeParse({ name: " ", subject: "", htmlBody: "", textBody: "" }).success).toBe(false);
  });
});

describe("audienceSchema", () => {
  it("rejects more than 100 recipients", () => {
    const ids = Array.from({ length: 101 }, (_, index) => `00000000-0000-4000-8000-${index.toString().padStart(12, "0")}`);
    expect(audienceSchema.safeParse({ campaignId: "00000000-0000-4000-8000-000000000000", customerIds: ids }).success).toBe(false);
  });
});
