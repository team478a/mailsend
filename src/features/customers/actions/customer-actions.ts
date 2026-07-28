"use server";

import { revalidatePath } from "next/cache";
import { customerIdSchema, customerSchema } from "@/features/customers/domain/customer-schema";
import { parseCustomerCsv } from "@/features/customers/domain/parse-customer-csv";
import { createCustomer, createCustomers, deleteCustomer, listCustomers, setCustomerSubscription, updateCustomer } from "@/features/customers/data/customer-repository";
import { createClient } from "@/lib/supabase/server";

const CUSTOMERS_PATH = "/dashboard/customers";
const MAX_CUSTOMERS = 100;
const MAX_CSV_BYTES = 1024 * 1024;

export type CustomerActionState = Readonly<{
  status?: "success" | "error";
  message?: string;
  fieldErrors?: Readonly<{ name?: string[]; email?: string[] }>;
}>;

async function authenticatedClient() {
  const client = await createClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) throw new Error("認証が必要です。");
  return client;
}

function parseCustomer(formData: FormData) {
  return customerSchema.safeParse({ name: formData.get("name"), email: formData.get("email") });
}

function databaseErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "code" in error) {
    if (error.code === "23505") return "このメールアドレスは既に登録されています。";
    if (error.code === "23514") return "顧客は最大100件まで登録できます。";
  }
  return "処理に失敗しました。時間をおいて再度お試しください。";
}

export async function createCustomerAction(_state: CustomerActionState, formData: FormData): Promise<CustomerActionState> {
  const parsed = parseCustomer(formData);
  if (!parsed.success) return { status: "error", message: "入力内容を確認してください。", fieldErrors: parsed.error.flatten().fieldErrors };
  try {
    await createCustomer(await authenticatedClient(), parsed.data);
    revalidatePath(CUSTOMERS_PATH);
    return { status: "success", message: "顧客を登録しました。" };
  } catch (error) {
    return { status: "error", message: databaseErrorMessage(error) };
  }
}

export async function updateCustomerAction(id: string, _state: CustomerActionState, formData: FormData): Promise<CustomerActionState> {
  const parsedId = customerIdSchema.safeParse(id);
  const parsed = parseCustomer(formData);
  if (!parsedId.success) return { status: "error", message: "顧客IDが正しくありません。" };
  if (!parsed.success) return { status: "error", message: "入力内容を確認してください。", fieldErrors: parsed.error.flatten().fieldErrors };
  try {
    const updated = await updateCustomer(await authenticatedClient(), parsedId.data, parsed.data);
    if (!updated) return { status: "error", message: "顧客が見つかりません。" };
    revalidatePath(CUSTOMERS_PATH);
    return { status: "success", message: "顧客情報を更新しました。" };
  } catch (error) {
    return { status: "error", message: databaseErrorMessage(error) };
  }
}

export async function deleteCustomerAction(id: string): Promise<CustomerActionState> {
  const parsed = customerIdSchema.safeParse(id);
  if (!parsed.success) return { status: "error", message: "顧客IDが正しくありません。" };
  try {
    const deleted = await deleteCustomer(await authenticatedClient(), parsed.data);
    if (!deleted) return { status: "error", message: "顧客が見つかりません。" };
    revalidatePath(CUSTOMERS_PATH);
    return { status: "success", message: "顧客を削除しました。" };
  } catch {
    return { status: "error", message: "配信履歴がある顧客は削除できません。配信停止に変更してください。" };
  }
}

export async function setSubscriptionAction(id: string, subscribed: boolean): Promise<CustomerActionState> {
  const parsed = customerIdSchema.safeParse(id);
  if (!parsed.success) return { status: "error", message: "顧客IDが正しくありません。" };
  try {
    const updated = await setCustomerSubscription(await authenticatedClient(), parsed.data, subscribed);
    if (!updated) return { status: "error", message: "顧客が見つかりません。" };
    revalidatePath(CUSTOMERS_PATH);
    return { status: "success", message: subscribed ? "配信を再開しました。" : "配信停止に変更しました。" };
  } catch {
    return { status: "error", message: "配信設定を更新できませんでした。" };
  }
}


export async function importCustomersAction(_state: CustomerActionState, formData: FormData): Promise<CustomerActionState> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { status: "error", message: "CSVファイルを選択してください。" };
  if (file.size > MAX_CSV_BYTES) return { status: "error", message: "CSVファイルは1MB以内にしてください。" };
  if (!file.name.toLowerCase().endsWith(".csv")) return { status: "error", message: "CSV形式のファイルを選択してください。" };

  const parsedCsv = parseCustomerCsv(await file.text());
  if (!parsedCsv.success) return { status: "error", message: parsedCsv.message };
  const inputs = parsedCsv.customers;

  const client = await authenticatedClient();
  const existing = await listCustomers(client);
  const knownEmails = new Set(existing.map((customer) => customer.email.toLowerCase()));
  const uniqueInputs = inputs.filter((input) => {
    if (knownEmails.has(input.email)) return false;
    knownEmails.add(input.email);
    return true;
  });
  const skipped = inputs.length - uniqueInputs.length;
  if (existing.length + uniqueInputs.length > MAX_CUSTOMERS) return { status: "error", message: `登録上限を超えます。追加できるのは残り${MAX_CUSTOMERS - existing.length}件です。` };
  if (uniqueInputs.length === 0) return { status: "error", message: "すべて登録済みのメールアドレスです。" };

  try {
    await createCustomers(client, uniqueInputs);
    revalidatePath(CUSTOMERS_PATH);
    return { status: "success", message: `${uniqueInputs.length}件を登録しました${skipped > 0 ? `（重複${skipped}件を除外）` : ""}。` };
  } catch (error) {
    return { status: "error", message: databaseErrorMessage(error) };
  }
}
