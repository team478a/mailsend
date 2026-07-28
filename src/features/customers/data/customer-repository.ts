import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CustomerInput } from "@/features/customers/domain/customer-schema";
import type { Database, TableRow } from "@/lib/supabase/database.types";

type Client = SupabaseClient<Database>;
export type Customer = TableRow<"customers">;

export async function listCustomers(client: Client): Promise<Customer[]> {
  const { data, error } = await client.from("customers").select("*").order("created_at", { ascending: false });
  if (error) throw new Error("顧客一覧を取得できませんでした。", { cause: error });
  return data;
}

export async function createCustomer(client: Client, input: CustomerInput): Promise<void> {
  const { error } = await client.from("customers").insert({ name: input.name || null, email: input.email });
  if (error) throw error;
}

export async function createCustomers(client: Client, inputs: CustomerInput[]): Promise<void> {
  const { error } = await client.from("customers").insert(inputs.map((input) => ({ name: input.name || null, email: input.email })));
  if (error) throw error;
}

export async function updateCustomer(client: Client, id: string, input: CustomerInput): Promise<boolean> {
  const { data, error } = await client.from("customers").update({ name: input.name || null, email: input.email }).eq("id", id).select("id").maybeSingle();
  if (error) throw error;
  return data !== null;
}

export async function deleteCustomer(client: Client, id: string): Promise<boolean> {
  const { data, error } = await client.from("customers").delete().eq("id", id).select("id").maybeSingle();
  if (error) throw error;
  return data !== null;
}

export async function setCustomerSubscription(client: Client, id: string, subscribed: boolean): Promise<boolean> {
  const { data, error } = await client.from("customers").update({ unsubscribed_at: subscribed ? null : new Date().toISOString() }).eq("id", id).select("id").maybeSingle();
  if (error) throw error;
  return data !== null;
}
