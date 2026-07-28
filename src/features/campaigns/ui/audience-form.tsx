"use client";

import { useActionState, useState } from "react";
import { setCampaignAudienceAction, type CampaignActionState } from "@/features/campaigns/actions/campaign-actions";

type CustomerOption = Readonly<{ id: string; name: string | null; email: string }>;
const initialState: CampaignActionState = {};

export function AudienceForm({ campaignId, customers, selectedIds }: { campaignId: string; customers: CustomerOption[]; selectedIds: string[] }) {
  const action = setCampaignAudienceAction.bind(null, campaignId);
  const [state, formAction, pending] = useActionState(action, initialState);
  const [selected, setSelected] = useState(() => new Set(selectedIds));
  const allSelected = customers.length > 0 && selected.size === customers.length;

  function toggle(id: string) {
    setSelected((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  }

  return <form action={formAction} className="space-y-4">
    <div className="flex items-center justify-between gap-4"><div><h2 className="font-bold text-slate-900">配信対象</h2><p className="mt-1 text-xs text-slate-500">配信停止中の顧客は表示・登録されません。</p></div><button type="button" onClick={() => setSelected(allSelected ? new Set() : new Set(customers.map((customer) => customer.id)))} className="text-sm font-semibold text-blue-600">{allSelected ? "すべて解除" : "すべて選択"}</button></div>
    <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
      {customers.length === 0 ? <p className="p-6 text-center text-sm text-slate-500">配信可能な顧客がいません。</p> : customers.map((customer) => <label key={customer.id} className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-slate-50"><input type="checkbox" name="customerIds" value={customer.id} checked={selected.has(customer.id)} onChange={() => toggle(customer.id)} className="size-4 accent-blue-600" /><span><span className="block text-sm font-semibold text-slate-700">{customer.name || "名称未設定"}</span><span className="text-xs text-slate-500">{customer.email}</span></span></label>)}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm font-semibold text-slate-600">選択中: {selected.size}件</p><button disabled={pending} className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white disabled:opacity-60">{pending ? "準備中…" : "配信対象を保存"}</button></div>
    {state.message ? <p role="status" className={`rounded-lg px-4 py-3 text-sm ${state.status === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{state.message}</p> : null}
  </form>;
}
