import { describe, expect, it } from "vitest";
import { parseCustomerCsv } from "@/features/customers/domain/parse-customer-csv";

describe("parseCustomerCsv", () => {
  it("parses English headers and quoted names", () => {
    expect(parseCustomerCsv('name,email\n"Yamada, Taro",TARO@EXAMPLE.COM')).toEqual({
      success: true,
      customers: [{ name: "Yamada, Taro", email: "taro@example.com" }],
    });
  });

  it("parses Japanese headers", () => {
    expect(parseCustomerCsv("名前,メールアドレス\n山田 太郎,yamada@example.com")).toEqual({
      success: true,
      customers: [{ name: "山田 太郎", email: "yamada@example.com" }],
    });
  });

  it("reports the source row for invalid email", () => {
    expect(parseCustomerCsv("name,email\n山田,invalid")).toEqual({
      success: false,
      message: "2行目の名前またはメールアドレスが正しくありません。",
    });
  });
});
