import Papa from "papaparse";
import { customerSchema, type CustomerInput } from "@/features/customers/domain/customer-schema";

type CsvRow = Record<string, string | undefined>;
export type CsvParseResult =
  | Readonly<{ success: true; customers: CustomerInput[] }>
  | Readonly<{ success: false; message: string }>;

export function parseCustomerCsv(csv: string): CsvParseResult {
  const result = Papa.parse<CsvRow>(csv, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.replace(/^\uFEFF/, "").trim().toLowerCase(),
  });
  if (result.errors.length > 0) return { success: false, message: `CSVを解析できませんでした（${result.errors[0]?.message ?? "形式エラー"}）。` };

  const customers: CustomerInput[] = [];
  for (const [index, row] of result.data.entries()) {
    const parsed = customerSchema.safeParse({
      name: row.name ?? row["名前"] ?? "",
      email: row.email ?? row["メールアドレス"],
    });
    if (!parsed.success) return { success: false, message: `${index + 2}行目の名前またはメールアドレスが正しくありません。` };
    customers.push(parsed.data);
  }
  if (customers.length === 0) return { success: false, message: "登録可能なデータがありません。" };
  return { success: true, customers };
}
