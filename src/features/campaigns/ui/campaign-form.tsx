"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createCampaignAction, updateCampaignAction, type CampaignActionState } from "@/features/campaigns/actions/campaign-actions";

type CampaignValue = Readonly<{ id: string; name: string; subject: string; html_body: string; text_body: string | null }>;
const initialState: CampaignActionState = {};

export function CampaignForm({ campaign }: { campaign?: CampaignValue }) {
  const router = useRouter();
  const action = campaign ? updateCampaignAction.bind(null, campaign.id) : createCampaignAction;
  const [state, formAction, pending] = useActionState(action, initialState);
  useEffect(() => { if (!campaign && state.campaignId) router.push(`/dashboard/campaigns/${state.campaignId}`); }, [campaign, router, state.campaignId]);

  return <form action={formAction} className="space-y-5">
    <Field label="管理名" error={state.fieldErrors?.name?.[0]}><input name="name" defaultValue={campaign?.name} required maxLength={200} placeholder="7月購入者フォロー" className="control" /></Field>
    <Field label="メール件名" error={state.fieldErrors?.subject?.[0]}><input name="subject" defaultValue={campaign?.subject} required maxLength={998} placeholder="ご購入ありがとうございます" className="control" /></Field>
    <Field label="HTML本文" error={state.fieldErrors?.htmlBody?.[0]}><textarea name="htmlBody" defaultValue={campaign?.html_body} required rows={10} placeholder="<p>このたびはご購入いただき...</p>" className="control font-mono text-sm" /></Field>
    <Field label="テキスト本文（任意）" error={state.fieldErrors?.textBody?.[0]}><textarea name="textBody" defaultValue={campaign?.text_body ?? ""} rows={6} placeholder="このたびはご購入いただき..." className="control" /></Field>
    {state.message ? <p role="status" className={`rounded-lg px-4 py-3 text-sm ${state.status === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{state.message}</p> : null}
    <button disabled={pending} className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white disabled:opacity-60">{pending ? "保存中…" : campaign ? "内容を保存" : "下書きを作成"}</button>
  </form>;
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return <label className="block text-sm font-semibold text-slate-700">{label}<span className="mt-2 block">{children}</span>{error ? <span className="mt-1 block text-xs text-red-600">{error}</span> : null}</label>;
}
