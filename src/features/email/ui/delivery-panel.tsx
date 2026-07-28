"use client";

import { useActionState } from "react";
import { deliverCampaignBatchAction, type DeliveryActionState } from "@/features/email/actions/delivery-actions";

type Summary = Readonly<{ pending: number; processing: number; sent: number; failed: number; skipped_unsubscribed: number }>;
const initialState: DeliveryActionState = {};

export function DeliveryPanel({ campaignId, campaignStatus, summary }: { campaignId: string; campaignStatus: string; summary: Summary }) {
  const action = deliverCampaignBatchAction.bind(null, campaignId);
  const [state, formAction, pending] = useActionState(action, initialState);
  const remaining = summary.pending + summary.failed + summary.processing;
  const canSend = (campaignStatus === "ready" || campaignStatus === "sending") && remaining > 0;

  return <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
    <div className="flex items-start justify-between gap-4"><div><h2 className="font-bold text-slate-900">個別配信</h2><p className="mt-1 text-xs leading-5 text-slate-500">BCCは使わず、Resendへ1件ずつ送信します。1回に最大10件を処理します。</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">残り {remaining}件</span></div>
    <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs"><Stat label="送信済み" value={summary.sent} /><Stat label="失敗" value={summary.failed} /><Stat label="停止除外" value={summary.skipped_unsubscribed} /></div>
    <form action={formAction} className="mt-5 space-y-3"><label className="flex items-start gap-2 text-xs leading-5 text-slate-600"><input type="checkbox" name="confirmed" value="yes" required className="mt-0.5 size-4 accent-emerald-600" />宛先・件名・本文・送信元ドメインを確認し、実際にメールを送信することに同意します。</label><button disabled={!canSend || pending} className="w-full rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-slate-300">{pending ? "個別送信中…" : campaignStatus === "sending" ? "次の10件を送信" : "最初の10件を送信"}</button></form>
    <p className="mt-3 text-xs leading-5 text-amber-700">送信ボタンを押すと実際にメールが送信されます。送信元ドメインと宛先を確認してください。</p>
    {state.message ? <p role="status" className={`mt-3 rounded-lg px-3 py-2 text-sm ${state.status === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{state.message}</p> : null}
  </section>;
}

function Stat({ label, value }: { label: string; value: number }) { return <div className="rounded-lg bg-slate-50 p-2"><strong className="block text-base text-slate-800">{value}</strong>{label}</div>; }
