"use client";

import { useActionState } from "react";
import { importCustomersAction, type CustomerActionState } from "@/features/customers/actions/customer-actions";

const initialState: CustomerActionState = {};

export function CsvImportForm() {
  const [state, action, pending] = useActionState(importCustomersAction, initialState);
  return <form action={action} className="space-y-4">
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5">
      <label className="block text-sm font-semibold text-slate-700">CSVファイル
        <input name="file" type="file" accept=".csv,text/csv" required className="mt-3 block w-full text-sm text-slate-500 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-bold file:text-blue-700" />
      </label>
      <p className="mt-3 text-xs leading-5 text-slate-500">1行目に <code>name,email</code> または <code>名前,メールアドレス</code> を指定してください。最大1MB、登録上限は合計100件です。</p>
    </div>
    {state.message ? <p role="status" className={`rounded-lg px-3 py-2 text-sm ${state.status === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{state.message}</p> : null}
    <div className="flex items-center justify-between gap-3">
      <a download="customers-template.csv" href={'data:text/csv;charset=utf-8,name%2Cemail%0A%E5%B1%B1%E7%94%B0%20%E5%A4%AA%E9%83%8E%2Cyamada%40example.com'} className="text-sm font-semibold text-blue-600 hover:underline">テンプレートをダウンロード</a>
      <button disabled={pending} className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white disabled:opacity-60">{pending ? "取込中…" : "CSVを取り込む"}</button>
    </div>
  </form>;
}
