import Link from "next/link";
import { CsvImportForm } from "@/features/customers/ui/csv-import-form";
import { CustomerForm } from "@/features/customers/ui/customer-form";
import { DeleteCustomerButton, SubscriptionButton } from "@/features/customers/ui/customer-actions";
import { listCustomers } from "@/features/customers/data/customer-repository";
import { createClient } from "@/lib/supabase/server";

const PAGE_SIZE = 20;

type Props = Readonly<{ searchParams: Promise<{ q?: string; page?: string }> }>;

export default async function CustomersPage({ searchParams }: Props) {
  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const requestedPage = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const customers = await listCustomers(await createClient());
  const filtered = query ? customers.filter((customer) => `${customer.name ?? ""} ${customer.email}`.toLocaleLowerCase("ja").includes(query.toLocaleLowerCase("ja"))) : customers;
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);
  const visibleCustomers = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const unsubscribedCount = customers.filter((customer) => customer.unsubscribed_at !== null).length;

  return <main className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
    <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
      <div><p className="text-sm font-bold text-blue-600">CUSTOMERS</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">顧客管理</h1><p className="mt-2 text-sm text-slate-500">購入者の登録・編集・配信設定を管理します。</p></div>
      <div className="flex gap-3"><details className="group relative"><summary className="cursor-pointer list-none rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 shadow-sm">CSV取込</summary><div className="absolute right-0 z-20 mt-2 w-[min(90vw,32rem)] rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"><h2 className="mb-4 font-bold">CSVから顧客を登録</h2><CsvImportForm /></div></details><details className="group relative"><summary className="cursor-pointer list-none rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20">＋ 顧客を登録</summary><div className="absolute right-0 z-20 mt-2 w-[min(90vw,25rem)] rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"><h2 className="mb-4 font-bold">新しい顧客</h2><CustomerForm /></div></details></div>
    </div>

    <section className="mt-8 grid gap-4 sm:grid-cols-3" aria-label="顧客サマリー">
      <Summary label="登録顧客" value={`${customers.length} / 100`} />
      <Summary label="配信対象" value={`${customers.length - unsubscribedCount}件`} />
      <Summary label="配信停止" value={`${unsubscribedCount}件`} />
    </section>

    <section className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center"><div><h2 className="font-bold text-slate-900">顧客一覧</h2><p className="mt-1 text-xs text-slate-500">{query ? `「${query}」の検索結果 ${filtered.length}件` : `全${customers.length}件`}</p></div><form method="get" className="flex gap-2"><input name="q" defaultValue={query} aria-label="名前またはメールアドレスで検索" placeholder="名前・メールで検索" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 sm:w-64" /><button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white">検索</button></form></div>
      {visibleCustomers.length === 0 ? <div className="grid min-h-64 place-items-center p-10 text-center"><div><p className="text-3xl">♙</p><h3 className="mt-3 font-bold text-slate-700">{query ? "該当する顧客はいません" : "顧客はまだ登録されていません"}</h3><p className="mt-2 text-sm text-slate-400">{query ? "検索条件を変更してください。" : "「顧客を登録」またはCSV取込から追加できます。"}</p></div></div> : <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="px-6 py-3 font-semibold">顧客</th><th className="px-6 py-3 font-semibold">配信状態</th><th className="px-6 py-3 font-semibold">登録日</th><th className="px-6 py-3 text-right font-semibold">操作</th></tr></thead><tbody className="divide-y divide-slate-100">{visibleCustomers.map((customer) => <tr key={customer.id} className="align-top hover:bg-slate-50/50"><td className="px-6 py-4"><p className="font-semibold text-slate-800">{customer.name || "名称未設定"}</p><p className="mt-1 text-xs text-slate-500">{customer.email}</p></td><td className="px-6 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${customer.unsubscribed_at ? "bg-slate-100 text-slate-600" : "bg-emerald-50 text-emerald-700"}`}>{customer.unsubscribed_at ? "配信停止" : "配信対象"}</span></td><td className="px-6 py-4 text-slate-500">{new Intl.DateTimeFormat("ja-JP").format(new Date(customer.created_at))}</td><td className="px-6 py-4"><div className="flex justify-end gap-3"><SubscriptionButton id={customer.id} subscribed={customer.unsubscribed_at === null} /><details className="relative"><summary className="cursor-pointer list-none text-xs font-semibold text-blue-600 hover:underline">編集</summary><div className="absolute right-0 z-10 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xl"><h3 className="mb-4 font-bold">顧客情報を編集</h3><CustomerForm customer={customer} /></div></details><DeleteCustomerButton id={customer.id} name={customer.name || customer.email} /></div></td></tr>)}</tbody></table></div>}
      {pageCount > 1 ? <nav aria-label="ページ送り" className="flex justify-center gap-2 border-t border-slate-100 p-4">{Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNumber) => <Link key={pageNumber} href={{ pathname: "/dashboard/customers", query: { ...(query ? { q: query } : {}), page: pageNumber } }} className={`grid size-9 place-items-center rounded-lg text-sm font-bold ${pageNumber === page ? "bg-blue-600 text-white" : "border border-slate-200 text-slate-600"}`}>{pageNumber}</Link>)}</nav> : null}
    </section>
  </main>;
}

function Summary({ label, value }: { label: string; value: string }) {
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-slate-900">{value}</p></article>;
}
