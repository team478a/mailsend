import Link from "next/link";
import { listCustomers } from "@/features/customers/data/customer-repository";
import { createClient } from "@/lib/supabase/server";


export default async function DashboardPage() {
  const customers = await listCustomers(await createClient());
  const unsubscribed = customers.filter((customer) => customer.unsubscribed_at !== null).length;
  const stats = [
    { label: "登録顧客", value: `${customers.length}件`, note: "最大100件", icon: "人" },
    { label: "配信対象", value: `${customers.length - unsubscribed}件`, note: "個別送信", icon: "送" },
    { label: "配信停止", value: `${unsubscribed}件`, note: "自動除外", icon: "止" },
  ];
  return (
      <main className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div><p className="text-sm font-bold text-blue-600">DASHBOARD</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">配信ダッシュボード</h1><p className="mt-2 text-sm text-slate-500">顧客とメール配信の状況を確認できます。</p></div>
          <Link href="/dashboard/customers" className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20">顧客を管理</Link>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {stats.map((stat) => <article key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-slate-500">{stat.label}</p><p className="mt-3 text-3xl font-bold text-slate-900">{stat.value}</p><p className="mt-2 text-xs text-slate-400">{stat.note}</p></div><span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-sm font-bold text-blue-600">{stat.icon}</span></div></article>)}
        </div>
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-6 py-5"><h2 className="font-bold text-slate-900">最近の配信</h2><p className="mt-1 text-xs text-slate-500">配信履歴がここに表示されます。</p></div>
          <div className="grid min-h-64 place-items-center px-6 py-12 text-center"><div><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-slate-100 text-xl">✉</span><h3 className="mt-4 font-bold text-slate-700">配信履歴はまだありません</h3><p className="mt-2 text-sm text-slate-400">メール作成・配信機能は次のタスクで追加予定です。</p></div></div>
        </section>
        <aside className="mt-6 flex gap-3 rounded-xl border border-blue-100 bg-blue-50 px-5 py-4 text-sm leading-6 text-blue-800"><span className="font-bold">i</span><p><strong>安全な配信設計：</strong>BCCは使用せず、配信停止を確認したうえで受信者ごとに個別送信します。冪等キーによる二重送信防止は今後実装します。</p></aside>
      </main>
  );
}
